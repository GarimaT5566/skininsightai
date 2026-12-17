from datetime import datetime, timezone
from contextlib import contextmanager
from io import BytesIO
import os
from pathlib import Path
import secrets
import sqlite3
from html import escape

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from pydantic import BaseModel
from PIL import Image, UnidentifiedImageError
from .predictor import is_model_available, predict_image

app = FastAPI(title="SkinInsight API")
admin_security = HTTPBasic(auto_error=False)

configured_origins = [
    origin.strip()
    for origin in os.getenv("FRONTEND_ORIGINS", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", *configured_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_IMAGE_BYTES = 5 * 1024 * 1024
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
DATABASE_PATH = Path(
    os.getenv(
        "SKININSIGHT_DB_PATH",
        str(Path(__file__).resolve().parent / "skininsight_history.db"),
    )
)
DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)


@contextmanager
def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def initialize_database():
    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                image_name TEXT NOT NULL,
                status TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        analysis_columns = {
            row["name"] for row in connection.execute("PRAGMA table_info(analyses)")
        }
        if "prediction" not in analysis_columns:
            connection.execute("ALTER TABLE analyses ADD COLUMN prediction TEXT")
        if "confidence" not in analysis_columns:
            connection.execute("ALTER TABLE analyses ADD COLUMN confidence REAL")
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS login_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL DEFAULT '',
                login_mode TEXT NOT NULL,
                logged_at TEXT NOT NULL
            )
            """
        )
        columns = {
            row["name"]
            for row in connection.execute("PRAGMA table_info(login_events)")
        }
        if "email" not in columns:
            connection.execute(
                "ALTER TABLE login_events ADD COLUMN email TEXT NOT NULL DEFAULT ''"
            )


initialize_database()


@app.get("/")
def home():
    return {"message": "SkinInsight API is running"}


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "model": "HAM10000 ResNet18" if is_model_available() else "not connected",
        "database": "sqlite",
    }


class SignInPayload(BaseModel):
    email: str


@app.post("/api/login")
def record_sign_in(payload: SignInPayload):
    email = payload.email.strip().lower()
    if len(email) > 254 or "@" not in email or email.startswith("@"):
        raise HTTPException(status_code=422, detail="Enter a valid email address.")
    logged_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with get_connection() as connection:
        cursor = connection.execute(
            "INSERT INTO login_events (email, login_mode, logged_at) "
            "VALUES (?, ?, ?)",
            (email, "email", logged_at),
        )
        event_id = cursor.lastrowid
    return {"id": event_id, "email": email, "login_mode": "email", "logged_at": logged_at}


@app.get("/api/login-history")
def get_login_history():
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT id, email, login_mode, logged_at FROM login_events "
            "ORDER BY id DESC LIMIT 100"
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


@app.get("/admin", response_class=HTMLResponse)
def admin_login_page(
    credentials: HTTPBasicCredentials | None = Depends(admin_security),
):
    if os.getenv("APP_ENV", "development").lower() == "production":
        expected_user = os.getenv("ADMIN_USERNAME", "")
        expected_password = os.getenv("ADMIN_PASSWORD", "")
        if not expected_user or not expected_password:
            raise HTTPException(status_code=503, detail="Admin access is not configured.")
        supplied_user = credentials.username if credentials else ""
        supplied_password = credentials.password if credentials else ""
        valid_user = secrets.compare_digest(supplied_user, expected_user)
        valid_password = secrets.compare_digest(supplied_password, expected_password)
        if not (valid_user and valid_password):
            raise HTTPException(
                status_code=401,
                detail="Admin sign-in required.",
                headers={"WWW-Authenticate": "Basic"},
            )
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT id, email, login_mode, logged_at FROM login_events "
            "ORDER BY id DESC LIMIT 100"
        ).fetchall()

    if rows:
        table_rows = "".join(
            "<tr>"
            f"<td>#{row['id']}</td>"
            f"<td>{escape(row['email'])}</td>"
            f"<td><span class='badge'>{escape(row['login_mode'])}</span></td>"
            f"<td><time>{escape(row['logged_at'])}</time></td>"
            "</tr>"
            for row in rows
        )
        content = (
            "<div class='table-wrap'><table><thead><tr>"
            "<th>Event</th><th>Email</th><th>Mode</th><th>Timestamp (UTC)</th>"
            f"</tr></thead><tbody>{table_rows}</tbody></table></div>"
        )
    else:
        content = (
            "<div class='empty'><div class='empty-icon'>↗</div>"
            "<h2>No sign-ins yet</h2>"
            "<p>Sign in from the SkinInsight frontend. The email and timestamp will appear here.</p>"
            "</div>"
        )

    return HTMLResponse(
        """<!doctype html><html lang="en"><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>SkinInsight · Login activity</title><style>
        :root{font-family:Inter,'Segoe UI',Arial,sans-serif;color:#2d1940;background:#f7f4fb}
        *{box-sizing:border-box}body{margin:0;min-height:100vh}
        header{height:76px;padding:0 max(24px,calc((100vw - 1120px)/2));display:flex;align-items:center;justify-content:space-between;background:#fff;border-bottom:1px solid #eadff2}
        .brand{font-size:19px;font-weight:750;color:#32134f}.mark{color:#ff8756;font-size:26px;margin-right:9px}
        .local{padding:8px 12px;border-radius:20px;background:#f1eafa;color:#704a8b;font-size:11px;font-weight:700}
        main{width:min(1120px,calc(100% - 40px));margin:44px auto}
        .eyebrow{margin:0 0 9px;color:#865bad;font-size:10px;font-weight:800;letter-spacing:1.8px;text-transform:uppercase}
        h1{margin:0;color:#2d1940;font-size:34px;letter-spacing:-1px}.subtitle{margin:10px 0 26px;color:#786b86;font-size:14px}
        .panel{overflow:hidden;border:1px solid #e8deef;border-radius:15px;background:white;box-shadow:0 14px 35px #3116440a}
        .panel-top{padding:20px 22px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #eee7f3}
        .panel-top strong{font-size:14px}.count{color:#867590;font-size:11px}
        .table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;text-align:left}th{padding:13px 20px;color:#897a94;background:#fbf9fd;font-size:10px;letter-spacing:.6px;text-transform:uppercase}td{padding:16px 20px;border-top:1px solid #f0eaf4;color:#59476a;font-size:12px}td:nth-child(2){color:#32134f;font-weight:650}time{font-variant-numeric:tabular-nums}.badge{padding:5px 9px;border-radius:20px;color:#704a8b;background:#f2eafa;font-size:10px;font-weight:700}
        .empty{padding:66px 24px;text-align:center}.empty-icon{width:52px;height:52px;margin:0 auto 14px;display:grid;place-items:center;border-radius:16px;color:#71469a;background:#f3eafa;font-size:24px}.empty h2{margin:0 0 8px;font-size:17px}.empty p{margin:0;color:#82748d;font-size:12px;line-height:1.7}
        .note{margin-top:18px;padding:13px 15px;border-left:3px solid #ff8957;border-radius:5px;color:#786b86;background:#fff;font-size:11px;line-height:1.7}
        .refresh{padding:9px 13px;border:1px solid #dfd1eb;border-radius:8px;color:#4b2868;background:#fff;font-weight:650;cursor:pointer}.refresh:hover{background:#f8f4fc}
        @media(max-width:600px){header{height:64px;padding:0 17px}main{margin:28px auto}.panel-top{padding:16px}th,td{padding:12px 13px}h1{font-size:28px}}
        </style></head><body><header><div class="brand"><span class="mark">◢</span>SkinInsight</div><span class="local">ACCOUNT ACTIVITY</span></header>
        <main><p class="eyebrow">Backend overview</p><h1>Login activity</h1>
        <p class="subtitle">Sign-in events recorded by the local FastAPI backend.</p>
        <section class="panel"><div class="panel-top"><strong>Recent logins</strong>
        <button class="refresh" onclick="location.reload()">Refresh</button></div>"""
        + f"<div class='panel-top'><span class='count'>{len(rows)} recent event(s) · email and UTC timestamp</span></div>{content}"
        + """</section><p class="note">This local account activity page records the sign-in email and timestamp only. No password is collected or stored.</p></main></body></html>"""
    )


@app.get("/api/history")
def get_history():
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT id, image_name, status, message, created_at, prediction, confidence "
            "FROM analyses ORDER BY id DESC LIMIT 100"
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


@app.delete("/api/history")
def clear_history():
    with get_connection() as connection:
        connection.execute("DELETE FROM analyses")
    return {"status": "ok", "message": "Analysis history cleared."}


@app.post("/api/analyze")
async def analyze(image: UploadFile = File(...)):
    if image.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Please upload a JPG, PNG, or WebP image.",
        )

    image_bytes = await image.read(MAX_IMAGE_BYTES + 1)
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image must be 5 MB or smaller.")

    try:
        with Image.open(BytesIO(image_bytes)) as uploaded_image:
            if uploaded_image.format not in ALLOWED_FORMATS:
                raise HTTPException(
                    status_code=415,
                    detail="Please upload a JPG, PNG, or WebP image.",
                )
            uploaded_image.verify()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid image.",
        )

    prediction = None
    prediction_code = None
    confidence = None
    if is_model_available():
        try:
            model_result = predict_image(image_bytes)
            prediction = model_result["label"]
            prediction_code = model_result["code"]
            confidence = model_result["confidence"]
            status = "classified"
            message = "The image was processed by the HAM10000-trained model for educational exploration."
        except Exception as error:
            raise HTTPException(
                status_code=503,
                detail=f"The image model could not process this file: {error}",
            ) from error
    else:
        status = "model_unavailable"
        message = (
            "The image is valid and was saved to analysis history, but the trained "
            "image model is unavailable. No prediction was generated."
        )
    safe_name = Path(image.filename or "uploaded-image").name[:255]
    created_at = datetime.now(timezone.utc).isoformat(timespec="seconds")

    with get_connection() as connection:
        cursor = connection.execute(
            "INSERT INTO analyses "
            "(image_name, status, message, created_at, prediction, confidence) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (safe_name, status, message, created_at, prediction, confidence),
        )
        analysis_id = cursor.lastrowid

    return {
        "analysis_id": analysis_id,
        "image_name": safe_name,
        "status": status,
        "message": message,
        "created_at": created_at,
        "prediction": prediction,
        "prediction_code": prediction_code,
        "confidence": confidence,
        "model": "HAM10000 ResNet18" if prediction else None,
        "model_notice": (
            "Trained on dermatoscopic lesion images; results from ordinary phone photos may be unreliable. "
            "Educational use only, not a diagnosis."
            if prediction
            else None
        ),

    }

"""HAM10000 ResNet18 inference for educational use only."""

from functools import lru_cache
from importlib.util import find_spec
from pathlib import Path
from io import BytesIO

from PIL import Image

MODEL_PATH = Path(__file__).resolve().parent / "models" / "resnet.pth"
CLASSES = ("akiec", "bcc", "bkl", "df", "mel", "nv", "vasc")
CLASS_NAMES = {
    "akiec": "Actinic keratoses / intraepithelial carcinoma",
    "bcc": "Basal cell carcinoma",
    "bkl": "Benign keratosis-like lesion",
    "df": "Dermatofibroma",
    "mel": "Melanoma",
    "nv": "Melanocytic nevus",
    "vasc": "Vascular lesion",
}


def is_model_available() -> bool:
    return MODEL_PATH.is_file() and find_spec("torch") is not None and find_spec("torchvision") is not None


@lru_cache(maxsize=1)
def _load_model():
    import torch
    from torch import nn
    from torchvision.models import resnet18

    model = resnet18(weights=None)
    model.fc = nn.Linear(model.fc.in_features, len(CLASSES))
    # Load tensor weights only; never unpickle executable Python objects.
    weights = torch.load(MODEL_PATH, map_location="cpu", weights_only=True)
    model.load_state_dict(weights)
    model.eval()
    return model


def predict_image(image_bytes: bytes) -> dict:
    import torch
    from torchvision.transforms import Compose, Normalize, Resize, ToTensor

    transform = Compose(
        [
            Resize((224, 224)),
            ToTensor(),
            Normalize(
                mean=(0.485, 0.456, 0.406),
                std=(0.229, 0.224, 0.225),
            ),
        ]
    )
    with Image.open(BytesIO(image_bytes)) as image:
        tensor = transform(image.convert("RGB")).unsqueeze(0)

    with torch.inference_mode():
        probabilities = torch.softmax(_load_model()(tensor)[0], dim=0)
        index = int(torch.argmax(probabilities).item())
    code = CLASSES[index]
    return {
        "code": code,
        "label": CLASS_NAMES[code],
        "confidence": float(probabilities[index].item()),
    }

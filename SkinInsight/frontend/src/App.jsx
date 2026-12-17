import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8001";

const navigation = [
  { name: "Dashboard", icon: "⌂" },
  { name: "History", icon: "◷" },
  { name: "Profile", icon: "♙" },
  { name: "Settings", icon: "⚙" },
];

const categoryDetails = {
  akiec: {
    title: "Actinic keratoses / intraepithelial carcinoma",
    titleHi: "एक्टिनिक केराटोसिस / त्वचा की शुरुआती असामान्य वृद्धि",
    about: "This training category groups sun-damage-related lesions, including actinic keratoses and intraepithelial carcinoma.",
    aboutHi: "इस श्रेणी में धूप से जुड़ी त्वचा की असामान्य वृद्धि शामिल हैं, जैसे एक्टिनिक केराटोसिस।",
    guidance: "A model label cannot confirm this condition. Ask a qualified health professional to assess a new or changing spot.",
    guidanceHi: "मॉडल का लेबल बीमारी की पुष्टि नहीं करता। नए या बदलते धब्बे को योग्य स्वास्थ्य विशेषज्ञ से दिखाएँ।",
    link: "https://www.aad.org/public/diseases/skin-cancer/actinic-keratosis-overview",
    source: "American Academy of Dermatology: Actinic keratosis",
  },
  bcc: {
    title: "Basal cell carcinoma",
    titleHi: "बेसल सेल कार्सिनोमा",
    about: "Basal cell carcinoma is a type of skin cancer. It can look different from person to person, so a photo label is not enough to identify it.",
    aboutHi: "बेसल सेल कार्सिनोमा त्वचा के कैंसर का एक प्रकार है। केवल फोटो का मॉडल परिणाम इसकी पहचान की पुष्टि नहीं कर सकता।",
    guidance: "Only a clinician can evaluate a spot and decide what follow-up is needed. Get a changing or non-healing spot checked.",
    guidanceHi: "जाँच और आगे की सलाह के लिए डॉक्टर से संपर्क करें, खासकर यदि धब्बा बदल रहा हो या ठीक न हो रहा हो।",
    link: "https://www.aad.org/public/diseases/skin-cancer/basal-cell-carcinoma",
    source: "American Academy of Dermatology: Basal cell carcinoma",
  },
  bkl: {
    title: "Benign keratosis-like lesion",
    titleHi: "केराटोसिस जैसा त्वचा का घाव",
    about: "BKL is a broad dataset category for keratosis-like lesions; it does not name one exact condition or confirm that a particular spot is harmless.",
    aboutHi: "BKL कई केराटोसिस जैसे घावों के लिए इस्तेमाल की गई व्यापक डेटा श्रेणी है। यह किसी एक स्थिति की पुष्टि नहीं करती।",
    guidance: "If a spot is new, changing, irritated, or worrying, have a qualified health professional examine it.",
    guidanceHi: "नया, बदलता, परेशान करने वाला या चिंता पैदा करने वाला धब्बा स्वास्थ्य विशेषज्ञ को दिखाएँ।",
    link: "https://dermnetnz.org/topics/seborrhoeic-keratosis",
    source: "DermNet: Seborrhoeic keratosis",
  },
  df: {
    title: "Dermatofibroma",
    titleHi: "डर्मेटोफाइब्रोमा",
    about: "A dermatofibroma is a type of firm skin nodule. The model cannot confirm whether an uploaded spot is one.",
    aboutHi: "डर्मेटोफाइब्रोमा त्वचा की एक सख्त गांठ का नाम है। मॉडल फोटो से इसकी पुष्टि नहीं कर सकता।",
    guidance: "Seek professional advice about an unfamiliar, changing, painful, or bleeding spot.",
    guidanceHi: "अपरिचित, बदलती, दर्द करने वाली या खून बहने वाली जगह के लिए स्वास्थ्य विशेषज्ञ से सलाह लें।",
    link: "https://dermnetnz.org/topics/dermatofibroma",
    source: "DermNet: Dermatofibroma",
  },
  mel: {
    title: "Melanoma",
    titleHi: "मेलेनोमा",
    about: "Melanoma is a serious skin cancer category. This model output is only an image-based estimate and cannot diagnose or rule it out.",
    aboutHi: "मेलेनोमा त्वचा के कैंसर का गंभीर प्रकार है। यह मॉडल परिणाम केवल फोटो पर आधारित अनुमान है—इससे बीमारी की पुष्टि या उसे नकारा नहीं जा सकता।",
    guidance: "If a spot is new, changing, itchy, or bleeding, arrange an assessment with a qualified health professional rather than relying on this result.",
    guidanceHi: "नया, बदलता, खुजली वाला या खून बहने वाला धब्बा हो तो इस परिणाम पर निर्भर न रहें; स्वास्थ्य विशेषज्ञ से जाँच कराएँ।",
    link: "https://www.aad.org/public/diseases/skin-cancer",
    source: "American Academy of Dermatology: Skin cancer",
  },
  nv: {
    title: "Melanocytic nevus (mole)",
    titleHi: "मेलानोसाइटिक नेवस (तिल)",
    about: "A melanocytic nevus, commonly called a mole, is a growth of pigment-producing cells. Moles are common, but this model cannot tell whether a specific mole is harmless.",
    aboutHi: "मेलानोसाइटिक नेवस को आम तौर पर तिल कहते हैं। यह रंग बनाने वाली कोशिकाओं से बनता है। मॉडल यह नहीं बता सकता कि कोई खास तिल हानिरहित है या नहीं।",
    guidance: "Have a qualified health professional check a mole that is growing, changing, itchy, bleeding, or different from your other spots.",
    guidanceHi: "बढ़ते, बदलते, खुजली वाले, खून बहने वाले या बाकी तिलों से अलग दिखने वाले तिल को स्वास्थ्य विशेषज्ञ से जाँचवाएँ।",
    link: "https://www.aad.org/public/diseases/a-z/moles-overview",
    source: "American Academy of Dermatology: Moles",
  },
  vasc: {
    title: "Vascular lesion",
    titleHi: "रक्त-नलिकाओं से जुड़ा त्वचा का घाव",
    about: "This broad dataset category refers to lesions associated with blood vessels; it can include different kinds of spots and is not one specific diagnosis.",
    aboutHi: "यह डेटा श्रेणी रक्त-नलिकाओं से जुड़े कई तरह के त्वचा के निशानों को शामिल करती है; यह किसी एक बीमारी का नाम नहीं है।",
    guidance: "A clinician can identify the specific type. Get an unfamiliar or changing spot checked if you are concerned.",
    guidanceHi: "किस तरह का निशान है, यह स्वास्थ्य विशेषज्ञ ही जाँच सकता है। चिंता हो या निशान बदल रहा हो तो उसे दिखाएँ।",
    link: "https://dermnetnz.org/topics/benign-skin-lesions",
    source: "DermNet: Common benign skin lesions",
  },
};

function App() {
  const fileInput = useRef(null);
  const [screen, setScreen] = useState("landing");
  const [activePage, setActivePage] = useState("Dashboard");
  const [email, setEmail] = useState("");
  const [userName, setUserName] = useState("Guest");
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyError, setHistoryError] = useState("");
  const [loginEvent, setLoginEvent] = useState(null);
  const [loginError, setLoginError] = useState("");
  const [language, setLanguage] = useState(() => localStorage.getItem("skininsight-language") || "en");
  const isHindi = language === "hi";
  const t = (english, hindi) => (isHindi ? hindi : english);

  function changeLanguage() {
    const nextLanguage = isHindi ? "en" : "hi";
    localStorage.setItem("skininsight-language", nextLanguage);
    setLanguage(nextLanguage);
  }

  function LanguageSwitch() {
    return <button type="button" className="language-switch" onClick={changeLanguage} aria-label={isHindi ? "Switch language to English" : "भाषा हिंदी में बदलें"}>{isHindi ? "English" : "हिन्दी"}</button>;
  }

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (screen !== "app" || activePage !== "History") return undefined;
    let cancelled = false;

    fetch(`${API_BASE_URL}/api/history`)
      .then(async (response) => {
        if (!response.ok) throw new Error(t("Could not load saved history.", "सहेजा गया इतिहास नहीं खुल सका।"));
        return response.json();
      })
      .then((data) => {
        if (!cancelled) {
          setHistory(data.items || []);
          setHistoryError("");
        }
      })
      .catch((error) => {
        if (!cancelled) setHistoryError(error.message);
      });

    return () => {
      cancelled = true;
    };
  }, [screen, activePage]);

  function openLogin() {
    setScreen("login");
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) throw new Error(t("The backend could not record the sign-in.", "बैकएंड साइन-इन सहेज नहीं सका।"));
      setLoginEvent(await response.json());
    } catch (error) {
      setLoginError(`${error.message} ${t("The dashboard will still open; check that the backend is running.", "डैशबोर्ड खुलेगा; बैकएंड चल रहा है या नहीं जाँचें।")}`);
    }
    setUserName(email.trim().split("@")[0] || "Guest");
    setActivePage("Dashboard");
    setScreen("app");
  }

  function handleLogout() {
    setScreen("landing");
    setEmail("");
    setActivePage("Dashboard");
  }

  function chooseImage(file) {
    if (!file) return;
    setResult(null);

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setImage(null);
      setPreviewUrl("");
      setMessage(t("Please choose a JPG, PNG, or WebP image.", "कृपया JPG, PNG या WebP तस्वीर चुनें।"));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImage(null);
      setPreviewUrl("");
      setMessage(t("Please choose an image smaller than 5 MB.", "कृपया 5 MB से छोटी तस्वीर चुनें।"));
      return;
    }

    setImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setMessage("");
  }

  async function handleAnalyze(event) {
    event.preventDefault();
    if (!image) {
      setMessage(t("Choose an image first.", "पहले तस्वीर चुनें।"));
      return;
    }

    setIsAnalyzing(true);
    setMessage("");
    setResult(null);

    const formData = new FormData();
    formData.append("image", image);

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || t("The upload failed.", "तस्वीर अपलोड नहीं हो सकी।"));

      const analysisResult = {
        ...data,
        filename: data.image_name || image.name,
        createdAt: data.created_at || new Date().toLocaleString(),
      };
      setResult(analysisResult);
      setHistory((items) => [analysisResult, ...items]);
    } catch (error) {
      setMessage(`${t("Could not reach the API:", "API से संपर्क नहीं हो सका:")} ${error.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleClearHistory() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/history`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error(t("Could not clear history.", "इतिहास मिटाया नहीं जा सका।"));
      setHistory([]);
      setHistoryError("");
    } catch (error) {
      setHistoryError(error.message);
    }
  }

  const currentCategory = result ? categoryDetails[result.prediction_code] : null;

  if (screen === "landing") {
    return (
      <div className="landing-page">
        <header className="landing-nav">
          <a className="landing-brand" href="#home" aria-label="SkinInsight home">
            <span className="brand-symbol">◢</span> SkinInsight
          </a>
          <nav className="landing-links" aria-label={t("Page links", "पेज लिंक")}>
            <a href="#about">{t("About", "परिचय")}</a>
            <a href="#how-it-works">{t("How it works", "यह कैसे काम करता है")}</a>
          </nav>
          <div className="landing-actions"><LanguageSwitch/><button className="button button-small" onClick={openLogin}>{t("Get started", "शुरू करें")} <span>→</span></button></div>
        </header>

        <main>
          <section className="hero" id="home">
            <div className="hero-copy">
              <p className="eyebrow">{t("SCAN · LEARN · CARE", "जाँचें · जानें · देखभाल करें")}</p>
              <h1>{t("Know your skin.", "अपनी त्वचा को जानें.")}<br /><span>{t("Learn with care.", "सावधानी से जानकारी पाएँ.")}</span></h1>
              <p className="hero-description">
                {t("Explore an educational skin-image analysis experience with clear information and thoughtful safety guidance.", "त्वचा की तस्वीर के बारे में जानकारी पाएँ और सुरक्षित उपयोग के लिए मार्गदर्शन देखें।")}
              </p>
              <div className="hero-actions">
                <button className="button" onClick={openLogin}>{t("Open SkinInsight", "SkinInsight खोलें")} <span>→</span></button>
                <a className="text-link" href="#how-it-works">{t("How it works", "यह कैसे काम करता है")} <span>↓</span></a>
              </div>
              <div className="hero-points">
                <span><b>✦</b> {t("Image upload preview", "तस्वीर का पूर्वावलोकन")}</span>
                <span><b>✓</b> {t("Educational design", "जानकारी के लिए बनाया गया")}</span>
                <span><b>♡</b> {t("Safety first", "सुरक्षा पहले")}</span>
              </div>
            </div>
            <div className="hero-art" aria-label="SkinInsight educational preview">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="hero-glow"><span>◢</span></div>
              <div className="hero-float-card float-top"><span className="float-icon">✦</span><div><strong>{t("Learn at your pace", "अपनी गति से जानें")}</strong><small>{t("Simple, clear information", "सरल और स्पष्ट जानकारी")}</small></div></div>
              <div className="hero-float-card float-bottom"><span className="shield-icon">＋</span><div><strong>{t("Educational use", "शैक्षिक उपयोग")}</strong><small>{t("Not a medical diagnosis", "यह चिकित्सा निदान नहीं है")}</small></div></div>
            </div>
          </section>

          <section className="feature-strip" id="about">
            <article><span className="feature-icon">01</span><h2>{t("Upload a photo", "तस्वीर अपलोड करें")}</h2><p>{t("Choose a clear image to begin exploring the prototype.", "शुरू करने के लिए एक साफ तस्वीर चुनें।")}</p></article>
            <article><span className="feature-icon">02</span><h2>{t("Review the status", "स्थिति देखें")}</h2><p>{t("See whether the image was received and validated.", "देखें कि तस्वीर मिली और जाँची गई या नहीं।")}</p></article>
            <article><span className="feature-icon">03</span><h2>{t("Learn responsibly", "सावधानी से जानकारी लें")}</h2><p>{t("Use general information and seek professional care when needed.", "सामान्य जानकारी लें और ज़रूरत पड़ने पर विशेषज्ञ से सलाह करें।")}</p></article>
          </section>

          <section className="how-section" id="how-it-works">
            <div><p className="eyebrow">{t("A SIMPLE FLOW", "सरल प्रक्रिया")}</p><h2>{t("Built to make the next step clear.", "अगला कदम समझने में आसान.")}</h2></div>
            <p>{t("The connected ResNet18 model returns an educational estimate from seven HAM10000 lesion categories. It was trained on dermatoscope images, so results from regular phone photos may be unreliable.", "ResNet18 मॉडल HAM10000 की सात त्वचा-घाव श्रेणियों में एक शैक्षिक अनुमान देता है। इसे डर्मेटोस्कोप तस्वीरों पर प्रशिक्षित किया गया है, इसलिए सामान्य मोबाइल तस्वीरों के परिणाम भरोसेमंद न भी हों।")}</p>
            <button className="button button-outline" onClick={openLogin}>{t("Explore SkinInsight", "SkinInsight देखें")} <span>→</span></button>
          </section>
        </main>
        <footer className="landing-footer"><span>◢ SkinInsight</span><span>{t("Educational prototype · Not for diagnosis or treatment", "शैक्षिक प्रोटोटाइप · निदान या उपचार के लिए नहीं")}</span></footer>
      </div>
    );
  }

  if (screen === "login") {
    return (
      <main className="login-page">
        <button className="back-link" onClick={() => setScreen("landing")}>← {t("Back to home", "मुखपृष्ठ पर लौटें")}</button><div className="login-language"><LanguageSwitch/></div>
        <section className="login-card">
          <a className="landing-brand login-brand" href="#home" onClick={(event) => { event.preventDefault(); setScreen("landing"); }}>
            <span className="brand-symbol">◢</span> SkinInsight
          </a>
          <p className="eyebrow">{t("WELCOME TO SKININSIGHT", "SKININSIGHT में आपका स्वागत है")}</p>
          <h1>{t("Sign in", "साइन इन करें")}</h1>
          <p className="login-copy">{t("Enter your email to continue to the educational dashboard.", "जानकारी वाले डैशबोर्ड पर जाने के लिए अपना ईमेल लिखें।")}</p>
          <form className="login-form" onSubmit={handleLogin}>
            <label htmlFor="login-email">{t("Email address", "ईमेल पता")}</label>
            <input id="login-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="off" required />
            <button className="button login-submit" type="submit">{t("Continue to dashboard", "डैशबोर्ड पर जाएँ")} <span>→</span></button>
          </form>
          {loginError && <p className="message" role="status">{loginError}</p>}
          <div className="login-record-note"><strong>{t("Email sign-in", "ईमेल से साइन इन")}</strong><span>{t("Your email and sign-in time are saved locally and shown on the backend activity page. No password is collected.", "आपका ईमेल और साइन-इन का समय स्थानीय रूप से सहेजा जाएगा और गतिविधि पेज पर दिखेगा। पासवर्ड नहीं लिया जाता।")}</span></div>
          <p className="login-safety">{t("SkinInsight is educational. It does not diagnose or treat skin conditions.", "SkinInsight जानकारी के लिए है। यह त्वचा की बीमारी का निदान या उपचार नहीं करता।")}</p>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand brand-button" onClick={() => setActivePage("Dashboard")}><span className="brand-mark">◢</span><span>SkinInsight</span></button>
        <nav className="side-nav" aria-label={t("Main navigation", "मुख्य नेविगेशन")}>
          {navigation.map((item) => (
            <button className={activePage === item.name ? "nav-item active" : "nav-item"} key={item.name} onClick={() => setActivePage(item.name)}>
              <span className="nav-icon">{item.icon}</span>{t(item.name, { Dashboard: "डैशबोर्ड", History: "इतिहास", Profile: "प्रोफ़ाइल", Settings: "सेटिंग्स" }[item.name])}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-note">{t("Scan · Learn · Care", "जाँचें · जानें · देखभाल करें")}</div><button className="nav-item" onClick={handleLogout}>↪ &nbsp; {t("Sign out", "साइन आउट")}</button></div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="search-box"><span>⌕</span><input aria-label={t("Search skin topics", "त्वचा के विषय खोजें")} placeholder={t("Search skin topics...", "त्वचा के विषय खोजें...")} /></div>
          <div className="topbar-actions"><LanguageSwitch/><span className="welcome-name">{t("Hi", "नमस्ते")}, {userName}</span><div className="avatar">{userName.charAt(0).toUpperCase()}</div></div>
        </header>

        {activePage === "Dashboard" ? (
          <div className="page-content">
            <div className="page-heading"><div><p className="eyebrow">{t("YOUR SKIN, YOUR QUESTIONS", "आपकी त्वचा, आपके सवाल")}</p><h1>{t("Dashboard", "डैशबोर्ड")}</h1><p className="subheading">{t("Upload an image to begin your educational skin analysis.", "त्वचा की तस्वीर के बारे में जानकारी पाने के लिए अपलोड करें।")}</p></div><span className="status-pill"><span className="status-dot" /> {t("Educational mode", "जानकारी मोड")}</span></div>
            <div className="dashboard-grid">
              <section className="upload-card">
                <div className="section-heading"><div><h2>{t("Start with a photo", "तस्वीर से शुरू करें")}</h2><p className="muted">{t("Choose a clear, well-lit image of the area you want to learn about.", "जिस जगह के बारे में जानना है उसकी साफ़ और अच्छी रोशनी वाली तस्वीर चुनें।")}</p></div><span className="step-badge">01</span></div>
                <div className={previewUrl ? "drop-zone has-image" : "drop-zone"}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => { event.preventDefault(); chooseImage(event.dataTransfer.files[0]); }}
                  onClick={() => fileInput.current?.click()} role="button" tabIndex={0}
                  onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); fileInput.current?.click(); } }}>
                  <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onClick={(event) => event.stopPropagation()} onChange={(event) => chooseImage(event.target.files[0])} />
                  {previewUrl ? <><img className="image-preview" src={previewUrl} alt={t("Selected image preview", "चुनी हुई तस्वीर का पूर्वावलोकन")} /><span className="file-name">{image?.name}</span><small>{t("Click to choose a different image", "दूसरी तस्वीर चुनने के लिए क्लिक करें")}</small></> : <><div className="upload-icon">↑</div><strong>{t("Drag and drop your image here", "तस्वीर यहाँ खींचकर छोड़ें")}</strong><span>{t("or click to choose an image", "या तस्वीर चुनने के लिए क्लिक करें")}</span><small>{t("JPG, PNG, WebP · Maximum size: 5 MB", "JPG, PNG, WebP · अधिकतम आकार: 5 MB")}</small></>}
                </div>
                <form onSubmit={handleAnalyze}><button className="button analyze-button" type="submit" disabled={isAnalyzing}>{isAnalyzing ? t("Checking image…", "तस्वीर जाँची जा रही है…") : t("Review image", "तस्वीर का परिणाम देखें")}<span>{isAnalyzing ? "◌" : "→"}</span></button></form>
                {message && <p className="message" role="status">{message}</p>}
                {result && <section className="result-card" aria-live="polite"><div className="result-heading"><span className="result-check">✓</span><div><p className="eyebrow">{result.prediction ? t("MODEL RESULT", "मॉडल का परिणाम") : t("UPLOAD STATUS", "अपलोड की स्थिति")}</p><h2>{result.prediction ? t("Analysis complete", "विश्लेषण पूरा हुआ") : t("Image received", "तस्वीर मिल गई")}</h2></div><span className="status-pill">{result.prediction ? t("Educational estimate", "शैक्षिक अनुमान") : t("Validated", "जाँच पूरी")}</span></div><p className="result-copy">{result.prediction ? t("The model produced this category estimate for the uploaded image.", "मॉडल ने अपलोड की गई तस्वीर के लिए यह श्रेणी अनुमान दिया है।") : t("Your image was received.", "आपकी तस्वीर मिल गई।")}</p><div className="result-fields"><div><span>{t("Category estimate", "श्रेणी का अनुमान")}</span><strong>{currentCategory ? (isHindi ? currentCategory.titleHi : currentCategory.title) : t("Unavailable", "उपलब्ध नहीं")}</strong></div><div><span>{t("Model score · not diagnostic", "मॉडल स्कोर · निदान नहीं")}</span><strong>{typeof result.confidence === "number" ? `${(result.confidence * 100).toFixed(1)}%` : t("Unavailable", "उपलब्ध नहीं")}</strong></div></div>{currentCategory && <section className="category-info"><p className="eyebrow">{t("ABOUT THIS CATEGORY", "इस श्रेणी के बारे में")}</p><h3>{isHindi ? currentCategory.titleHi : currentCategory.title}</h3><p>{isHindi ? currentCategory.aboutHi : currentCategory.about}</p><div className="category-guidance"><strong>{t("When to seek advice", "कब सलाह लें")}</strong><p>{isHindi ? currentCategory.guidanceHi : currentCategory.guidance}</p></div><a href={currentCategory.link} target="_blank" rel="noreferrer">{t("Read more from", "अधिक जानकारी पढ़ें:")} {currentCategory.source} ↗</a></section>}<p className="result-footnote">{result.prediction ? t("The model was trained on dermatoscope images. Phone-photo results may be unreliable. This is not a medical diagnosis.", "मॉडल को डर्मेटोस्कोप तस्वीरों पर प्रशिक्षित किया गया है। मोबाइल तस्वीरों के परिणाम भरोसेमंद न भी हों। यह चिकित्सा निदान नहीं है।") : t("A trained image model is not connected, so this upload has not been classified.", "प्रशिक्षित इमेज मॉडल उपलब्ध नहीं है, इसलिए इस तस्वीर की श्रेणी नहीं बताई गई।")}</p></section>}
              </section>
              <aside className="tips-card"><div className="tip-heading"><span className="tip-icon">✦</span><h2>{t("Quick tips", "ज़रूरी सुझाव")}</h2></div><p>{t("Use a clear, well-lit image focused on the area you want to review.", "साफ़ और अच्छी रोशनी वाली तस्वीर लें, जिसमें संबंधित जगह स्पष्ट हो।")}</p><p>{t("Avoid filters and make sure no personal documents or identifying details appear in the photo.", "फ़िल्टर न लगाएँ और तस्वीर में निजी दस्तावेज़ या पहचान की जानकारी न आने दें।")}</p><div className="safety-note">{t("SkinInsight is for education. It does not diagnose or treat skin conditions.", "SkinInsight जानकारी के लिए है। यह त्वचा की बीमारी का निदान या उपचार नहीं करता।")}</div></aside>
            </div>
            <section className="help-section"><div><p className="eyebrow">{t("WHAT YOU CAN EXPLORE", "आप यहाँ क्या कर सकते हैं")}</p><h2>{t("A careful first look at the model", "मॉडल की सावधानीपूर्वक शुरुआती जानकारी")}</h2></div><div className="help-list"><span>✓ &nbsp; {t("Upload and preview an image", "तस्वीर अपलोड और देखें")}</span><span>✓ &nbsp; {t("Read general skin-care guidance", "त्वचा की सामान्य देखभाल की जानकारी पढ़ें")}</span><span>✓ &nbsp; {t("Know when to contact a health professional", "जानें कि विशेषज्ञ से कब संपर्क करना चाहिए")}</span></div></section>
          </div>
        ) : activePage === "History" ? (
          <div className="page-content"><div className="page-heading"><div><p className="eyebrow">{t("YOUR RECENT ACTIVITY", "आपकी हाल की गतिविधि")}</p><h1>{t("Analysis history", "विश्लेषण इतिहास")}</h1><p className="subheading">{t("Saved locally on this computer.", "इस कंप्यूटर पर सहेजा गया।")}</p></div>{history.length > 0 && <button className="button button-outline" onClick={handleClearHistory}>{t("Clear history", "इतिहास मिटाएँ")}</button>}</div>{historyError && <p className="message" role="alert">{historyError}</p>}<section className="content-card">{history.length ? <div className="history-list">{history.map((item, index) => { const itemCategory = categoryDetails[item.prediction_code]; return <article className="history-row" key={item.id || `${item.createdAt}-${index}`}><div className="history-thumb">✓</div><div className="history-details"><strong>{item.filename || item.image_name}</strong><span>{item.createdAt || item.created_at}</span></div><span className="history-status">{item.prediction ? `${t("Model estimate", "मॉडल का अनुमान")} · ${itemCategory ? (isHindi ? itemCategory.titleHi : itemCategory.title) : item.prediction}` : t("Image received · no prediction", "तस्वीर मिली · अनुमान उपलब्ध नहीं")}</span></article>;})}</div> : <div className="empty-state"><span className="empty-icon">◷</span><h2>{t("No saved analysis yet", "अभी कोई विश्लेषण सहेजा नहीं गया")}</h2><p>{t("Review an image from the Dashboard. Its upload status will be saved in your analysis history.", "डैशबोर्ड से तस्वीर जाँचें। उसकी स्थिति विश्लेषण इतिहास में सहेजी जाएगी।")}</p><button className="button button-outline" onClick={() => setActivePage("Dashboard")}>{t("Go to dashboard", "डैशबोर्ड पर जाएँ")} <span>→</span></button></div>}</section></div>
        ) : activePage === "Profile" ? (
          <div className="page-content"><div className="page-heading"><div><p className="eyebrow">{t("YOUR ACCOUNT", "आपका खाता")}</p><h1>{t("Profile", "प्रोफ़ाइल")}</h1><p className="subheading">{t("Account information for the current session.", "इस सत्र की खाता जानकारी।")}</p></div></div><section className="content-card profile-card"><div className="profile-avatar">{userName.charAt(0).toUpperCase()}</div><div><p className="eyebrow">{t("SIGNED IN AS", "इस नाम से साइन इन")}</p><h2>{userName}</h2><p className="muted">{email || t("No email entered", "ईमेल दर्ज नहीं किया")}</p><p className="profile-note">{t("Your email and sign-in time are saved locally; no password is collected.", "आपका ईमेल और साइन-इन का समय स्थानीय रूप से सहेजा जाता है; पासवर्ड नहीं लिया जाता।")} {loginEvent ? `${t("Login recorded at", "साइन-इन का समय")}: ${loginEvent.logged_at}.` : loginError || t("Login activity will appear when the backend is available.", "बैकएंड उपलब्ध होने पर साइन-इन गतिविधि यहाँ दिखेगी।")}</p></div></section></div>
        ) : (
          <div className="page-content"><div className="page-heading"><div><p className="eyebrow">{t("PREFERENCES", "पसंद और जानकारी")}</p><h1>{t("Settings", "सेटिंग्स")}</h1><p className="subheading">{t("Model information and safety details.", "मॉडल और सुरक्षा संबंधी जानकारी।")}</p></div></div><section className="content-card settings-list"><article><div><strong>{t("Educational use", "शैक्षिक उपयोग")}</strong><span>{t("This model is not a medical diagnostic tool.", "यह मॉडल चिकित्सा निदान का साधन नहीं है।")}</span></div><span className="setting-badge">{t("On", "चालू")}</span></article><article><div><strong>{t("Saved history", "सहेजा गया इतिहास")}</strong><span>{t("Analysis history is saved in the local SQLite database.", "विश्लेषण इतिहास स्थानीय डेटाबेस में सहेजा जाता है।")}</span></div><span className="setting-badge">{t("Local", "स्थानीय")}</span></article><article><div><strong>{t("Image model", "तस्वीर का मॉडल")}</strong><span>{t("ResNet18 trained on HAM10000 dermatoscope images; phone-photo results may be unreliable.", "ResNet18 को HAM10000 डर्मेटोस्कोप तस्वीरों पर प्रशिक्षित किया गया है; मोबाइल तस्वीरों का परिणाम भरोसेमंद न भी हो।")}</span></div><span className="setting-badge">{t("Connected", "जुड़ा हुआ")}</span></article></section></div>
        )}
        <footer className="app-footer">{t("Educational prototype · Not a diagnosis or treatment recommendation", "शैक्षिक प्रोटोटाइप · यह निदान या उपचार की सलाह नहीं है")}</footer>
      </main>
    </div>
  );
}

export default App;

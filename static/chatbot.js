/**
 * Uzhavan AI — Grounded Chatbot UI (static/chatbot.js)
 * - Uses safe DOM node creation (textContent only, never innerHTML with user input).
 * - Preserves conversation state in sessionStorage during the active session.
 * - Includes Web Speech API voice input & Speech Synthesis API voice output with graceful fallbacks.
 */

(function () {
  const STORAGE_KEY = "uzhavan_chat_history_v1";

  function getCsrfToken() {
    const root = document.getElementById("uzhavan-chat-root");
    return root ? root.getAttribute("data-csrf") || "" : "";
  }

  function getAppLang() {
    return localStorage.getItem("uzhavan_lang") || "தமிழ்";
  }

  function getSpeechLangCode(langStr) {
    const map = {
      "தமிழ்": "ta-IN",
      "Tamil": "ta-IN",
      "Tanglish": "ta-IN",
      "English": "en-IN",
      "हिन्दी": "hi-IN",
      "Hindi": "hi-IN",
      "తెలుగు": "te-IN",
      "Telugu": "te-IN",
      "മലയാളം": "ml-IN",
      "Malayalam": "ml-IN",
      "ಕನ್ನಡ": "kn-IN",
      "Kannada": "kn-IN",
    };
    return map[langStr] || "en-IN";
  }

  function loadHistory() {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }

  function saveHistory(arr) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(arr.slice(-30)));
    } catch (e) {
      /* ignore */
    }
  }

  window.toggleChatPanel = function () {
    const panel = document.getElementById("chat-panel");
    if (!panel) return;
    const isOpen = panel.classList.toggle("open");
    panel.setAttribute("aria-hidden", isOpen ? "false" : "true");
    if (isOpen) {
      const box = document.getElementById("chat-messages");
      if (box && box.children.length === 0) {
        renderSavedHistory();
      }
      const inp = document.getElementById("chat-input");
      if (inp) inp.focus();
    }
  };

  function renderSavedHistory() {
    const box = document.getElementById("chat-messages");
    if (!box) return;
    box.textContent = "";
    const hist = loadHistory();
    if (hist.length === 0) {
      const lang = getAppLang();
      const greetings = {
        "தமிழ்": "வணக்கம்! உங்கள் பரிந்துரைக்கப்பட்ட பயிர்கள், லாபம், விதைப்பு தேதி, மண்டி விலை அல்லது நீர் வசதி பற்றி கேளுங்கள்.",
        "हिन्दी": "नमस्ते! अपनी अनुशंसित फसलों, लाभ, बुवाई की तारीख, मंडी भाव या बजट के बारे में पूछें।",
        "తెలుగు": "నమస్కారం! మీ సిఫార్సు చేసిన పంటలు, లాభం, విత్తే తేదీ లేదా మార్కెట్ ధర గురించి అడగండి.",
        "മലയാളം": "നമസ്കാരം! ശുപാർശ ചെയ്ത വിളകൾ, ലാഭം, വിതയ്ക്കുന്ന തീയതി, വിപണി വില എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ.",
        "ಕನ್ನಡ": "ನಮಸ್ಕಾರ! ಶಿಫಾರಸು ಮಾಡಿದ ಬೆಳೆಗಳು, ಲಾಭ, ಬಿತ್ತನೆ ದಿನಾಂಕ ಅಥವಾ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಬಗ್ಗೆ ಕೇಳಿ.",
      };
      appendMessageDOM("bot", greetings[lang] || "Vanakkam! Ask me about your recommended crops, profit, sowing date, festival demand, water, or budget.", lang, false);
      return;
    }
    hist.forEach(item => appendMessageDOM(item.sender, item.text, item.lang || "English", false));
  }

  function appendMessageDOM(sender, text, lang, persist = true) {
    const box = document.getElementById("chat-messages");
    if (!box) return;

    const wrap = document.createElement("div");
    wrap.className = sender === "user" ? "chat-msg chat-msg-user" : "chat-msg chat-msg-bot";

    const bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    bubble.textContent = text;
    wrap.appendChild(bubble);

    if (sender === "bot") {
      const actions = document.createElement("div");
      actions.className = "chat-bot-actions";

      // Speaker button (Speech Synthesis API)
      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "chat-action-btn";
      speakBtn.textContent = "🔊";
      speakBtn.title = "Listen";
      speakBtn.setAttribute("aria-label", "Read aloud");
      speakBtn.addEventListener("click", () => speakReply(text, lang, speakBtn));
      actions.appendChild(speakBtn);

      // View Full Crop Plan button
      const planBtn = document.createElement("button");
      planBtn.type = "button";
      planBtn.className = "chat-action-btn";
      planBtn.textContent = "View Full Crop Plan";
      planBtn.addEventListener("click", () => {
        const target = document.querySelector(".crop-card") || document.getElementById("form-section");
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
          if (window.innerWidth <= 768) toggleChatPanel();
        } else {
          window.location.href = "/#form-section";
        }
      });
      actions.appendChild(planBtn);

      // Ask Another button
      const askBtn = document.createElement("button");
      askBtn.type = "button";
      askBtn.className = "chat-action-btn";
      askBtn.textContent = "Ask Another";
      askBtn.addEventListener("click", () => {
        const inp = document.getElementById("chat-input");
        if (inp) inp.focus();
      });
      actions.appendChild(askBtn);

      wrap.appendChild(actions);
    }

    box.appendChild(wrap);
    box.scrollTop = box.scrollHeight;

    if (persist) {
      const hist = loadHistory();
      hist.push({ sender, text, lang });
      saveHistory(hist);
    }
  }

  function speakReply(text, lang, btnEl) {
    if (!("speechSynthesis" in window)) {
      showBotNotice(btnEl, "Voice output is not supported in this browser.");
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const targetCode = getSpeechLangCode(lang);
      utter.lang = targetCode;
      const voices = window.speechSynthesis.getVoices() || [];
      const match = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(targetCode.split("-")[0].toLowerCase()));
      if (match) utter.voice = match;
      window.speechSynthesis.speak(utter);
    } catch (e) {
      showBotNotice(btnEl, "Voice playback unavailable.");
    }
  }

  function showBotNotice(anchorEl, msg) {
    const parent = anchorEl ? anchorEl.parentElement : null;
    if (!parent) return;
    let note = parent.querySelector(".chat-voice-note");
    if (!note) {
      note = document.createElement("span");
      note.className = "chat-voice-note";
      parent.appendChild(note);
    }
    note.textContent = msg;
  }

  window.sendQuickChip = function (question) {
    const inp = document.getElementById("chat-input");
    if (inp) inp.value = question;
    submitChatText(question);
  };

  window.handleChatSubmit = function (e) {
    e.preventDefault();
    const inp = document.getElementById("chat-input");
    if (!inp) return;
    const msg = inp.value.trim();
    if (!msg) return;
    inp.value = "";
    submitChatText(msg);
  };

  async function submitChatText(msg) {
    const appLang = getAppLang();
    appendMessageDOM("user", msg, appLang, true);

    const typing = document.getElementById("chat-typing");
    const box = document.getElementById("chat-messages");
    if (typing) typing.style.display = "flex";
    if (box) box.scrollTop = box.scrollHeight;

    const startTime = Date.now();
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": getCsrfToken(),
        },
        body: JSON.stringify({ message: msg, app_lang: appLang }),
      });
      const data = await res.json();
      const elapsed = Date.now() - startTime;
      const waitMs = Math.max(0, 800 - elapsed);

      setTimeout(() => {
        if (typing) typing.style.display = "none";
        if (!res.ok) {
          appendMessageDOM("bot", data.error || "Unable to process your question right now.", appLang, true);
        } else {
          appendMessageDOM("bot", data.reply, data.lang || appLang, true);
        }
      }, waitMs);
    } catch (err) {
      setTimeout(() => {
        if (typing) typing.style.display = "none";
        appendMessageDOM("bot", "Network error. Please check your connection and try again.", appLang, true);
      }, 800);
    }
  }

  window.startChatVoice = function () {
    const btn = document.getElementById("chat-mic-btn");
    const inp = document.getElementById("chat-input");
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      appendMessageDOM("bot", "Voice input is not supported in this browser. Please type your question below.", getAppLang(), false);
      if (inp) inp.focus();
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = getSpeechLangCode(getAppLang());
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      if (btn) btn.classList.add("listening");
      rec.start();
      rec.onresult = (ev) => {
        const transcript = ev.results[0][0].transcript;
        if (inp) inp.value = transcript;
        if (btn) btn.classList.remove("listening");
        if (transcript.trim()) submitChatText(transcript.trim());
      };
      rec.onerror = () => {
        if (btn) btn.classList.remove("listening");
        appendMessageDOM("bot", "Microphone permission unavailable. Please type your question.", getAppLang(), false);
      };
      rec.onend = () => {
        if (btn) btn.classList.remove("listening");
      };
    } catch (e) {
      if (btn) btn.classList.remove("listening");
      appendMessageDOM("bot", "Voice input unavailable. Please type your question.", getAppLang(), false);
    }
  };
})();

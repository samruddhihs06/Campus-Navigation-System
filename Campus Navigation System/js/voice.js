// Campus Navigation System - Step 6: English voice guidance.
// Uses the browser's built-in Web Speech API (speechSynthesis): free, no internet
// service or API key needed. Prefers an Indian English voice when one is installed.

const Voice = (() => {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  let voice = null;
  let muted = false;
  try {
    muted = localStorage.getItem("campusNavMuted") === "1"; // remember mute between visits
  } catch (e) {
    /* storage not available: start unmuted */
  }

  // Pick the best English voice: Indian English, then British, then any English
  function pickVoice() {
    const voices = window.speechSynthesis.getVoices();
    voice =
      voices.find((v) => v.lang === "en-IN") ||
      voices.find((v) => v.lang.startsWith("en-GB")) ||
      voices.find((v) => v.lang.startsWith("en")) ||
      null;
  }

  if (supported) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice; // voices load a moment later in Chrome
  }

  // Speak a sentence. interrupt = stop whatever is being said first.
  function speak(text, { interrupt = true } = {}) {
    if (!supported || muted || !text) return;
    if (interrupt) window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : "en-IN";
    u.rate = 0.95; // slightly slower than normal, easier to follow while walking
    window.speechSynthesis.speak(u);
  }

  function stop() {
    if (supported) window.speechSynthesis.cancel();
  }

  function setMuted(value) {
    muted = value;
    try {
      localStorage.setItem("campusNavMuted", value ? "1" : "0");
    } catch (e) {
      /* ignore */
    }
    if (value) stop();
  }

  return { supported, speak, stop, setMuted, isMuted: () => muted };
})();

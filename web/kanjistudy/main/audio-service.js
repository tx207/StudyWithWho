(() => {
  'use strict';
  const supported = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let voices = [];
  let current = null;
  let onState = () => {};
  function refreshVoices() { if (supported()) voices = window.speechSynthesis.getVoices(); }
  if (supported()) { refreshVoices(); window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices); }
  function getJapaneseVoice() { refreshVoices(); return voices.find(voice => /^ja(-|_)?JP$/i.test(voice.lang)) || voices.find(voice => /^ja/i.test(voice.lang)) || null; }
  function stop() { if (supported()) window.speechSynthesis.cancel(); current = null; onState(null, 'idle'); }
  function speak(text, options = {}) {
    if (!supported()) { onState(options.id, 'unsupported'); return false; }
    const content = String(text || '').trim(); if (!content) return false;
    stop(); const utterance = new SpeechSynthesisUtterance(content); const voice = getJapaneseVoice();
    utterance.lang = 'ja-JP'; utterance.rate = Math.min(1.2, Math.max(.7, options.rate || .9)); if (voice) utterance.voice = voice;
    current = utterance; onState(options.id, voice ? 'speaking' : 'no-voice');
    utterance.onend = () => { if (current === utterance) { current = null; onState(options.id, 'idle'); } };
    utterance.onerror = () => { if (current === utterance) { current = null; onState(options.id, 'error'); } };
    window.speechSynthesis.speak(utterance); return true;
  }
  window.MinnaAudio = {speak,stop,pause:()=>supported()&&window.speechSynthesis.pause(),resume:()=>supported()&&window.speechSynthesis.resume(),getJapaneseVoice,isSupported:supported,onStateChange(callback){onState=callback;}};
})();

/* Shared Japanese furigana renderer. Uses only verified word-level readings from project data. */
(() => {
  'use strict';
  const lexicon = new Map();
  let ready = false;
  const kanjiRE = /[一-龯々〆ヵヶ]/;
  const kanaRE = /^[\u3040-\u30ffー\s・]+$/;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function add(word, reading) {
    word = String(word || '').trim(); reading = String(reading || '').trim();
    const paired = word.match(/^([\u3040-\u30ffー]+)\s*[（(]([^）)]+)[）)]$/);
    if (paired && kanjiRE.test(paired[2]) && kanaRE.test(paired[1])) { if (!reading) reading = paired[1]; word = paired[2]; }
    else word = word.replace(/\s*[（(][^）)]*[）)]\s*/g, '').trim();
    if (!word || !reading || !kanjiRE.test(word) || !kanaRE.test(reading)) return;
    const list = lexicon.get(word) || new Set(); list.add(reading); lexicon.set(word, list);
  }
  function addSegments(segments) { (segments || []).forEach(s => add(s.text, s.reading)); }
  function addQuestion(q) {
    addSegments(q.segments);
    if (q.targetWord && q.targetReading) add(q.targetWord, q.targetReading);
    if (q.stimulus && q.reading) add(q.stimulus, q.reading);
    (q.relatedVocab || []).forEach(v => add(v.word, v.reading));
  }
  function ingest(data) {
    for (const lesson of data?.lessons || []) {
      for (const v of lesson.vocabulary || []) add(v.japanese || v.word, v.reading);
      for (const ex of lesson.examples || []) addSegments(ex.segments);
    }
  }
  async function load() {
    const paths = ['data/minna-no-nihongo-50-lessons.json','data/minna-textbook.json','data/minna-assessment-bank.json','data/question-bank.json'];
    const results = await Promise.all(paths.map(path => fetch(path).then(r => r.ok ? r.json() : null).catch(() => null)));
    const [minna, textbook, assessment, questionBank] = results;
    ingest(minna); ingest(textbook);
    for (const lesson of assessment?.lessons || []) for (const q of lesson.questions || []) addQuestion(q);
    for (const q of questionBank?.questions || []) addQuestion(q);
    for (const passage of questionBank?.passages || []) {
      for (const s of passage.sentences || []) addSegments(s.segments);
      for (const doc of passage.documents || []) for (const s of doc.sentences || []) addSegments(s.segments);
      for (const v of passage.keyVocabulary || []) add(v.word, v.reading);
    }
    // Bổ sung từ điển kanji đơn lẻ từ kanji_dictionary.json
    try {
      const dictResp = await fetch('data/kanji_dictionary.json');
      if (dictResp.ok) {
        const dict = await dictResp.json();
        for (const [kanji, meta] of Object.entries(dict)) {
          const onReadings = (meta.on_readings || []).filter((r) => /^[\u3040-\u30ffー]+$/.test(r));
          const kunReadings = (meta.kun_readings || [])
            .map((r) => r.replace(/[.-]/g, ''))
            .filter((r) => /^[\u3040-\u30ffー]+$/.test(r));
          const reading = onReadings[0] || kunReadings[0];
          if (kanji && reading && kanjiRE.test(kanji)) {
            const existing = lexicon.get(kanji) || new Set();
            existing.add(reading);
            lexicon.set(kanji, existing);
          }
        }
      }
    } catch (e) {
      console.warn('Không nạp được kanji_dictionary.json:', e);
    }
    // Giữ chỉ từ có đúng 1 cách đọc rõ ràng; kanji đơn lẻ giữ cách đọc đầu tiên đã thêm
    for (const [word, readings] of lexicon) {
      if (readings.size !== 1) {
        if (word.length === 1 && kanjiRE.test(word)) {
          const firstReading = readings.values().next().value;
          lexicon.set(word, new Set([firstReading]));
        } else {
          lexicon.delete(word);
        }
      }
    }
    ready = true;
    window.dispatchEvent(new CustomEvent('furigana:ready'));
  }
  function render(text, { enabled = true } = {}) {
    const source = String(text ?? '');
    if (!enabled || !source || !ready) return esc(source);
    const words = [...lexicon.keys()].sort((a,b) => b.length - a.length);
    let out = '', i = 0;
    while (i < source.length) {
      let found = null;
      for (const word of words) if (source.startsWith(word, i)) { found = word; break; }
      if (found && found.length === 1 && kanjiRE.test(found) && (kanjiRE.test(source[i - 1] || '') || kanjiRE.test(source[i + 1] || ''))) found = null;
      if (found) {
        const reading = [...lexicon.get(found)][0];
        out += `<ruby>${esc(found)}<rp>(</rp><rt>${esc(reading)}</rt><rp>)</rp></ruby>`;
        i += found.length;
      } else { out += esc(source[i]); i++; }
    }
    return out;
  }
  function renderSegments(segments, { enabled = true } = {}) {
    return (segments || []).map(seg => seg.reading && enabled
      ? `<ruby>${esc(seg.text)}<rp>(</rp><rt>${esc(seg.reading)}</rt><rp>)</rp></ruby>`
      : render(seg.text, { enabled })).join('');
  }
  window.JapaneseFurigana = { render, renderSegments, add, addSegments, isReady: () => ready };
  load();
})();

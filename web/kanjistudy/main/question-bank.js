/* question-bank.js — Runtime module for Question Bank, Particle Practice, Reading, Listening
   Phụ thuộc: app.js (window.KanjiMichiApp)
   Xuất: window.QuestionBank
*/
(function () {
  'use strict';

  // ── Hằng số ──────────────────────────────────────────────────────────
  const STORAGE_KEY = 'kanjiMichi';
  const QB_SUB_KEY  = 'questionBank';
  const DATA_URL    = 'data/question-bank.json';

  // ── State ─────────────────────────────────────────────────────────────
  let _db = { passages: [], audios: [], questions: [] };
  let _ready = false;
  const _callbacks = [];

  // ── Storage helpers ───────────────────────────────────────────────────
  function _loadStore() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
  }
  function _saveStore(root) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(root)); } catch (e) { console.warn('QB: localStorage write failed', e); }
  }
  function _getQBStore() { const r = _loadStore(); return r[QB_SUB_KEY] || {}; }
  function _setQBStore(data) { const r = _loadStore(); r[QB_SUB_KEY] = data; _saveStore(r); }

  // ── Init ──────────────────────────────────────────────────────────────
  function _init() {
    fetch(DATA_URL)
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(json => {
        _db.passages  = json.passages  || [];
        _db.audios    = json.audios    || [];
        // Merge local admin overrides on top
        const admin = (_loadStore().adminBank || {});
        const overrides = admin.overrides || {};
        _db.questions = (json.questions || []).map(q => overrides[q.id] ? { ...q, ...overrides[q.id] } : q);
        // Append locally created questions
        const localNew = admin.localQuestions || [];
        _db.questions = _db.questions.concat(localNew);
        _ready = true;
        _callbacks.forEach(fn => fn());
        _callbacks.length = 0;
        console.log(`QB: loaded ${_db.questions.length} questions, ${_db.passages.length} passages, ${_db.audios.length} audios`);
      })
      .catch(err => console.error('QB: failed to load question-bank.json', err));
  }

  // ── Public API ────────────────────────────────────────────────────────
  const QB = {
    onReady(fn) { if (_ready) fn(); else _callbacks.push(fn); },

    // Filter questions by any combination of filters
    getQuestions({ module, jlptLevel, questionType, status, passageId, audioId } = {}) {
      return _db.questions.filter(q => {
        if (module       && q.module       !== module)       return false;
        if (jlptLevel    && q.jlptLevel    !== jlptLevel)    return false;
        if (questionType && q.questionType !== questionType) return false;
        if (status       && q.status       !== status)       return false;
        if (passageId    && q.passageId    !== passageId)    return false;
        if (audioId      && q.audioId      !== audioId)      return false;
        return true;
      });
    },

    getQuestion(id) { return _db.questions.find(q => q.id === id) || null; },
    getPassage(id)  { return _db.passages.find(p => p.id === id)  || null; },
    getAudio(id)    { return _db.audios.find(a => a.id === id)     || null; },
    getAllPassages() { return [..._db.passages]; },
    getAllAudios()   { return [..._db.audios]; },

    // Render a passage (array of sentences with segments) → HTML string with ruby
    renderPassage(passage, { showFurigana = true, highlightIds = [] } = {}) {
      if (!passage) return '<p class="muted">Không tìm thấy đoạn văn.</p>';
      let html = `<div class="passage-block" data-passage-id="${passage.id}">`;
      if (passage.title) html += `<div class="passage-title">${passage.title}</div>`;
      
      const renderSentences = (sentences) => sentences.map(s => {
        const isHl = highlightIds.includes(s.id);
        const cls  = `passage-sentence${isHl ? ' passage-evidence-highlight' : ''}`;
        const text = (s.segments || []).map(seg => {
          if (!seg.reading || !showFurigana) return seg.text;
          return `<ruby>${seg.text}<rp>(</rp><rt>${seg.reading}</rt><rp>)</rp></ruby>`;
        }).join('');
        return `<span class="${cls}" data-sid="${s.id}">${text}</span>`;
      }).join(' ');

      if (passage.sentences) {
        html += `<p class="passage-text">${renderSentences(passage.sentences)}</p>`;
      }
      if (passage.documents) {
        passage.documents.forEach(doc => {
          html += `<div class="passage-doc"><div class="passage-doc-label">${doc.label || doc.id}</div>`;
          if (doc.title) html += `<div class="passage-doc-title">${doc.title}</div>`;
          html += `<p class="passage-text">${renderSentences(doc.sentences || [])}</p></div>`;
        });
      }
      if (passage.keyVocabulary && passage.keyVocabulary.length) {
        html += `<div class="passage-vocab"><span class="eyebrow">TỪ VỰNG TRỌNG TÂM</span><ul>`;
        passage.keyVocabulary.forEach(v => {
          html += `<li><strong>${v.word}</strong> <span class="kana">${v.reading}</span> — ${v.meaning_vi}</li>`;
        });
        html += '</ul></div>';
      }
      html += '</div>';
      return html;
    },

    // Render a question → HTML string
    renderQuestion(q, { showAnswer = false, questionNumber = null } = {}) {
      if (!q) return '';
      const num = questionNumber ? `<span class="q-num">Câu ${questionNumber}</span>` : '';
      let html = `<div class="question-card" data-qid="${q.id}" data-type="${q.questionType}">`;
      html += `<div class="q-meta">${num}<span class="q-badge">${q.questionType}</span><span class="q-level level-${q.jlptLevel}">${q.jlptLevel}</span></div>`;
      html += `<div class="q-prompt">${q.prompt.replace(/\n/g, '<br>')}</div>`;

      // Interaction types
      if (q.interaction === 'multi_blank') {
        html += _renderMultiBlank(q, showAnswer);
      } else if (q.interaction === 'error_spot') {
        html += _renderErrorSpot(q, showAnswer);
      } else if (q.interaction === 'tile_order') {
        html += _renderTileOrder(q, showAnswer);
      } else if (q.questionType === 'G02') {
        html += _renderComposition(q, showAnswer);
      } else {
        // Default: radio options
        html += _renderRadio(q, showAnswer);
      }

      if (showAnswer && q.explanation) {
        html += `<div class="q-explanation"><strong>Giải thích:</strong> ${q.explanation}</div>`;
      }
      if (showAnswer && q.relatedVocab && q.relatedVocab.length) {
        html += `<div class="q-vocab"><strong>Từ liên quan:</strong> ` +
          q.relatedVocab.map(v => `${v.word}【${v.reading}】${v.meaning_vi}`).join(' · ') + `</div>`;
      }
      html += '</div>';
      return html;
    },

    // Progress management
    saveProgress(data) {
      const store = _getQBStore();
      _setQBStore({ ...store, ...data, updatedAt: Date.now() });
    },
    loadProgress() { return _getQBStore(); },

    // Admin: add/update question locally
    adminSaveQuestion(q) {
      const root = _loadStore();
      const ab = root.adminBank || { overrides: {}, localQuestions: [] };
      const isNew = !_db.questions.find(x => x.id === q.id);
      if (isNew) {
        ab.localQuestions = ab.localQuestions || [];
        ab.localQuestions = ab.localQuestions.filter(x => x.id !== q.id);
        ab.localQuestions.push(q);
        _db.questions = _db.questions.filter(x => x.id !== q.id);
        _db.questions.push(q);
      } else {
        ab.overrides = ab.overrides || {};
        ab.overrides[q.id] = q;
        _db.questions = _db.questions.map(x => x.id === q.id ? { ...x, ...q } : x);
      }
      root.adminBank = ab;
      _saveStore(root);
    },
    adminDeleteQuestion(id) {
      const root = _loadStore();
      const ab = root.adminBank || { overrides: {}, localQuestions: [] };
      delete (ab.overrides || {})[id];
      ab.localQuestions = (ab.localQuestions || []).filter(x => x.id !== id);
      _db.questions = _db.questions.filter(x => x.id !== id);
      root.adminBank = ab;
      _saveStore(root);
    },
    adminExport() {
      return JSON.stringify({ passages: _db.passages, audios: _db.audios, questions: _db.questions }, null, 2);
    }
  };

  // ── Private renderers ─────────────────────────────────────────────────
  function _renderRadio(q, showAnswer) {
    let html = '<div class="q-options">';
    (q.options || []).forEach((opt, i) => {
      const lbl = String.fromCharCode(65 + i);
      const isCorrect = opt === q.answer;
      const cls = showAnswer ? (isCorrect ? 'q-opt correct' : 'q-opt') : 'q-opt';
      html += `<label class="${cls}"><input type="radio" name="q_${q.id}" value="${i}" ${showAnswer ? 'disabled' : ''}> <span class="opt-lbl">${lbl}.</span> ${opt}${showAnswer && isCorrect ? ' ✓' : ''}</label>`;
    });
    html += '</div>';
    return html;
  }

  function _renderComposition(q, showAnswer) {
    let html = '<div class="q-composition">';
    if (q.compositionParts) {
      html += '<div class="comp-parts">';
      q.compositionParts.forEach((p, i) => {
        html += `<span class="comp-tile" data-idx="${i}">${p}</span>`;
      });
      html += '</div>';
    }
    if (showAnswer) {
      html += `<div class="comp-answer">★ vị trí ★ là: <strong>${q.answer}</strong></div>`;
      if (q.correctSequence) {
        html += `<div class="comp-seq">${q.correctSequence.join(' ')}</div>`;
      }
    }
    html += '</div>';
    return html;
  }

  function _renderMultiBlank(q, showAnswer) {
    let html = '<div class="q-multi-blank">';
    (q.blanks || []).forEach(blank => {
      html += `<div class="blank-row"><span class="blank-num">[${blank.id}]</span><div class="q-options inline">`;
      (blank.options || []).forEach((opt, i) => {
        const lbl = String.fromCharCode(65 + i);
        const isCorrect = opt === blank.answer;
        const cls = showAnswer ? (isCorrect ? 'q-opt correct' : 'q-opt') : 'q-opt';
        html += `<label class="${cls}"><input type="radio" name="blank_${q.id}_${blank.id}" value="${i}" ${showAnswer ? 'disabled' : ''}> ${lbl}. ${opt}${showAnswer && isCorrect ? ' ✓' : ''}</label>`;
      });
      html += '</div></div>';
    });
    html += '</div>';
    return html;
  }

  function _renderErrorSpot(q, showAnswer) {
    let html = '<div class="q-error-spot">';
    (q.segments || []).forEach((seg, i) => {
      const cls = showAnswer && i === q.errorSegmentIndex ? 'error-seg highlight-error' : 'error-seg';
      html += `<span class="${cls}" data-idx="${i}">${seg}</span>`;
    });
    html += '</div>';
    if (showAnswer) html += `<div class="q-correction">Sửa thành: <strong>${q.correction}</strong></div>`;
    return html;
  }

  function _renderTileOrder(q, showAnswer) {
    let html = '<div class="q-tile-order">';
    (q.tiles || []).forEach((tile, i) => {
      html += `<span class="order-tile" data-idx="${i}">${tile}</span>`;
    });
    html += '</div>';
    if (showAnswer && q.correctOrder) {
      const ordered = q.correctOrder.map(i => q.tiles[i]).join(' ');
      html += `<div class="tile-answer">Thứ tự đúng: <strong>${ordered}</strong></div>`;
    }
    return html;
  }

  // ── Boot ──────────────────────────────────────────────────────────────
  window.QuestionBank = QB;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _init);
  } else {
    _init();
  }
})();

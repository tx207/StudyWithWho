/* jlpt-mock.js — JLPT Mock Test Module (N5–N1)
   Phụ thuộc: app.js (window.KanjiMichiApp), question-bank.js (window.QuestionBank)
   View ID: jlptMockView
   localStorage key: kanjiMichi.jlptMock
*/
(function () {
  'use strict';

  // ── Hằng số ──────────────────────────────────────────────────────────
  const STORAGE_KEY  = 'kanjiMichi';
  const MOCK_SUB_KEY = 'jlptMock';
  const AUTO_SAVE_MS = 30000;

  // Cấu trúc thi thật JLPT (nguồn: jlpt.or.jp)
  const BLUEPRINTS = {
    N5: { totalMin: 90,  passScore: 80,  totalMax: 180, perSectionMin: null,
          sections: [
            { name: 'Ngôn ngữ (Chữ · Từ vựng · Ngữ pháp)',
              modules: ['vocabulary','grammar'], questionType: ['V01','V02','G01','G02','G04','G05','G06'],
              count: 32, scoreMax: 120 },
            { name: 'Đọc hiểu',
              modules: ['reading'], questionType: null,
              count: 10, scoreMax: 60 }
          ]
        },
    N4: { totalMin: 115, passScore: 90,  totalMax: 180, perSectionMin: null,
          sections: [
            { name: 'Ngôn ngữ (Chữ · Từ vựng · Ngữ pháp)',
              modules: ['vocabulary','grammar'], questionType: null,
              count: 32, scoreMax: 120 },
            { name: 'Đọc hiểu',
              modules: ['reading'], questionType: null,
              count: 13, scoreMax: 60 }
          ]
        },
    N3: { totalMin: 140, passScore: 95,  totalMax: 180, perSectionMin: 19,
          sections: [
            { name: 'Ngôn ngữ (Chữ · Từ vựng)',
              modules: ['vocabulary'], questionType: null,
              count: 22, scoreMax: 60 },
            { name: 'Ngữ pháp · Đọc hiểu',
              modules: ['grammar','reading'], questionType: null,
              count: 23, scoreMax: 60 },
            { name: 'Nghe hiểu',
              modules: ['listening'], questionType: null,
              count: 23, scoreMax: 60 }
          ]
        },
    N2: { totalMin: 155, passScore: 90,  totalMax: 180, perSectionMin: 19,
          sections: [
            { name: 'Ngôn ngữ (Chữ · Từ vựng)',
              modules: ['vocabulary'], questionType: null,
              count: 20, scoreMax: 60 },
            { name: 'Ngữ pháp · Đọc hiểu',
              modules: ['grammar','reading'], questionType: null,
              count: 24, scoreMax: 60 },
            { name: 'Nghe hiểu',
              modules: ['listening'], questionType: null,
              count: 20, scoreMax: 60 }
          ]
        },
    N1: { totalMin: 170, passScore: 100, totalMax: 180, perSectionMin: 19,
          sections: [
            { name: 'Ngôn ngữ (Chữ · Từ vựng)',
              modules: ['vocabulary'], questionType: null,
              count: 25, scoreMax: 60 },
            { name: 'Ngữ pháp · Đọc hiểu',
              modules: ['grammar','reading'], questionType: null,
              count: 25, scoreMax: 60 },
            { name: 'Nghe hiểu',
              modules: ['listening'], questionType: null,
              count: 20, scoreMax: 60 }
          ]
        }
  };

  // ── State ─────────────────────────────────────────────────────────────
  let _session = null;    // {id, level, sections[], allQuestions[], currentQ, answers{}, marked: Set, startedAt, limitMs, status}
  let _timerInterval = null;
  let _autoSaveInterval = null;
  let _view = null;

  // ── Storage ───────────────────────────────────────────────────────────
  function _loadStore()       { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; } }
  function _saveStore(root)   { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(root)); } catch (e) { console.warn(e); } }
  function _loadSession()     { return _loadStore()[MOCK_SUB_KEY] || null; }
  function _saveSession(ses)  { const r = _loadStore(); r[MOCK_SUB_KEY] = ses; _saveStore(r); }
  function _clearSession()    { const r = _loadStore(); delete r[MOCK_SUB_KEY]; _saveStore(r); }

  // ── Utilities ─────────────────────────────────────────────────────────
  function _fmtTime(ms) {
    if (ms <= 0) return '00:00';
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    return String(m).padStart(2,'0') + ':' + String(s % 60).padStart(2,'0');
  }

  function _shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ── Question Sampling ─────────────────────────────────────────────────
  function _sampleQuestions(level, blueprint) {
    const QB = window.QuestionBank;
    const allQ = QB.getQuestions({ status: 'published', jlptLevel: level });
    // Exclude handwriting/canvas types
    const eligible = allQ.filter(q =>
      q.questionType !== 'WRITING' && q.interaction !== 'canvas' &&
      !['writing', 'handwriting'].includes(q.module)
    );

    const sampled = [];
    blueprint.sections.forEach(sec => {
      let pool = eligible.filter(q => sec.modules.includes(q.module));
      if (sec.questionType) {
        pool = pool.filter(q => sec.questionType.includes(q.questionType));
      }
      const picked = _shuffle(pool).slice(0, sec.count);
      // Pad with available if not enough
      sampled.push(...picked);
    });

    return sampled;
  }

  // ── Build Session ─────────────────────────────────────────────────────
  function _buildSession(level) {
    const bp = BLUEPRINTS[level];
    if (!bp) { alert('Cấp độ không hợp lệ'); return null; }

    const allQuestions = _sampleQuestions(level, bp);
    if (allQuestions.length === 0) {
      alert('Chưa có câu hỏi đủ điều kiện cho cấp độ ' + level + '.\nVui lòng thêm câu hỏi vào ngân hàng.');
      return null;
    }

    return {
      id:          Date.now(),
      level,
      blueprint:   bp,
      allQuestions,
      currentQ:    0,
      answers:     {},
      marked:      [],   // Array (serialisable) thay vì Set
      startedAt:   Date.now(),
      limitMs:     bp.totalMin * 60 * 1000,
      status:      'active'   // active | submitted | reviewed
    };
  }

  // ── UI Helpers ────────────────────────────────────────────────────────
  function _el(id)   { return document.getElementById(id); }
  function _html(id, h) { const e = _el(id); if (e) e.innerHTML = h; }

  // ── Render: Setup screen ──────────────────────────────────────────────
  function _renderSetup() {
    const levels = ['N5','N4','N3','N2','N1'];
    let html = `
      <div class="jlpt-setup">
        <div class="eyebrow">THI THỬ JLPT</div>
        <h1>Chọn cấp độ</h1>
        <p class="muted">Đề thi mô phỏng cấu trúc chính thức. Thời gian được đếm ngược thực tế.</p>
        <div class="jlpt-level-grid">
          ${levels.map(l => {
            const bp = BLUEPRINTS[l];
            return `<button class="jlpt-level-btn" data-level="${l}">
              <div>${l}</div>
              <div style="font-size:.7rem;font-weight:400;margin-top:.25rem">${bp.totalMin} phút</div>
            </button>`;
          }).join('')}
        </div>`;

    // Show saved session if exists
    const saved = _loadSession();
    if (saved && saved.status === 'active') {
      const elapsed = Date.now() - saved.startedAt;
      const remaining = Math.max(0, saved.limitMs - elapsed);
      html += `<div class="admin-form" style="margin-top:1.5rem;text-align:left">
        <h3>⏸ Bài thi chưa hoàn thành</h3>
        <p>Cấp độ: <strong>${saved.level}</strong> · Còn lại: <strong>${_fmtTime(remaining)}</strong> · Đã trả lời: <strong>${Object.keys(saved.answers).length}/${saved.allQuestions.length}</strong></p>
        <div class="modal-actions" style="justify-content:flex-start">
          <button class="primary-btn" id="jlptResume">Tiếp tục bài thi →</button>
          <button class="secondary-btn" id="jlptDiscard">Huỷ bài thi</button>
        </div>
      </div>`;
    }
    html += '</div>';
    if (_view) _view.innerHTML = html;

    // Events
    _view.querySelectorAll('.jlpt-level-btn').forEach(btn => {
      btn.addEventListener('click', () => _startNew(btn.dataset.level));
    });
    const resumeBtn = _el('jlptResume');
    if (resumeBtn) resumeBtn.addEventListener('click', () => {
      _session = saved;
      _session.marked = new Set(_session.marked); // restore Set
      _renderTest();
    });
    const discardBtn = _el('jlptDiscard');
    if (discardBtn) discardBtn.addEventListener('click', () => {
      if (confirm('Bạn có chắc muốn huỷ bài thi hiện tại không?')) {
        _clearSession();
        _renderSetup();
      }
    });
  }

  // ── Start New Test ────────────────────────────────────────────────────
  function _startNew(level) {
    window.QuestionBank.onReady(() => {
      const ses = _buildSession(level);
      if (!ses) return;
      _session = ses;
      _session.marked = new Set();
      _saveSession({ ..._session, marked: [] });
      _renderTest();
    });
  }

  // ── Render: Test Screen ───────────────────────────────────────────────
  function _renderTest() {
    if (!_session) { _renderSetup(); return; }

    const ses     = _session;
    const q       = ses.allQuestions[ses.currentQ];
    const total   = ses.allQuestions.length;
    const elapsed = Date.now() - ses.startedAt;
    const remMs   = Math.max(0, ses.limitMs - elapsed);
    const isMarked = ses.marked instanceof Set
      ? ses.marked.has(ses.currentQ)
      : (ses.marked || []).includes(ses.currentQ);

    // ── Layout shell ─────────────────────────────────────────────────
    const html = `
      <div class="jlpt-mock-shell">
        <div class="jlpt-header">
          <div class="jlpt-title-bar">JLPT ${ses.level} Mock Test</div>
          <div id="jlptTimer" class="jlpt-timer">${_fmtTime(remMs)}</div>
          <div>Câu <strong id="jlptCurNum">${ses.currentQ + 1}</strong> / ${total}</div>
        </div>
        <div class="jlpt-body">
          <aside class="jlpt-nav">
            <div class="jlpt-nav-title">Điều hướng</div>
            <div class="jlpt-nav-grid" id="jlptNavGrid"></div>
          </aside>
          <div class="jlpt-content" id="jlptContent"></div>
        </div>
        <div class="jlpt-submit-bar">
          <button class="jlpt-mark-btn ${isMarked ? 'active' : ''}" id="jlptMarkBtn">
            ${isMarked ? '🚩 Đã đánh dấu' : '🚩 Đánh dấu để xem lại'}
          </button>
          <div style="display:flex;gap:.5rem">
            <button class="secondary-btn" id="jlptPrev">← Trước</button>
            <button class="secondary-btn" id="jlptNext">Tiếp theo →</button>
            <button class="jlpt-submit-btn" id="jlptSubmit">Nộp bài</button>
          </div>
        </div>
      </div>`;
    if (_view) _view.innerHTML = html;

    _renderNavGrid();
    _renderCurrentQuestion();
    _startTimer();
    _startAutoSave();

    // Events
    _el('jlptPrev')    ?.addEventListener('click', () => _navigate(-1));
    _el('jlptNext')    ?.addEventListener('click', () => _navigate(+1));
    _el('jlptSubmit')  ?.addEventListener('click', () => _confirmSubmit());
    _el('jlptMarkBtn') ?.addEventListener('click', () => _toggleMark());
  }

  // ── Nav Grid ──────────────────────────────────────────────────────────
  function _renderNavGrid() {
    if (!_session) return;
    const ses = _session;
    const marked = ses.marked instanceof Set ? ses.marked : new Set(ses.marked || []);
    let html = '';
    ses.allQuestions.forEach((_, i) => {
      const answered = ses.answers[i] !== undefined;
      const isMark   = marked.has(i);
      const isCur    = i === ses.currentQ;
      let cls = 'jlpt-nav-cell';
      if (isCur)    cls += ' current';
      if (isMark)   cls += ' marked';
      else if (answered) cls += ' answered';
      html += `<button class="${cls}" data-qi="${i}">${i + 1}</button>`;
    });
    const grid = _el('jlptNavGrid');
    if (grid) {
      grid.innerHTML = html;
      grid.querySelectorAll('.jlpt-nav-cell').forEach(btn => {
        btn.addEventListener('click', () => {
          _session.currentQ = parseInt(btn.dataset.qi, 10);
          _renderNavGrid();
          _renderCurrentQuestion();
          _updateHeader();
        });
      });
    }
  }

  // ── Render Current Question ───────────────────────────────────────────
  function _renderCurrentQuestion() {
    if (!_session) return;
    const ses = _session;
    const q   = ses.allQuestions[ses.currentQ];
    if (!q) return;

    const QB = window.QuestionBank;
    let html = '';

    // Passage block (linked questions)
    if (q.passageId) {
      const passage = QB.getPassage(q.passageId);
      if (passage) {
        html += QB.renderPassage(passage, { showFurigana: true });
      }
    }
    // Audio block
    if (q.audioId) {
      const audio = QB.getAudio(q.audioId);
      if (audio) html += _renderAudioBlock(audio, ses.level);
    }

    // Question prompt + options
    html += `<div class="question-card" data-qid="${q.id}">`;
    html += `<div class="q-meta"><span class="q-num">Câu ${ses.currentQ + 1}</span><span class="q-badge">${q.questionType}</span><span class="q-level level-${q.jlptLevel}">${q.jlptLevel}</span></div>`;
    html += `<div class="q-prompt">${q.prompt.replace(/\n/g,'<br>')}</div>`;

    if (q.interaction === 'multi_blank') {
      html += _renderMultiBlank(q);
    } else if (q.questionType === 'G02') {
      html += _renderComposition(q);
    } else {
      html += _renderOptions(q);
    }
    html += '</div>';

    const content = _el('jlptContent');
    if (content) {
      content.innerHTML = html;
      // Restore saved answer
      _restoreAnswer(q);
      // Bind answer events
      _bindAnswerEvents(q);
    }
  }

  function _renderOptions(q) {
    const saved = _session.answers[_session.currentQ];
    let html = '<div class="q-options">';
    (q.options || []).forEach((opt, i) => {
      const lbl = String.fromCharCode(65 + i);
      const checked = saved === i ? 'checked' : '';
      html += `<label class="q-opt"><input type="radio" name="q_${q.id}" value="${i}" ${checked}> <span class="opt-lbl">${lbl}.</span> ${opt}</label>`;
    });
    html += '</div>';
    return html;
  }

  function _renderMultiBlank(q) {
    const saved = _session.answers[_session.currentQ] || {};
    let html = '<div class="q-multi-blank">';
    (q.blanks || []).forEach(blank => {
      html += `<div class="blank-row"><span class="blank-num">[${blank.id}]</span><div class="q-options inline">`;
      (blank.options || []).forEach((opt, i) => {
        const lbl = String.fromCharCode(65 + i);
        const checked = saved[blank.id] === i ? 'checked' : '';
        html += `<label class="q-opt"><input type="radio" name="blank_${q.id}_${blank.id}" value="${i}" ${checked}> ${lbl}. ${opt}</label>`;
      });
      html += '</div></div>';
    });
    html += '</div>';
    return html;
  }

  function _renderComposition(q) {
    const saved = _session.answers[_session.currentQ];
    let html = '<div class="q-composition">';
    html += '<div class="comp-parts">';
    (q.options || q.compositionParts || []).forEach((p, i) => {
      const lbl = String.fromCharCode(65 + i);
      const checked = saved === i ? 'checked' : '';
      html += `<label class="q-opt" style="cursor:pointer"><input type="radio" name="q_${q.id}" value="${i}" ${checked}> ${lbl}. ${p}</label>`;
    });
    html += '</div></div>';
    return html;
  }

  function _renderAudioBlock(audio, level) {
    // Listening policy: N5/N4 allow replay, N3+ limited
    const replayable = ['N5','N4'].includes(level);
    let html = `<div class="audio-player-wrap">
      <div class="audio-title">${audio.title || audio.id}</div>
      <div class="audio-situation">${audio.situation || ''}</div>
      <div class="audio-script">`;
    (audio.lines || []).forEach(line => {
      html += `<div class="audio-line">
        <span class="audio-speaker">${line.speaker}</span>
        <div>
          <div class="audio-text-jp">${line.text}</div>
          <div class="audio-text-vi">${line.meaning_vi || ''}</div>
        </div>
      </div>`;
    });
    html += `</div>
      <div class="audio-controls">
        ${replayable ? '<button class="replay-btn" onclick="this.disabled=true;setTimeout(()=>this.disabled=false,3000)">▶ Phát lại</button>' : '<span class="audio-policy">※ Chế độ thi: không phát lại</span>'}
      </div>
    </div>`;
    return html;
  }

  function _restoreAnswer(q) {
    const saved = _session.answers[_session.currentQ];
    if (saved === undefined) return;
    if (q.interaction === 'multi_blank') {
      // multi_blank answers stored as object
      return;
    }
    const inp = document.querySelector(`input[name="q_${q.id}"][value="${saved}"]`);
    if (inp) inp.checked = true;
  }

  function _bindAnswerEvents(q) {
    if (q.interaction === 'multi_blank') {
      (q.blanks || []).forEach(blank => {
        document.querySelectorAll(`input[name="blank_${q.id}_${blank.id}"]`).forEach(inp => {
          inp.addEventListener('change', () => {
            if (!_session.answers[_session.currentQ]) _session.answers[_session.currentQ] = {};
            _session.answers[_session.currentQ][blank.id] = parseInt(inp.value, 10);
          });
        });
      });
    } else {
      document.querySelectorAll(`input[name="q_${q.id}"]`).forEach(inp => {
        inp.addEventListener('change', () => {
          _session.answers[_session.currentQ] = parseInt(inp.value, 10);
          _renderNavGrid();
        });
      });
    }
  }

  // ── Navigation ────────────────────────────────────────────────────────
  function _navigate(dir) {
    if (!_session) return;
    const next = _session.currentQ + dir;
    if (next < 0 || next >= _session.allQuestions.length) return;
    _session.currentQ = next;
    _renderNavGrid();
    _renderCurrentQuestion();
    _updateHeader();
  }

  function _updateHeader() {
    const curEl = _el('jlptCurNum');
    if (curEl) curEl.textContent = _session.currentQ + 1;
    const markBtn = _el('jlptMarkBtn');
    if (markBtn) {
      const marked = _session.marked instanceof Set ? _session.marked : new Set(_session.marked || []);
      const isM = marked.has(_session.currentQ);
      markBtn.className = 'jlpt-mark-btn' + (isM ? ' active' : '');
      markBtn.textContent = isM ? '🚩 Đã đánh dấu' : '🚩 Đánh dấu để xem lại';
    }
  }

  // ── Mark for Review ───────────────────────────────────────────────────
  function _toggleMark() {
    if (!_session) return;
    if (!(_session.marked instanceof Set)) _session.marked = new Set(_session.marked || []);
    if (_session.marked.has(_session.currentQ)) {
      _session.marked.delete(_session.currentQ);
    } else {
      _session.marked.add(_session.currentQ);
    }
    _updateHeader();
    _renderNavGrid();
  }

  // ── Timer ─────────────────────────────────────────────────────────────
  function _startTimer() {
    _stopTimer();
    _timerInterval = setInterval(() => {
      if (!_session) return;
      const elapsed = Date.now() - _session.startedAt;
      const remMs   = Math.max(0, _session.limitMs - elapsed);
      const timerEl = _el('jlptTimer');
      if (timerEl) {
        timerEl.textContent = _fmtTime(remMs);
        timerEl.className = 'jlpt-timer' + (remMs < 300000 ? ' warning' : '') + (remMs < 60000 ? ' danger' : '');
      }
      if (remMs <= 0) {
        _stopTimer();
        _autoSubmit();
      }
    }, 1000);
  }
  function _stopTimer() { clearInterval(_timerInterval); _timerInterval = null; }

  // ── Auto-save ─────────────────────────────────────────────────────────
  function _startAutoSave() {
    clearInterval(_autoSaveInterval);
    _autoSaveInterval = setInterval(() => {
      if (_session && _session.status === 'active') {
        _saveSession({ ..._session, marked: [...(_session.marked instanceof Set ? _session.marked : new Set(_session.marked || []))] });
      }
    }, AUTO_SAVE_MS);
  }

  // ── Submit ────────────────────────────────────────────────────────────
  function _confirmSubmit() {
    const answered = Object.keys(_session.answers).length;
    const total    = _session.allQuestions.length;
    const unanswered = total - answered;
    const markedSet  = _session.marked instanceof Set ? _session.marked : new Set(_session.marked || []);
    const markedCnt  = markedSet.size;

    let msg = `Bạn đã trả lời ${answered}/${total} câu hỏi.`;
    if (unanswered > 0) msg += `\n⚠ Còn ${unanswered} câu chưa trả lời.`;
    if (markedCnt > 0)  msg += `\n🚩 Có ${markedCnt} câu được đánh dấu để xem lại.`;
    msg += '\n\nBạn có muốn nộp bài không?';

    // Custom modal
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `<div class="modal-box">
      <h3>Xác nhận nộp bài</h3>
      <p style="white-space:pre-line">${msg}</p>
      <div class="modal-actions">
        <button class="primary-btn" id="confirmYes">Nộp bài</button>
        <button class="secondary-btn" id="confirmNo">Huỷ</button>
      </div>
    </div>`;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#confirmYes').addEventListener('click', () => { document.body.removeChild(backdrop); _submitTest(); });
    backdrop.querySelector('#confirmNo').addEventListener('click',  () => { document.body.removeChild(backdrop); });
  }

  function _autoSubmit() { _submitTest(true); }

  function _submitTest(isAuto = false) {
    if (!_session) return;
    _stopTimer();
    clearInterval(_autoSaveInterval);
    if (isAuto) alert('⏰ Hết giờ! Bài thi đã được nộp tự động.');
    _session.status    = 'submitted';
    _session.submittedAt = Date.now();
    _clearSession();   // No longer active
    _renderScoreReport();
  }

  // ── Score Report ──────────────────────────────────────────────────────
  function _renderScoreReport() {
    if (!_session) return;
    const ses = _session;
    const bp  = ses.blueprint;
    const taken = Math.round((ses.submittedAt - ses.startedAt) / 1000);

    // Score each section
    let sectionOffset = 0;
    const sectionResults = bp.sections.map(sec => {
      const qs = ses.allQuestions.slice(sectionOffset, sectionOffset + sec.count);
      let correct = 0;
      qs.forEach((q, i) => {
        const absIdx = sectionOffset + i;
        const ans    = ses.answers[absIdx];
        if (ans !== undefined) {
          if (q.interaction === 'multi_blank') {
            // Count per blank
            (q.blanks || []).forEach(b => {
              if ((ans || {})[b.id] !== undefined && q.blanks.find(x=>x.id===b.id)?.answer === b.options[(ans || {})[b.id]]) correct++;
            });
          } else {
            const selectedOpt = (q.options || [])[ans];
            if (selectedOpt === q.answer) correct++;
          }
        }
      });
      sectionOffset += sec.count;
      const pct   = qs.length > 0 ? correct / qs.length : 0;
      const pts   = Math.round(pct * sec.scoreMax);
      const minPts = bp.perSectionMin || 0;
      return { name: sec.name, correct, total: qs.length, pts, scoreMax: sec.scoreMax, passed: pts >= minPts };
    });

    const totalPts = sectionResults.reduce((s, r) => s + r.pts, 0);
    const sectionsAllPass = !bp.perSectionMin || sectionResults.every(r => r.passed);
    const overallPass = totalPts >= bp.passScore && sectionsAllPass;

    const minStr = bp.perSectionMin ? ` (tối thiểu ${bp.perSectionMin}đ/phần)` : '';
    const timeStr = `${Math.floor(taken / 60)}p ${taken % 60}s`;

    let html = `<div class="jlpt-score-report">
      <h2>📊 Kết quả thi thử JLPT ${ses.level}</h2>
      <p class="muted" style="text-align:center;margin-bottom:1.5rem">Thời gian làm bài: ${timeStr}</p>
      ${sectionResults.map(r => `
        <div class="jlpt-section-score">
          <div>
            <div class="jlpt-section-name">${r.name}</div>
            <div style="font-size:.82rem;color:var(--muted)">Đúng: ${r.correct}/${r.total}</div>
          </div>
          <div style="text-align:right">
            <div class="jlpt-section-pts">${r.pts}<span style="font-size:1rem;font-weight:400">/${r.scoreMax}</span></div>
            ${bp.perSectionMin ? (r.passed ? '<span class="pass-badge">Đạt</span>' : '<span class="fail-badge">Chưa đạt</span>') : ''}
          </div>
        </div>`).join('')}
      <div class="jlpt-section-score" style="border-top:2px solid var(--accent)">
        <div><div class="jlpt-section-name">Tổng điểm${minStr}</div></div>
        <div style="text-align:right"><div class="jlpt-section-pts">${totalPts}<span style="font-size:1rem">/180</span></div></div>
      </div>
      <div class="jlpt-overall ${overallPass ? 'pass' : 'fail'}">
        <h3>${overallPass ? '🎉 ĐẠT' : '😞 CHƯA ĐẠT'}</h3>
        <p>Điểm đạt yêu cầu: ${bp.passScore}/180</p>
      </div>
      <div style="display:flex;gap:.75rem;justify-content:center;margin-top:1.5rem;flex-wrap:wrap">
        <button class="primary-btn"   id="jlptReviewBtn">Xem lại câu sai →</button>
        <button class="secondary-btn" id="jlptRetryBtn">Thi lại cấp ${ses.level}</button>
        <button class="secondary-btn" id="jlptHomeBtn">← Về màn chọn</button>
      </div>
    </div>`;

    if (_view) _view.innerHTML = html;
    _el('jlptReviewBtn')?.addEventListener('click', () => _renderReview(sectionResults, ses));
    _el('jlptRetryBtn') ?.addEventListener('click', () => _startNew(ses.level));
    _el('jlptHomeBtn')  ?.addEventListener('click', () => { _session = null; _renderSetup(); });
  }

  // ── Review Incorrect ──────────────────────────────────────────────────
  function _renderReview(sectionResults, ses) {
    const QB = window.QuestionBank;
    let html = `<div class="qb-view">
      <div style="display:flex;align-items:center;gap:1rem;margin-bottom:1.5rem">
        <button class="secondary-btn" id="backToReport">← Về kết quả</button>
        <h2 style="margin:0">Xem lại câu sai – JLPT ${ses.level}</h2>
      </div>`;

    ses.allQuestions.forEach((q, i) => {
      const ans = ses.answers[i];
      let isCorrect = false;
      if (ans !== undefined) {
        if (q.interaction === 'multi_blank') {
          isCorrect = (q.blanks || []).every(b => {
            const selOpt = b.options[(ans || {})[b.id]];
            return selOpt === b.answer;
          });
        } else {
          isCorrect = (q.options || [])[ans] === q.answer;
        }
      }
      if (!isCorrect) {
        html += QB.renderQuestion(q, { showAnswer: true, questionNumber: i + 1 });
      }
    });

    if (!html.includes('question-card')) {
      html += '<div class="admin-validation ok" style="text-align:center;padding:2rem;font-size:1.1rem">🎉 Bạn không có câu sai nào!</div>';
    }
    html += '</div>';
    if (_view) _view.innerHTML = html;
    _el('backToReport')?.addEventListener('click', () => _renderScoreReport());
  }

  // ── Mount to view ─────────────────────────────────────────────────────
  function _mount() {
    _view = document.getElementById('jlptMockView');
    if (!_view) return;

    // Check for saved active session
    const saved = _loadSession();
    if (saved && saved.status === 'active') {
      // Let setup screen show the resume option
    }
    _renderSetup();
  }

  // ── Public API ────────────────────────────────────────────────────────
  window.JLPTMock = {
    mount:  _mount,
    start:  _startNew,
    reset() { _stopTimer(); clearInterval(_autoSaveInterval); _clearSession(); _session = null; _mount(); }
  };

  // ── Auto-mount when view becomes active ──────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    // Listen for view changes (app.js calls showView which toggles .active)
    const observer = new MutationObserver(() => {
      const v = document.getElementById('jlptMockView');
      if (v && v.classList.contains('active') && !_view) {
        _mount();
      } else if (v && v.classList.contains('active')) {
        // Re-render setup if not in test
        if (!_session || _session.status !== 'active') _renderSetup();
      }
    });
    const main = document.querySelector('.main-content');
    if (main) observer.observe(main, { subtree: true, attributeFilter: ['class'] });
  });
})();

/* admin.js — Admin Question Bank Panel
   Phụ thuộc: app.js, question-bank.js, question-validator.js
   View ID: adminView  (ẩn với người dùng thông thường; truy cập qua hash #admin)
   localStorage key: kanjiMichi.adminBank
*/
(function () {
  'use strict';

  // ── State ─────────────────────────────────────────────────────────────
  let _view  = null;
  let _tab   = 'questions';   // questions | passages | audios | import
  let _editQ = null;          // Question đang được chỉnh sửa (null = tạo mới)
  let _filters = { module: '', level: '', type: '', status: '' };
  let _page  = 1;
  const PAGE_SIZE = 20;

  // ── Helpers ───────────────────────────────────────────────────────────
  function _el(id)   { return document.getElementById(id); }
  function _html(id, h) { const e = _el(id); if (e) e.innerHTML = h; }
  function _val(id)  { const e = _el(id); return e ? e.value : ''; }

  function _QB()  { return window.QuestionBank; }
  function _QV()  { return typeof window.QuestionValidator !== 'undefined' ? window.QuestionValidator : null; }

  // ── Mount ─────────────────────────────────────────────────────────────
  function _mount() {
    _view = document.getElementById('adminView');
    if (!_view) return;
    _QB().onReady(() => _renderShell());
  }

  // ── Shell Layout ──────────────────────────────────────────────────────
  function _renderShell() {
    if (!_view) return;
    _view.innerHTML = `
      <div class="admin-panel">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem;flex-wrap:wrap;gap:.75rem">
          <div>
            <div class="eyebrow">QUẢN TRỊ</div>
            <h1 style="margin:0">Ngân hàng câu hỏi</h1>
          </div>
          <div style="display:flex;gap:.5rem">
            <button class="secondary-btn" id="adminExportBtn">↓ Xuất JSON</button>
          </div>
        </div>
        <div class="admin-toolbar" style="margin-bottom:1rem">
          ${['questions','passages','audios','import'].map(t =>
            `<button class="particle-filter-btn ${_tab===t?'active':''}" data-tab="${t}">${
              {questions:'Câu hỏi',passages:'Đoạn văn',audios:'Audio',import:'Import'}[t]
            }</button>`).join('')}
        </div>
        <div id="adminTabContent"></div>
      </div>`;

    _view.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => { _tab = btn.dataset.tab; _renderShell(); });
    });
    _el('adminExportBtn')?.addEventListener('click', _exportJSON);

    if (_tab === 'questions') _renderQuestionsTab();
    else if (_tab === 'passages')  _renderPassagesTab();
    else if (_tab === 'audios')    _renderAudiosTab();
    else if (_tab === 'import')    _renderImportTab();
  }

  // ════════════════════════════════════════════════════════════════════
  // TAB: QUESTIONS
  // ════════════════════════════════════════════════════════════════════
  function _renderQuestionsTab() {
    const content = _el('adminTabContent');
    if (!content) return;

    if (_editQ !== null) { _renderEditForm(content); return; }

    // Filter bar
    const all = _QB().getQuestions();
    const modules = [...new Set(all.map(q => q.module))].sort();
    const levels  = ['N5','N4','N3','N2','N1'];
    const types   = [...new Set(all.map(q => q.questionType))].sort();
    const statuses = ['published','draft','pending_review'];

    content.innerHTML = `
      <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:1rem;align-items:center">
        <select class="admin-filter" id="afModule">
          <option value="">Module (tất cả)</option>
          ${modules.map(m => `<option value="${m}" ${_filters.module===m?'selected':''}>${m}</option>`).join('')}
        </select>
        <select class="admin-filter" id="afLevel">
          <option value="">Cấp độ (tất cả)</option>
          ${levels.map(l => `<option value="${l}" ${_filters.level===l?'selected':''}>${l}</option>`).join('')}
        </select>
        <select class="admin-filter" id="afType">
          <option value="">Dạng (tất cả)</option>
          ${types.map(t => `<option value="${t}" ${_filters.type===t?'selected':''}>${t}</option>`).join('')}
        </select>
        <select class="admin-filter" id="afStatus">
          <option value="">Trạng thái (tất cả)</option>
          ${statuses.map(s => `<option value="${s}" ${_filters.status===s?'selected':''}>${s}</option>`).join('')}
        </select>
        <button class="primary-btn" style="margin-left:auto" id="adminNewQ">+ Tạo câu hỏi</button>
      </div>
      <div id="adminQList"></div>`;

    // Events
    ['afModule','afLevel','afType','afStatus'].forEach(id => {
      _el(id)?.addEventListener('change', () => {
        _filters.module = _val('afModule');
        _filters.level  = _val('afLevel');
        _filters.type   = _val('afType');
        _filters.status = _val('afStatus');
        _page = 1;
        _renderQList();
      });
    });
    _el('adminNewQ')?.addEventListener('click', () => { _editQ = {}; _renderQuestionsTab(); });
    _renderQList();
  }

  function _renderQList() {
    const list = _el('adminQList');
    if (!list) return;
    const filtered = _QB().getQuestions(_filters);
    const start = (_page - 1) * PAGE_SIZE;
    const paged = filtered.slice(start, start + PAGE_SIZE);
    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

    if (filtered.length === 0) {
      list.innerHTML = '<p class="muted">Không có câu hỏi nào khớp bộ lọc.</p>';
      return;
    }

    let html = `<div style="font-size:.85rem;color:var(--muted);margin-bottom:.5rem">
      Tìm thấy ${filtered.length} câu hỏi · Trang ${_page}/${totalPages}</div>
      <div style="overflow-x:auto"><table class="admin-table">
        <thead><tr>
          <th>ID</th><th>Module</th><th>Dạng</th><th>Cấp</th><th>Trạng thái</th><th>Prompt</th><th>Thao tác</th>
        </tr></thead><tbody>`;

    paged.forEach(q => {
      const shortPrompt = (q.prompt || '').replace(/\n/g,' ').substring(0, 60) + (q.prompt?.length > 60 ? '…' : '');
      html += `<tr>
        <td><code style="font-size:.78rem">${q.id}</code></td>
        <td>${q.module || ''}</td>
        <td><span class="q-badge">${q.questionType || ''}</span></td>
        <td><span class="q-level level-${q.jlptLevel}">${q.jlptLevel || ''}</span></td>
        <td><span class="admin-status-badge ${q.status || 'draft'}">${q.status || 'draft'}</span></td>
        <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${q.prompt}">${shortPrompt}</td>
        <td><div class="admin-actions">
          <button class="admin-action-btn" data-action="edit"    data-id="${q.id}">✎ Sửa</button>
          <button class="admin-action-btn" data-action="preview" data-id="${q.id}">👁 Xem</button>
          <button class="admin-action-btn danger" data-action="delete" data-id="${q.id}">✕</button>
        </div></td>
      </tr>`;
    });
    html += '</tbody></table></div>';

    // Pagination
    if (totalPages > 1) {
      html += '<div style="display:flex;gap:.4rem;margin-top:1rem;flex-wrap:wrap">';
      for (let p = 1; p <= totalPages; p++) {
        html += `<button class="admin-action-btn ${p===_page?'active':''}" data-page="${p}">${p}</button>`;
      }
      html += '</div>';
    }
    list.innerHTML = html;

    // Bind events
    list.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id  = btn.dataset.id;
        const act = btn.dataset.action;
        if (act === 'edit') {
          _editQ = _QB().getQuestion(id) || {};
          _renderQuestionsTab();
        } else if (act === 'preview') {
          _previewQuestion(id);
        } else if (act === 'delete') {
          _deleteQuestion(id);
        }
      });
    });
    list.querySelectorAll('[data-page]').forEach(btn => {
      btn.addEventListener('click', () => { _page = parseInt(btn.dataset.page, 10); _renderQList(); });
    });
  }

  // ── Edit / Create Form ────────────────────────────────────────────────
  function _renderEditForm(container) {
    const q  = _editQ || {};
    const isNew = !q.id;
    const modules = ['vocabulary','grammar','particle','reading','listening'];
    const levels  = ['N5','N4','N3','N2','N1'];
    const statuses = ['draft','published','pending_review'];
    const types  = ['V01','V02','V03','V04','V05','V06',
                    'G01','G02','G03','G04','G05','G06','G07','G08','G09','G10','G11','G12',
                    'P01','P02','P03','P04','P05','P06','P07',
                    'R01','R02','R03','R04','R05','R06',
                    'L01','L02','L03','L04','L05','L06'];

    container.innerHTML = `
      <div class="admin-form">
        <div style="display:flex;align-items:center;gap:1rem;margin-bottom:1rem;flex-wrap:wrap">
          <h3 style="margin:0">${isNew ? 'Tạo câu hỏi mới' : 'Chỉnh sửa: ' + q.id}</h3>
          <button class="secondary-btn" id="adminCancelEdit">← Quay lại</button>
        </div>
        <div class="form-row">
          <div class="form-field">
            <label>ID câu hỏi</label>
            <input id="fId" value="${q.id||''}" placeholder="VD: V01-N5-01">
          </div>
          <div class="form-field">
            <label>Module</label>
            <select id="fModule">${modules.map(m=>`<option value="${m}" ${q.module===m?'selected':''}>${m}</option>`).join('')}</select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-field">
            <label>Dạng câu hỏi</label>
            <select id="fType">${types.map(t=>`<option value="${t}" ${q.questionType===t?'selected':''}>${t}</option>`).join('')}</select>
          </div>
          <div class="form-field">
            <label>Cấp độ JLPT</label>
            <select id="fLevel">${levels.map(l=>`<option value="${l}" ${q.jlptLevel===l?'selected':''}>${l}</option>`).join('')}</select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-field">
            <label>Trạng thái</label>
            <select id="fStatus">${statuses.map(s=>`<option value="${s}" ${q.status===s?'selected':''}>${s}</option>`).join('')}</select>
          </div>
          <div class="form-field">
            <label>Passage ID (nếu có)</label>
            <input id="fPassageId" value="${q.passageId||''}" placeholder="VD: GP-N5-01">
          </div>
        </div>
        <div class="form-row">
          <div class="form-field">
            <label>Audio ID (nếu có)</label>
            <input id="fAudioId" value="${q.audioId||''}" placeholder="VD: AU-L01-N5">
          </div>
          <div class="form-field">
            <label>Nguồn (source)</label>
            <input id="fSource" value="${q.source||'manual'}" placeholder="manual / ai_generated">
          </div>
        </div>
        <div class="form-row single">
          <div class="form-field">
            <label>Prompt (đề bài)</label>
            <textarea id="fPrompt" rows="3">${q.prompt||''}</textarea>
          </div>
        </div>
        <div class="form-row single">
          <div class="form-field">
            <label>Các lựa chọn (mỗi dòng một đáp án)</label>
            <textarea id="fOptions" rows="4">${(q.options||[]).join('\n')}</textarea>
          </div>
        </div>
        <div class="form-row">
          <div class="form-field">
            <label>Đáp án đúng (nhập chính xác một đáp án)</label>
            <input id="fAnswer" value="${q.answer||''}">
          </div>
          <div class="form-field">
            <label>Skill Tags (cách nhau bằng dấu phẩy)</label>
            <input id="fTags" value="${(q.skillTags||[]).join(', ')}">
          </div>
        </div>
        <div class="form-row single">
          <div class="form-field">
            <label>Giải thích</label>
            <textarea id="fExplanation" rows="3">${q.explanation||''}</textarea>
          </div>
        </div>
        ${(q.source==='ai_generated') ? `
        <div class="form-row">
          <div class="form-field">
            <label>Reviewed By</label>
            <input id="fReviewedBy" value="${q.reviewedBy||''}" placeholder="Tên người kiểm duyệt">
          </div>
          <div class="form-field">
            <label>Reviewed At</label>
            <input id="fReviewedAt" value="${q.reviewedAt||''}" placeholder="ISO date">
          </div>
        </div>` : ''}
        <div id="adminValidationResult"></div>
        <div id="adminPreviewResult" class="admin-preview" style="display:none">
          <div class="admin-preview-label">Xem trước câu hỏi</div>
          <div id="adminPreviewContent"></div>
        </div>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-top:1rem">
          <button class="secondary-btn" id="adminValidateBtn">✓ Kiểm tra</button>
          <button class="secondary-btn" id="adminPreviewBtn">👁 Xem trước</button>
          <button class="primary-btn"   id="adminSaveBtn">💾 Lưu</button>
        </div>
      </div>`;

    _el('adminCancelEdit') ?.addEventListener('click', () => { _editQ = null; _renderQuestionsTab(); });
    _el('adminValidateBtn')?.addEventListener('click', _validateForm);
    _el('adminPreviewBtn') ?.addEventListener('click', _previewForm);
    _el('adminSaveBtn')    ?.addEventListener('click', _saveForm);
  }

  function _buildQFromForm() {
    const opts = _val('fOptions').split('\n').map(s => s.trim()).filter(Boolean);
    const tags = _val('fTags').split(',').map(s => s.trim()).filter(Boolean);
    return {
      id:           _val('fId').trim(),
      module:       _val('fModule'),
      questionType: _val('fType'),
      jlptLevel:    _val('fLevel'),
      status:       _val('fStatus'),
      source:       _val('fSource').trim() || 'manual',
      passageId:    _val('fPassageId').trim() || undefined,
      audioId:      _val('fAudioId').trim() || undefined,
      prompt:       _val('fPrompt').trim(),
      options:      opts,
      answer:       _val('fAnswer').trim(),
      explanation:  _val('fExplanation').trim(),
      skillTags:    tags,
      reviewedBy:   _el('fReviewedBy') ? _val('fReviewedBy').trim() : undefined,
      reviewedAt:   _el('fReviewedAt') ? _val('fReviewedAt').trim() : undefined,
    };
  }

  function _validateForm() {
    const q   = _buildQFromForm();
    const res = _el('adminValidationResult');
    if (!res) return;
    const QV = _QV();
    if (!QV) {
      res.className = 'admin-validation ok';
      res.textContent = '⚠ QuestionValidator không tải được — kiểm tra thủ công.';
      return;
    }
    const data = { passages: _QB().getAllPassages(), audios: _QB().getAllAudios() };
    const result = QV.validateQuestion(q, data);
    if (result.valid) {
      res.className = 'admin-validation ok';
      res.textContent = '✅ Câu hỏi hợp lệ. Có thể xuất bản.';
    } else {
      res.className = 'admin-validation error';
      res.innerHTML = '❌ Lỗi:<br>' + result.errors.join('<br>') +
        (result.warnings.length ? '<br>⚠ ' + result.warnings.join('<br>⚠ ') : '');
    }
  }

  function _previewForm() {
    const q   = _buildQFromForm();
    const pre = _el('adminPreviewResult');
    const con = _el('adminPreviewContent');
    if (!pre || !con) return;
    pre.style.display = 'block';
    con.innerHTML = _QB().renderQuestion(q);
  }

  function _saveForm() {
    const q = _buildQFromForm();
    if (!q.id) { alert('Vui lòng nhập ID câu hỏi.'); return; }
    if (!q.prompt) { alert('Vui lòng nhập đề bài.'); return; }
    if (q.options.length < 2) { alert('Cần ít nhất 2 lựa chọn.'); return; }
    if (!q.answer) { alert('Vui lòng nhập đáp án đúng.'); return; }
    if (!q.options.includes(q.answer)) { alert('Đáp án đúng phải nằm trong danh sách lựa chọn.'); return; }

    // AI-generated guard
    if (q.source === 'ai_generated' && q.status === 'published') {
      if (!q.reviewedBy || !q.reviewedAt) {
        alert('Câu hỏi do AI tạo cần có người kiểm duyệt (reviewedBy + reviewedAt) trước khi xuất bản.');
        return;
      }
    }

    _QB().adminSaveQuestion(q);
    _editQ = null;
    alert(`✅ Đã lưu: ${q.id}`);
    _renderQuestionsTab();
  }

  function _previewQuestion(id) {
    const q  = _QB().getQuestion(id);
    if (!q) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `<div class="modal-box" style="max-width:600px;text-align:left">
      <div class="admin-preview-label">XEM TRƯỚC</div>
      ${_QB().renderQuestion(q, { showAnswer: true })}
      <div class="modal-actions"><button class="secondary-btn" id="closePreview">Đóng</button></div>
    </div>`;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#closePreview').addEventListener('click', () => document.body.removeChild(backdrop));
    backdrop.addEventListener('click', e => { if (e.target === backdrop) document.body.removeChild(backdrop); });
  }

  function _deleteQuestion(id) {
    if (!confirm(`Xác nhận xóa câu hỏi "${id}"?`)) return;
    _QB().adminDeleteQuestion(id);
    alert('Đã xóa: ' + id);
    _renderQList();
  }

  // ════════════════════════════════════════════════════════════════════
  // TAB: PASSAGES
  // ════════════════════════════════════════════════════════════════════
  function _renderPassagesTab() {
    const content = _el('adminTabContent');
    if (!content) return;
    const passages = _QB().getAllPassages();
    let html = `<p class="muted" style="margin-bottom:1rem">${passages.length} đoạn văn trong ngân hàng.</p>
      <div style="overflow-x:auto"><table class="admin-table">
        <thead><tr><th>ID</th><th>Module</th><th>Cấp</th><th>Tiêu đề</th><th>Câu hỏi liên kết</th></tr></thead><tbody>`;
    passages.forEach(p => {
      const linked = _QB().getQuestions({ passageId: p.id }).length;
      html += `<tr>
        <td><code style="font-size:.78rem">${p.id}</code></td>
        <td>${p.module||''}</td>
        <td><span class="q-level level-${p.jlptLevel}">${p.jlptLevel||''}</span></td>
        <td>${p.title||'(không tiêu đề)'}</td>
        <td>${linked} câu hỏi</td>
      </tr>`;
    });
    html += '</tbody></table></div>';
    content.innerHTML = html;
  }

  // ════════════════════════════════════════════════════════════════════
  // TAB: AUDIOS
  // ════════════════════════════════════════════════════════════════════
  function _renderAudiosTab() {
    const content = _el('adminTabContent');
    if (!content) return;
    const audios = _QB().getAllAudios();
    let html = `<p class="muted" style="margin-bottom:1rem">${audios.length} đoạn audio trong ngân hàng.</p>
      <div style="overflow-x:auto"><table class="admin-table">
        <thead><tr><th>ID</th><th>Cấp</th><th>Dạng</th><th>Tiêu đề</th><th>Thời lượng</th><th>Câu hỏi</th></tr></thead><tbody>`;
    audios.forEach(a => {
      const linked = _QB().getQuestions({ audioId: a.id }).length;
      html += `<tr>
        <td><code style="font-size:.78rem">${a.id}</code></td>
        <td><span class="q-level level-${a.jlptLevel}">${a.jlptLevel||''}</span></td>
        <td><span class="q-badge">${a.questionType||''}</span></td>
        <td>${a.title||''}</td>
        <td>${a.durationSec||0}s</td>
        <td>${linked}</td>
      </tr>`;
    });
    html += '</tbody></table></div>';
    content.innerHTML = html;
  }

  // ════════════════════════════════════════════════════════════════════
  // TAB: IMPORT
  // ════════════════════════════════════════════════════════════════════
  function _renderImportTab() {
    const content = _el('adminTabContent');
    if (!content) return;
    content.innerHTML = `
      <div class="admin-form">
        <h3>Import câu hỏi từ JSON</h3>
        <p class="muted">Dán một mảng JSON câu hỏi vào đây. Tất cả câu hỏi sẽ được đặt trạng thái <code>pending_review</code> cho đến khi được kiểm duyệt.</p>
        <div class="admin-import-box">
          <textarea id="importJsonBox" placeholder='[{"id":"V01-N5-99","module":"vocabulary","questionType":"V01",...}]'></textarea>
        </div>
        <div id="importResult"></div>
        <div style="display:flex;gap:.5rem;margin-top:.75rem">
          <button class="secondary-btn" id="importValidateBtn">✓ Kiểm tra JSON</button>
          <button class="primary-btn"   id="importSaveBtn">↑ Import vào ngân hàng</button>
        </div>
      </div>`;

    _el('importValidateBtn')?.addEventListener('click', _importValidate);
    _el('importSaveBtn')    ?.addEventListener('click', _importSave);
  }

  function _importValidate() {
    const raw = _val('importJsonBox');
    const res = _el('importResult');
    if (!res) return;
    try {
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) throw new Error('Cần là mảng JSON []');
      const QV = _QV();
      const data = { passages: _QB().getAllPassages(), audios: _QB().getAllAudios() };
      let errors = 0;
      let html = `<p><strong>${arr.length} câu hỏi</strong></p><ul>`;
      arr.forEach(q => {
        const r = QV ? QV.validateQuestion(q, data) : { valid: true, errors: [], warnings: [] };
        if (!r.valid) {
          errors++;
          html += `<li style="color:#b91c1c">${q.id}: ${r.errors.join('; ')}</li>`;
        }
      });
      html += '</ul>';
      if (errors === 0) {
        res.className = 'admin-validation ok';
        res.innerHTML = `✅ ${arr.length} câu hỏi hợp lệ, sẵn sàng import.`;
      } else {
        res.className = 'admin-validation error';
        res.innerHTML = `❌ ${errors}/${arr.length} câu hỏi có lỗi:${html}`;
      }
    } catch (e) {
      res.className = 'admin-validation error';
      res.textContent = 'JSON không hợp lệ: ' + e.message;
    }
  }

  function _importSave() {
    const raw = _val('importJsonBox');
    const res = _el('importResult');
    try {
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) throw new Error('Cần là mảng JSON []');
      let count = 0;
      arr.forEach(q => {
        // Force pending_review for imported questions
        q.status = 'pending_review';
        q.source = q.source || 'imported';
        _QB().adminSaveQuestion(q);
        count++;
      });
      if (res) { res.className = 'admin-validation ok'; res.textContent = `✅ Đã import ${count} câu hỏi (trạng thái: pending_review).`; }
      _el('importJsonBox').value = '';
    } catch (e) {
      if (res) { res.className = 'admin-validation error'; res.textContent = 'Lỗi: ' + e.message; }
    }
  }

  // ── Export ────────────────────────────────────────────────────────────
  function _exportJSON() {
    const data = _QB().adminExport();
    const blob = new Blob([data], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `question-bank-export-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Public API ────────────────────────────────────────────────────────
  window.AdminPanel = { mount: _mount };

  // ── Auto-mount ────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    // Trigger admin view when hash is #admin
    const checkHash = () => {
      if (window.location.hash === '#admin') {
        const v = document.getElementById('adminView');
        if (v && window.KanjiMichiApp) window.KanjiMichiApp.showView('admin');
      }
    };
    window.addEventListener('hashchange', checkHash);
    checkHash();

    // Also observe view activation
    const observer = new MutationObserver(() => {
      const v = document.getElementById('adminView');
      if (v && v.classList.contains('active') && !_view) {
        _QB().onReady(() => { _view = v; _renderShell(); });
      }
    });
    const main = document.querySelector('.main-content');
    if (main) observer.observe(main, { subtree: true, attributeFilter: ['class'] });
  });
})();

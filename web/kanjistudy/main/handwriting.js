(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  const DICT_URL = 'data/kanji_dictionary.json';
  const COURSE_URL = 'data/minna_kanji_eigoban_536_units.json';
  const canvasIds = ['searchCanvas', 'practiceCanvas', 'testCanvas', 'translateCanvas'];
  const histories = Object.fromEntries(canvasIds.map(id => [id, { redo: [] }]));
  let dictionary = {}, course, available = [], activeMode = 'learn', target = '', questionCount = 0, testStartedAt = 0;
  let animationTimer = null, animationPaths = [], animationIndex = 0;

  function getRecords() { return JSON.parse(localStorage.getItem('kanjiMichi') || '{}'); }
  function saveRecords(data) { localStorage.setItem('kanjiMichi', JSON.stringify(data)); }
  function describe(char) {
    const item = dictionary[char] || {};
    const unit = course?.units?.find(u => (u.kanji || []).includes(char))?.unit;
    return { item, unit };
  }
  function initCanvases() {
    if (!window.KanjiCanvas) return;
    for (const id of canvasIds) {
      const canvas = document.getElementById(id);
      if (!canvas) continue;
      canvas.dataset.strokeNumbers = 'false';
      window.KanjiCanvas.init(id);
      // Ép canvas giữ độ phân giải nội bộ (không bị CSS giãn) để tọa độ chuột khớp nét vẽ.
      canvas.style.width = canvas.width + 'px';
      canvas.style.height = canvas.height + 'px';
      canvas.addEventListener('pointerdown', () => { histories[id].redo = []; });
    }
  }
  function drawAction(action, id) {
    const engine = window.KanjiCanvas;
    if (!engine || !engine[`canvas_${id}`]) return;
    const patterns = engine[`recordedPattern_${id}`];
    if (action === 'clear') { engine.erase(id); histories[id].redo = []; }
    if (action === 'undo' && patterns.length) { histories[id].redo.push(patterns.pop()); engine.redraw(id); }
    if (action === 'redo' && histories[id].redo.length) { patterns.push(histories[id].redo.pop()); engine.redraw(id); }
  }
  function initButtons() {
    $$('[data-canvas-clear]').forEach(b => b.onclick = () => drawAction('clear', b.dataset.canvasClear));
    $$('[data-canvas-undo]').forEach(b => b.onclick = () => drawAction('undo', b.dataset.canvasUndo));
    $$('[data-canvas-redo]').forEach(b => b.onclick = () => drawAction('redo', b.dataset.canvasRedo));
    $$('[data-search-mode]').forEach(b => b.onclick = () => {
      $$('[data-search-mode]').forEach(x => x.classList.toggle('active', x === b));
      $('#textSearchPanel').classList.toggle('hidden', b.dataset.searchMode !== 'text');
      $('#vocabularySearchPanel')?.classList.toggle('hidden', b.dataset.searchMode !== 'vocabulary');
      $('#handwritingSearchPanel').classList.toggle('hidden', b.dataset.searchMode !== 'handwriting');
      $('#translateSearchPanel')?.classList.toggle('hidden', b.dataset.searchMode !== 'translate');
    });

    $('#openGoogleTranslateBtn')?.addEventListener('click', () => {
      const text = $('#translateInput')?.value.trim() || '';
      const url = `https://translate.google.com/?sl=ja&tl=vi&text=${encodeURIComponent(text)}`;
      window.open(url, '_blank');
    });

    $('#localTranslateBtn')?.addEventListener('click', () => {
      const text = $('#translateInput')?.value.trim() || '';
      const container = $('#translateResultContainer');
      if (!container) return;
      if (!text) {
        container.innerHTML = '<p class="muted">Vui lòng nhập câu hoặc chuỗi Kanji cần tra cứu.</p>';
        return;
      }
      const chars = Array.from(new Set(text.split(''))).filter(c => dictionary[c]);
      const html = chars.length ? `
        <h3 style="margin-bottom: 10px; font-size: 15px;">Kết quả tra cứu Kanji trong câu (${chars.length}):</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px;">
          ${chars.map(c => {
            const item = dictionary[c];
            const meaning = (item.meanings_en || [])[0] || 'Chưa rõ nghĩa';
            const on = (item.on_readings || []).join(', ');
            const kun = (item.kun_readings || []).join(', ');
            return `<div style="padding: 10px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface);">
              <div style="font-size: 24px; font-weight: bold; margin-bottom: 4px;">${c}</div>
              <div style="font-size: 13px; font-weight: 600;">Nghĩa: ${meaning}</div>
              <div style="font-size: 12px; color: var(--muted);">On: ${on || '—'}</div>
              <div style="font-size: 12px; color: var(--muted);">Kun: ${kun || '—'}</div>
              <div style="font-size: 11px; margin-top: 4px;">Số nét: ${item.stroke_count || '—'} · JLPT: N${item.jlpt || '—'}</div>
            </div>`;
          }).join('')}
        </div>
      ` : '<p class="muted">Không tìm thấy Kanji nào khớp với từ điển cục bộ trong đoạn văn bản này.</p>';
      container.innerHTML = html;
    });
    $$('[data-writing-mode]').forEach(b => b.onclick = () => setMode(b.dataset.writingMode));
    $('#writingKanjiSelect').onchange = () => { target = $('#writingKanjiSelect').value; showWritingTarget(); };
    $('#newWritingQuestion').onclick = () => { target = available[Math.floor(Math.random() * available.length)]; $('#writingKanjiSelect').value = target; showWritingTarget(); };
    $('#showWritingGuide').onchange = () => $('#practiceTarget').classList.toggle('hidden', !$('#showWritingGuide').checked);
    $('#recognizeSearch').onclick = recognizeSearch;
    $('#recognizeTranslate')?.addEventListener('click', recognizeTranslate);
    $('#checkPractice').onclick = checkPractice;
    $('#startWritingTest').onclick = startTest;
    $('#submitWritingTest').onclick = submitTest;
    $('#nextWritingQuestion').onclick = startTest;
    $('#showWritingAnswer').onclick = toggleWritingAnswer;
    $('#strokePlay').onclick = playAnimation;
    $('#strokePause').onclick = () => { clearInterval(animationTimer); animationTimer = null; };
    $('#showLearnTarget').onchange = () => $('#writingTargetDisplay').classList.toggle('hidden', !$('#showLearnTarget').checked);
    $('#strokePrev').onclick = () => renderStroke(Math.max(0, animationIndex - 1));
    $('#strokeNext').onclick = () => renderStroke(Math.min(animationPaths.length, animationIndex + 1));
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        const canvas = e.target.closest?.('canvas'); if (canvas) { e.preventDefault(); drawAction('undo', canvas.id); }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
        const canvas = e.target.closest?.('canvas'); if (canvas) { e.preventDefault(); drawAction('clear', canvas.id); }
      }
    });
  }
  function setMode(mode) {
    activeMode = mode;
    $$('[data-writing-mode]').forEach(b => b.classList.toggle('active', b.dataset.writingMode === mode));
    $('#learnWritingPanel').classList.toggle('hidden', mode !== 'learn');
    $('#practiceWritingPanel').classList.toggle('hidden', mode !== 'practice');
    $('#testWritingPanel').classList.toggle('hidden', mode !== 'test');
    $('#writingKanjiSelect').disabled = mode === 'test';
    $('#newWritingQuestion').classList.toggle('hidden', mode === 'test');
    $('#testPromptTypeWrap').classList.toggle('hidden', mode !== 'test');
    if (mode === 'learn') loadAnimation();
  }
  function showWritingTarget() {
    const { item } = describe(target);
    $('#writingTargetDisplay').textContent = target;
    $('#writingMeaning').textContent = (item.meanings_en || []).slice(0, 4).join(' · ') || 'Chưa có nghĩa trong từ điển.';
    $('#writingReadings').textContent = `On: ${(item.on_readings || []).join('、') || '—'}　 Kun: ${(item.kun_readings || []).join('、') || '—'}`;
    $('#writingMeta').textContent = `Số nét: ${item.stroke_count ?? '—'}　 JLPT: ${item.jlpt ? `N${item.jlpt}` : '—'}`;
    $('#practiceTarget').textContent = target;
    if (activeMode === 'learn') loadAnimation();
  }
  async function loadAnimation() {
    clearInterval(animationTimer); animationPaths = []; animationIndex = 0;
    const mount = $('#strokeStage'); mount.textContent = 'Đang tải thứ tự nét…';
    try {
      const response = await fetch(`data/kanjivg/${target.codePointAt(0).toString(16).padStart(5, '0')}.svg`);
      if (!response.ok) throw Error('Không có SVG');
      const source = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
      const original = source.documentElement;
      animationPaths = [...source.querySelectorAll('path[id*="-s"]')].map(p => p.getAttribute('d')).filter(Boolean);
      if (!animationPaths.length) throw Error('Thiếu đường nét');
      mount.innerHTML = `<svg viewBox="0 0 109 109" role="img" aria-label="Thứ tự nét của ${target}"><g class="kanji-guide">${animationPaths.map((d, i) => `<path d="${d}" class="guide-path" data-stroke="${i}"/>`).join('')}</g></svg>`;
      renderStroke(0);
    } catch { mount.textContent = 'Chưa có dữ liệu thứ tự nét cho ký tự này.'; }
  }
  function renderStroke(count) {
    animationIndex = count;
    $$('.guide-path').forEach((p, i) => p.classList.toggle('drawn', i < count));
    $('#strokePlay').textContent = count >= animationPaths.length ? 'Phát lại' : 'Phát animation';
  }
  function playAnimation() {
    if (!animationPaths.length) return;
    clearInterval(animationTimer); let step = animationIndex >= animationPaths.length ? 0 : animationIndex;
    renderStroke(step);
    animationTimer = setInterval(() => { step++; renderStroke(step); if (step >= animationPaths.length) clearInterval(animationTimer); }, Number($('#strokeSpeed').value));
  }
  function recognize(id) {
    if (!window.KanjiCanvas) throw Error('Engine nhận diện chưa tải được.');
    const result = window.KanjiCanvas.recognize(id);
    return typeof result === 'string' ? [...new Set(result.trim().split(/\s+/).filter(Boolean))] : [];
  }
  function renderCharacterResult(char, confidenceText = '') {
    const { item, unit } = describe(char);
    return `<button class="kanji-result handwriting-result" data-open-char="${char}"><span class="result-char" lang="ja">${char}</span><span class="result-info"><strong>${(item.meanings_en || []).slice(0, 3).join(' · ') || 'Mở thẻ Kanji'}</strong><span>On ${(item.on_readings || []).slice(0, 2).join('、') || '—'} · Kun ${(item.kun_readings || []).slice(0, 2).join('、') || '—'}</span><small>${item.jlpt ? `JLPT N${item.jlpt}` : 'JLPT chưa có'}${unit ? ` · Unit ${unit}` : ''} ${confidenceText}</small></span></button>`;
  }
  function openCourseCard(char) {
    const found = course.units.flatMap(u => (u.kanji || []).map((k, position) => ({k, position, unit:u.unit}))).find(x => x.k === char);
    if (found && window.openUnit) window.openUnit(found.unit);
    else { $('#searchInput').value = char; document.querySelector('[data-search-mode="text"]').click(); window.renderSearch?.(); }
  }
  function recognizeSearch() {
    const strokes = window.KanjiCanvas?.recordedPattern_searchCanvas || [];
    const status = $('#searchRecognitionStatus'), results = $('#searchCandidates');
    if (!strokes.length) { status.textContent = 'Ô viết đang trống. Hãy viết một Kanji trước.'; return; }
    status.textContent = 'Đang nhận diện trên thiết bị…'; $('#recognizeSearch').disabled = true;
    setTimeout(() => {
      try { const candidates = recognize('searchCanvas').slice(0, 10); results.innerHTML = candidates.map(c => renderCharacterResult(c)).join('');
        status.textContent = candidates.length ? 'Chọn kết quả phù hợp. Engine không cung cấp confidence score.' : 'Chưa nhận diện được. Hãy viết lại một ký tự lớn và rõ hơn.';
      } catch { status.textContent = 'Nhận diện thất bại; nét viết vẫn được giữ lại. Thử lại sau khi tải lại trang.'; }
      $('#recognizeSearch').disabled = false;
      $$('[data-open-char]').forEach(b => b.onclick = () => openCourseCard(b.dataset.openChar));
    }, 20);
  }
  function recognizeTranslate() {
    const input = $('#translateInput');
    const candidatesEl = $('#translateCandidates');
    const strokes = window.KanjiCanvas?.recordedPattern_translateCanvas || [];
    if (!strokes.length) { candidatesEl.innerHTML = '<p class="muted" style="font-size:12px;">Ô viết đang trống. Hãy viết một Kanji trước.</p>'; return; }
    try {
      const candidates = recognize('translateCanvas').slice(0, 8);
      candidatesEl.innerHTML = candidates.length ? candidates.map(c => renderCharacterResult(c, '')).join('') : '<p class="muted" style="font-size:12px;">Chưa nhận diện được. Hãy viết rõ hơn.</p>';
      $$('#translateCandidates [data-open-char]').forEach(b => b.onclick = () => {
        input.value = (input.value || '') + b.dataset.openChar;
        input.focus();
        input.dispatchEvent(new Event('input'));
      });
    } catch { candidatesEl.innerHTML = '<p class="muted" style="font-size:12px;">Nhận diện thất bại. Thử lại.</p>'; }
  }
  function checkPractice() {
    const strokes = window.KanjiCanvas?.recordedPattern_practiceCanvas || [];
    const feedback = $('#practiceFeedback');
    if (!strokes.length) { feedback.textContent = 'Ô viết đang trống. Hãy thử viết Kanji.'; return; }
    const candidates = recognize('practiceCanvas'), { item } = describe(target), count = strokes.length;
    const recognition = candidates.includes(target), strokeCount = item.stroke_count ? count === item.stroke_count : null;
    feedback.innerHTML = `<strong>${recognition ? 'Nhận diện đúng' : 'Chưa nhận diện đúng'}</strong> · Hệ thống nhận diện: ${candidates.slice(0,5).join('、') || 'không rõ'}<br>Số nét: ${strokeCount === null ? 'chưa có dữ liệu' : `${count} / ${item.stroke_count} ${strokeCount ? 'đúng' : 'chưa khớp'}`}<br>Thứ tự nét: chưa đánh giá.`;
    if (!recognition) addToReview(target);
  }
  function startTest() {
    const promptType = $('#testPromptType').value;
    const eligible = available.filter(c => promptType !== 'reading' || (dictionary[c]?.kun_readings?.length || dictionary[c]?.on_readings?.length));
    if (!eligible.length) { $('#testPrompt').textContent = 'Không có Kanji phù hợp với kiểu câu hỏi này.'; return; }
    target = eligible[Math.floor(Math.random() * eligible.length)]; questionCount++; testStartedAt = Date.now();
    const data = dictionary[target] || {};
    const prompt = promptType === 'reading' ? [...(data.kun_readings || []), ...(data.on_readings || [])].slice(0, 4).join('、') : (data.meanings_en || []).slice(0, 4).join(' · ');
    $('#testPrompt').textContent = `${promptType === 'reading' ? 'Cách đọc' : 'Nghĩa'}: ${prompt || 'Chưa có gợi ý cho chữ này.'}`;
    $('#testProgress').textContent = `CÂU ${questionCount} · ${data.jlpt ? `JLPT N${data.jlpt}` : 'Cấp độ không rõ'}`;
    $('#testFeedback').textContent = ''; $('#nextWritingQuestion').classList.add('hidden');
    $('#writingAnswer').hidden = true; $('#showWritingAnswer').textContent = 'Hiện đáp án';
    drawAction('clear','testCanvas'); $('#submitWritingTest').disabled = false;
    updateTestSummary();
  }
  function submitTest() {
    const strokes = window.KanjiCanvas?.recordedPattern_testCanvas || [];
    if (!strokes.length) { $('#testFeedback').textContent = 'Ô viết đang trống. Viết câu trả lời rồi nộp nhé.'; return; }
    const predictions = recognize('testCanvas'), correct = predictions[0] === target, { item } = describe(target), countMatch = item.stroke_count ? strokes.length === item.stroke_count : null;
    const record = { target, predicted: predictions[0] || '', correct, strokeCount: strokes.length, countMatch, date: Date.now(), durationSeconds: Math.round((Date.now()-testStartedAt)/1000), mode: $('#testPromptType').value };
    if (window.updateKanjiFromWriting) window.updateKanjiFromWriting(record, !correct);
    else { const data = getRecords(); data.writingResults = [...(data.writingResults || []), record].slice(-200); saveRecords(data); if (!correct) addToReview(target); }
    $('#testFeedback').innerHTML = `<strong>${correct ? 'Correct' : 'Chưa đúng'}</strong><br>Kanji mục tiêu: ${target} · Nhận diện: ${predictions[0] || 'không rõ'}<br>Số nét: ${countMatch === null ? 'chưa có dữ liệu' : countMatch ? 'khớp' : `chưa khớp (${strokes.length}/${item.stroke_count})`}<br>Stroke order: chưa đánh giá.`;
    $('#submitWritingTest').disabled = true; $('#nextWritingQuestion').classList.remove('hidden');
    updateTestSummary();
  }
  function toggleWritingAnswer() {
    const answer = $('#writingAnswer');
    const btn = $('#showWritingAnswer');
    if (answer.hidden) {
      answer.textContent = target; answer.hidden = false; btn.textContent = 'Ẩn đáp án';
    } else {
      answer.hidden = true; btn.textContent = 'Hiện đáp án';
    }
  }
  function updateTestSummary() {
    const results = getRecords().writingResults || [], correct = results.filter(r => r.correct).length;
    $('#writingTestSummary').textContent = results.length ? `Đã làm ${results.length} bài · ${correct} đúng · ${Math.round(correct/results.length*100)}% đúng` : 'Chưa có kết quả. Bài kiểm tra sẽ lưu lịch sử trên thiết bị này.';
  }
  function addToReview(char) {
    if (window.updateKanjiFromWriting) { window.updateKanjiFromWriting({target:char, correct:false, mode:'practice', date:Date.now()}, true); return; }
    const data = getRecords(); data.cards ||= {}; const old = data.cards[char] || {};
    data.cards[char] = {...old, status:'review', interval:1, dueAt:Date.now(), lastReviewed:Date.now()}; saveRecords(data);
  }
  function init() {
    Promise.all([fetch(DICT_URL).then(r => r.json()), fetch(COURSE_URL).then(r => r.json())]).then(([dict, data]) => {
      dictionary = dict; window.kanjiDictionary = dictionary; course = data; available = [...new Set(course.units.flatMap(u => u.kanji || []))].filter(c => dictionary[c]);
      $('#writingKanjiSelect').innerHTML = available.map(c => `<option value="${c}">${c} · ${(dictionary[c].meanings_en || [])[0] || ''}</option>`).join('');
      target = available[0] || '漢'; showWritingTarget(); updateTestSummary();
      initCanvases(); initButtons(); window.renderSearch?.();
    }).catch(() => { const status = $('#searchRecognitionStatus'); if (status) status.textContent = 'Không tải được từ điển; kiểm tra máy chủ cục bộ.'; });
  }
  init();
})();

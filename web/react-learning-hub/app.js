(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const STORAGE_KEY = 'reactHubProgressV1';
  const THEME_KEY = 'reactHubThemeV1';
  const state = { current: 'start', completed: new Set(), searchOpen: false };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) state.completed = new Set(saved.filter(id => LESSONS.some(lesson => lesson.id === id)));
  } catch (_) { state.completed = new Set(); }
  if (localStorage.getItem(THEME_KEY) === 'dark') document.body.classList.add('dark');

  const groupOrder = [...new Set(LESSONS.map(lesson => lesson.group))];
  const getLesson = (id) => LESSONS.find(lesson => lesson.id === id);
  const idx = (id) => LESSONS.findIndex(lesson => lesson.id === id);
  const toast = (message) => {
    const node = $('#toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => node.classList.remove('show'), 2200);
  };
  const saveProgress = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...state.completed]));
    renderProgress();
  };
  const renderProgress = () => {
    const done = state.completed.size;
    const total = LESSONS.length;
    const percent = Math.round((done / total) * 100);
    $('#sidebarProgress').style.width = `${percent}%`;
    $('#sidebarProgressText').textContent = `${done} / ${total} bài hoàn thành`;
    $('#sidebarPercent').textContent = `${percent}%`;
    $('#homeProgress').style.width = `${percent}%`;
    $('#homeProgressCount').textContent = `${done} trên ${total} bài đã hoàn thành`;
    $('#progressRingValue').textContent = `${percent}%`;
    $('#progressRing').style.background = `conic-gradient(#8172ea ${percent * 3.6}deg, var(--surface-2) 0deg)`;
  };

  function renderNav() {
    const nav = $('#lessonNav');
    nav.innerHTML = groupOrder.map(group => {
      const lessons = LESSONS.filter(lesson => lesson.group === group);
      return `<div class="nav-group"><div class="nav-group-title">${group}</div>${lessons.map(lesson => `
        <button class="nav-item ${lesson.id === state.current ? 'active' : ''}" data-lesson="${lesson.id}" type="button">
          <span class="nav-index">${lesson.number}</span><span>${lesson.title}</span>${state.completed.has(lesson.id) ? '<span class="nav-check">✓</span>' : ''}
        </button>`).join('')}</div>`;
    }).join('');
  }

  function renderRoadmap() {
    $('#roadmapGrid').innerHTML = LESSONS.map(lesson => `
      <button class="roadmap-card ${state.completed.has(lesson.id) ? 'done' : ''}" data-open-lesson="${lesson.id}" type="button">
        <div class="roadmap-top"><span class="roadmap-number">CHAPTER ${lesson.number}</span><span class="roadmap-status">${state.completed.has(lesson.id) ? '✓' : ''}</span></div>
        <h3>${lesson.title}</h3><p>${lesson.short}</p>
        <div class="roadmap-bottom"><span>${lesson.category}</span><span class="roadmap-arrow">↗</span></div>
      </button>`).join('');
  }

  function openHome() {
    $('#homeView').hidden = false;
    $('#lessonView').hidden = true;
    $('#breadcrumbCurrent').textContent = 'Tổng quan';
    state.current = 'start';
    renderNav();
    $('#sidebar').classList.remove('open');
    $('#searchResults').hidden = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderLesson(id) {
    const lesson = getLesson(id);
    if (!lesson) return;
    state.current = id;
    $('#homeView').hidden = true;
    $('#lessonView').hidden = false;
    $('#breadcrumbCurrent').textContent = lesson.title;
    $('#lessonCategory').textContent = lesson.category;
    $('#lessonDuration').textContent = lesson.duration;
    $('#lessonTitle').textContent = lesson.title;
    $('#lessonIntro').textContent = lesson.intro;
    $('#lessonNumber').textContent = `BÀI ${lesson.number} / ${String(LESSONS.length).padStart(2, '0')}`;
    $('#lessonBody').innerHTML = lesson.content();
    const currentIndex = idx(id);
    $('#prevLesson').disabled = currentIndex <= 0;
    $('#nextLesson').disabled = currentIndex >= LESSONS.length - 1;
    $('#prevLesson').textContent = currentIndex <= 0 ? '← Bài trước' : `← ${LESSONS[currentIndex - 1].title}`;
    $('#nextLesson').textContent = currentIndex >= LESSONS.length - 1 ? 'Bài tiếp theo →' : `${LESSONS[currentIndex + 1].title} →`;
    const complete = $('#completeLesson');
    const done = state.completed.has(id);
    complete.classList.toggle('completed', done);
    complete.textContent = done ? '✓ Đã hoàn thành' : '✓ Đánh dấu hoàn thành';
    renderNav();
    $('#sidebar').classList.remove('open');
    $('#searchResults').hidden = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openFromElement(element) {
    const id = element.dataset.lesson || element.dataset.openLesson;
    if (id) renderLesson(id);
  }

  function renderSearch(query) {
    const panel = $('#searchResults');
    const q = query.trim().toLocaleLowerCase('vi');
    if (!q) { panel.hidden = true; return; }
    const matches = LESSONS.filter(lesson => `${lesson.title} ${lesson.short} ${lesson.category} ${lesson.group} ${lesson.intro}`.toLocaleLowerCase('vi').includes(q));
    panel.innerHTML = matches.length ? matches.map(lesson => `<button class="search-result" data-open-lesson="${lesson.id}" type="button"><strong>${lesson.number} · ${lesson.title}</strong><span>${lesson.group} — ${lesson.short}</span></button>`).join('') : '<div class="search-empty">Không tìm thấy bài học phù hợp.</div>';
    panel.hidden = false;
  }

  // Event delegation: navigation, roadmap, search results and copy buttons.
  document.addEventListener('click', async (event) => {
    const lessonButton = event.target.closest('[data-lesson], [data-open-lesson]');
    if (lessonButton) { openFromElement(lessonButton); return; }

    const copyButton = event.target.closest('.copy-code');
    if (copyButton) {
      const code = $('code', copyButton.closest('.code-block'))?.textContent || '';
      try {
        await navigator.clipboard.writeText(code);
        copyButton.textContent = 'Đã chép ✓';
        toast('Đã sao chép đoạn mã.');
      } catch (_) {
        const range = document.createRange();
        range.selectNodeContents($('code', copyButton.closest('.code-block')));
        const selection = window.getSelection();
        selection.removeAllRanges(); selection.addRange(range);
        toast('Trình duyệt chưa cấp quyền clipboard — đã chọn đoạn mã.');
      }
      setTimeout(() => { if (copyButton.isConnected) copyButton.textContent = 'Sao chép'; }, 1800);
      return;
    }

    const option = event.target.closest('.quiz-option');
    if (option) {
      const quiz = option.closest('.quiz-card');
      if (quiz.dataset.answered === 'true') return;
      const correct = Number(quiz.dataset.quizAnswer);
      const selected = Number(option.dataset.option);
      const feedback = $('.quiz-feedback', quiz);
      $$('.quiz-option', quiz).forEach(button => {
        button.disabled = true;
        if (Number(button.dataset.option) === correct) button.classList.add('correct');
      });
      if (selected !== correct) option.classList.add('wrong');
      feedback.textContent = selected === correct ? `Chính xác! ${quiz.dataset.quizExplanation}` : `Chưa đúng. ${quiz.dataset.quizExplanation}`;
      feedback.style.color = selected === correct ? '#27966e' : '#b55a5a';
      quiz.dataset.answered = 'true';
    }
  });

  $('#brandHome').addEventListener('click', (event) => { event.preventDefault(); openHome(); });
  $('#startLearning').addEventListener('click', () => renderLesson('foundation'));
  $('#viewRoadmap').addEventListener('click', (event) => { event.preventDefault(); $('#curriculum').scrollIntoView({ behavior: 'smooth' }); });
  $('#completeLesson').addEventListener('click', () => {
    const id = state.current;
    if (state.completed.has(id)) state.completed.delete(id); else state.completed.add(id);
    saveProgress(); renderRoadmap(); renderLesson(id);
    toast(state.completed.has(id) ? 'Đã cập nhật tiến độ học.' : 'Đã bỏ đánh dấu hoàn thành.');
  });
  $('#prevLesson').addEventListener('click', () => { const i = idx(state.current); if (i > 0) renderLesson(LESSONS[i - 1].id); });
  $('#nextLesson').addEventListener('click', () => { const i = idx(state.current); if (i < LESSONS.length - 1) renderLesson(LESSONS[i + 1].id); });
  $('#resetProgress').addEventListener('click', () => {
    if (!confirm('Bạn có chắc muốn đặt lại toàn bộ tiến độ học?')) return;
    state.completed.clear(); saveProgress(); renderRoadmap(); renderNav(); toast('Đã đặt lại tiến độ.');
  });
  $('#themeToggle').addEventListener('click', () => {
    document.body.classList.toggle('dark');
    localStorage.setItem(THEME_KEY, document.body.classList.contains('dark') ? 'dark' : 'light');
  });
  $('#menuToggle').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#searchInput').addEventListener('input', (event) => renderSearch(event.target.value));
  $('#searchInput').addEventListener('focus', () => { if ($('#searchInput').value.trim()) renderSearch($('#searchInput').value); });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); $('#searchInput').focus(); $('#searchInput').select();
    }
    if (event.key === 'Escape') { $('#searchResults').hidden = true; $('#sidebar').classList.remove('open'); }
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.search-box, .search-results')) $('#searchResults').hidden = true;
  });

  renderNav();
  renderRoadmap();
  renderProgress();
})();

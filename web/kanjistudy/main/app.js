
/* KanjiMichi application controller
 * Compatible with the existing index.html and companion scripts.
 * Responsibilities: course navigation, Kanji cards, progress, search and local persistence.
 */

'use strict';

const COURSE_URL = 'data/minna_kanji_eigoban_536_units.json';
const MINNA_VOCAB_URL = 'data/minna-textbook.json';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

let course;
let minnaVocabulary = [];
let state = loadState();
let selectedUnit = 1;
let unitCards = [];
let cardIndex = 0;
let quiz = [];
let quizIndex = 0;
let quizScore = 0;
let studyTimer;
let studySaveTicks = 0;

function loadState() {
  try {
    const raw = window.localStorage?.getItem('kanjiMichi') || '{}';
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    console.warn('Không thể đọc tiến độ đã lưu:', error);
    return {};
  }
}

function save() {
  try {
    window.localStorage?.setItem('kanjiMichi', JSON.stringify(state));
  } catch (error) {
    console.warn('Không thể lưu tiến độ trên thiết bị này:', error);
  }
  updateStats();
}

window.KanjiMichiApp = {
  get course() { return course; },
  get state() { return state; },
  get selectedUnit() { return selectedUnit; },
  get cards() { return course ? allCards() : []; },
  save,
  showView,
  openUnit
};

window.updateKanjiFromWriting = (result, needsReview) => {
  if (!result) return;

  state.writingResults = Array.isArray(state.writingResults) ? state.writingResults : [];
  state.writingResults.push(result);
  state.writingResults = state.writingResults.slice(-200);

  if (needsReview && result.target) {
    const matchingCard = allCards().find((card) => card.kanji === result.target);
    const cardId = matchingCard?.id || result.target;
    const sourceUnit = matchingCard?.source_unit ?? result.sourceUnit;
    state.cards = state.cards && typeof state.cards === 'object' ? state.cards : {};
    state.cards[cardId] = {
      ...(state.cards[cardId] || {}),
      status: 'review',
      interval: 1,
      dueAt: Date.now(),
      lastReviewed: Date.now(),
      sourceUnit
    };
  }

  save();
  renderCourse();
};

function listFor(unit) {
  const list = unit?.kanji || unit?.kanji_new || [];
  return Array.isArray(list) ? list : [];
}

function cardFrom(item, position, unit) {
  if (typeof item === 'string') {
    return { id: item, kanji: item, position, source_unit: unit };
  }
  if (!item || typeof item !== 'object') return null;

  const kanji = item.kanji || item.char || item.id;
  if (!kanji) return null;

  return {
    ...item,
    id: String(item.id || kanji),
    kanji: String(kanji),
    position,
    source_unit: unit
  };
}

function asReadingList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return [];
}

function allCards() {
  if (!Array.isArray(course?.units)) return [];
  return course.units.flatMap((unit) =>
    listFor(unit)
      .map((item, index) => cardFrom(item, index, unit.unit))
      .filter(Boolean)
  );
}

function updateStats() {
  const cards = state.cards || {};
  const all = allCards();
  const learned = all.filter((card) => cards[card.id]?.status === 'known').length;
  const total = all.length;
  const learnedCount = $('#learnedCount');
  const studyTime = $('#studyTime');
  const unitCount = $('#unitCount');
  const overallCount = $('#overallCount');
  const overallBar = $('#overallBar');
  const statProgress = document.querySelectorAll('.stat-progress span');

  if (learnedCount) learnedCount.textContent = learned;
  if (studyTime) studyTime.textContent = Math.floor((state.studySeconds || 0) / 60);
  if (unitCount) {
    const opened = new Set(Object.keys(state.unitPosition || {}));
    unitCount.textContent = opened.size;
  }
  if (overallCount) overallCount.textContent = `${learned} / ${total || '—'}`;
  if (overallBar) overallBar.style.width = total ? `${Math.min(100, learned / total * 100)}%` : '0%';
  if (statProgress.length && all.length) {
    statProgress[0].style.width = `${Math.min(100, learned / total * 100)}%`;
  }
  renderUpcoming();
  renderActivity();
  renderStreak();
}

function renderUpcoming() {
  const host = $('#upcomingList');
  if (!host) return;
  const cards = state.cards || {};
  const now = Date.now();
  const due = allCards()
    .filter((card) => {
      const record = cards[card.id];
      return record && (record.status === 'review' || (record.dueAt && record.dueAt <= now));
    })
    .sort((a, b) => (cards[a.id]?.dueAt || 0) - (cards[b.id]?.dueAt || 0))
    .slice(0, 5);
  if (!due.length) {
    host.innerHTML = '<div class="upcoming-empty">Chưa có chữ đến hạn ôn tập.</div>';
    return;
  }
  host.innerHTML = due.map((card) => {
    const record = cards[card.id];
    const dueAt = record.dueAt || 0;
    const label = dueAt <= now ? 'Đến hạn' : new Date(dueAt).toLocaleDateString('vi-VN');
    return `
      <article class="upcoming-item" data-open-unit="${card.source_unit}" data-card-pos="${card.position}">
        <span class="upcoming-char" lang="ja">${furigana(card.kanji)}</span>
        <div class="upcoming-info">
          <strong>${escapeHTML(card.meaning_vi || card.kanji)}</strong>
          <small>Unit ${card.source_unit} · ${label}</small>
        </div>
        <span class="upcoming-due">${label}</span>
      </article>
    `;
  }).join('');
  host.querySelectorAll('[data-open-unit]').forEach((el) => {
    el.addEventListener('click', () => {
      openUnit(Number(el.dataset.openUnit));
      cardIndex = Number(el.dataset.cardPos);
      renderCard();
    });
  });
}

function renderActivity() {
  const host = $('#activityList');
  if (!host) return;
  const cards = state.cards || {};
  const all = allCards();
  const recent = all
    .filter((card) => cards[card.id]?.lastReviewed)
    .sort((a, b) => (cards[b.id].lastReviewed || 0) - (cards[a.id].lastReviewed || 0))
    .slice(0, 5);
  if (!recent.length) {
    host.innerHTML = '<div class="activity-empty">Chưa có hoạt động học tập.</div>';
    return;
  }
  host.innerHTML = recent.map((card) => {
    const record = cards[card.id];
    const time = new Date(record.lastReviewed).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const statusLabel = record.status === 'known' ? 'Đã nhớ' : record.status === 'review' ? 'Cần ôn' : 'Chưa học';
    return `
      <article class="activity-item">
        <span class="activity-char" lang="ja">${furigana(card.kanji)}</span>
        <div class="activity-info">
          <strong>${escapeHTML(card.meaning_vi || card.kanji)}</strong>
          <small>${statusLabel} · Unit ${card.source_unit}</small>
        </div>
        <span class="activity-time">${time}</span>
      </article>
    `;
  }).join('');
}

function renderStreak() {
  const host = $('#streakCard');
  if (!host) return;
  const cards = state.cards || {};
  const now = Date.now();
  const dayMs = 86400000;
  let streak = 0;
  let check = new Date(now);
  check.setHours(0, 0, 0, 0);
  while (true) {
    const hasActivity = allCards().some((card) => {
      const record = cards[card.id];
      if (!record || !record.lastReviewed) return false;
      const d = new Date(record.lastReviewed);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === check.getTime();
    });
    if (hasActivity) { streak += 1; check = new Date(check.getTime() - dayMs); }
    else break;
  }
  const el = host.querySelector('.streak-now');
  if (el) el.textContent = `${streak} ngày`;
  const label = host.querySelector('.streak-label');
  if (label) label.textContent = streak ? 'chuỗi học liên tiếp' : 'Bắt đầu học hôm nay';
}

function mountStudyView() {
  if ($('#studyView')) return;
  const learnView = $('#learnView');
  const studyBox = $('#studyBox');
  if (!learnView || !studyBox) return;

  const view = document.createElement('section');
  view.className = 'view';
  view.id = 'studyView';
  view.setAttribute('aria-label', 'Bài học Kanji');
  view.append(studyBox);
  learnView.after(view);
}

async function init() {
  mountStudyView();

  try {
    const response = await fetch(COURSE_URL);
    if (!response.ok) {
      throw new Error('Không tải được dữ liệu khóa học. Hãy chạy website qua máy chủ cục bộ.');
    }

    course = await response.json();
    const units = course?.units || course?.lessons || [];
    if (!Array.isArray(units) || units.length === 0) {
      throw new Error('Dữ liệu khóa học chưa có unit hợp lệ.');
    }
    course.units = units;
  } catch (error) {
    course = { metadata: {}, units: [] };
    const notice = $('#courseNotice');
    if (notice) notice.textContent = error.message;
  }

  const selector = $('#unitFilter');
  if (selector) {
    selector.innerHTML = '<option value="">Tất cả unit</option>' + course.units
      .map((unit) => `<option value="${unit.unit}">Unit ${unit.unit}</option>`)
      .join('');
  }

  renderCourse();
  renderSearch();
  updateStats();
  wire();
}

function wire() {
  $$('.nav-item[data-view]').forEach((button) => {
    button.addEventListener('click', () => showView(button.dataset.view));
  });

  $$('.text-btn[data-view-target]').forEach((button) => {
    button.addEventListener('click', () => showView(button.dataset.viewTarget));
  });

  $('#mobileMenu')?.addEventListener('click', () => {
    const opened = $('#sidebar')?.classList.toggle('open') || false;
    $('#mobileMenu')?.setAttribute('aria-expanded', String(opened));
  });
  $('#sidebarClose')?.addEventListener('click', () => {
    $('#sidebar')?.classList.remove('open');
    $('#mobileMenu')?.setAttribute('aria-expanded', 'false');
  });

  document.addEventListener('click', (event) => {
    const sidebar = $('#sidebar');
    if (!sidebar?.classList.contains('open')) return;
    if (event.target.closest('#sidebar') || event.target.closest('#mobileMenu')) return;
    sidebar.classList.remove('open');
    $('#mobileMenu')?.setAttribute('aria-expanded', 'false');
  });

  $('#continueBtn')?.addEventListener('click', () => openUnit(selectedUnit));
  $('#startReview')?.addEventListener('click', () => openUnit(21));
  $('#startReviewCard')?.addEventListener('click', () => openUnit(21));

  $$('[data-quick]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.quick;
      const map = { learn: 'learn', search: 'search', writing: 'writing', quiz: 'quiz' };
      if (map[target]) showView(map[target]);
    });
  });

  $$('.lesson-link[data-lesson]').forEach((button) => {
    button.addEventListener('click', () => openUnit(Number(button.dataset.lesson)));
  });

  $('#searchInput')?.addEventListener('input', renderSearch);
  $('#unitFilter')?.addEventListener('change', renderSearch);
  $('#statusFilter')?.addEventListener('change', renderSearch);

  $('#nextCard')?.addEventListener('click', nextCard);
  $('#prevCard')?.addEventListener('click', () => {
    if (cardIndex > 0) {
      cardIndex -= 1;
      renderCard();
    }
  });
  $('#closeStudy')?.addEventListener('click', closeStudy);
  $('#markKnown')?.addEventListener('click', () => setCardStatus('known'));
  $('#markReview')?.addEventListener('click', () => setCardStatus('review'));
  $('#flipCard')?.addEventListener('click', flipCard);

  $('#studyCard')?.addEventListener('click', (event) => {
    if (event.target.closest('.study-card')) flipCard();
  });

  $('#themeToggle')?.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    state.dark = document.body.classList.contains('dark');
    save();
  });

  $('#helpButton')?.addEventListener('click', () => {
    alert('Chọn một Unit để học. Chạm vào thẻ hoặc nút “Hiện thông tin” để lật thẻ, tự đánh giá rồi chuyển tiếp. Tiến độ được lưu trên thiết bị này.');
  });

  if (state.dark) document.body.classList.add('dark');

  window.addEventListener('furigana:ready', () => {
    renderSearch();
    updateStats();
    if ($('#studyBox') && !$('#studyBox').classList.contains('hidden')) renderCard();
  });

  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      showView('search');
      $('#searchInput')?.focus();
    }

    if (event.key === 'Escape') {
      $('#sidebar')?.classList.remove('open');
      $('#mobileMenu')?.setAttribute('aria-expanded', 'false');
    }

    if ($('#studyBox') && !$('#studyBox').classList.contains('hidden')) {
      if (event.key === 'ArrowRight') nextCard();
      if (event.key === 'ArrowLeft' && cardIndex > 0) {
        cardIndex -= 1;
        renderCard();
      }
      if (event.key === ' ' && document.activeElement === $('#studyCardInner')) {
        event.preventDefault();
        flipCard();
      }
    }
  });
}

function startStudyTimer() {
  if (studyTimer) return;
  studyTimer = setInterval(() => {
    state.studySeconds = (state.studySeconds || 0) + 1;
    if (state.studySeconds % 60 === 0) updateStats();
    studySaveTicks += 1;
    if (studySaveTicks >= 10) {
      studySaveTicks = 0;
      save();
    }
  }, 1000);
}

function stopStudyTimer() {
  if (!studyTimer) return;
  clearInterval(studyTimer);
  studyTimer = null;
  studySaveTicks = 0;
  save();
}

function showView(view) {
  const section = $(`#${view}View`);
  if (!section) return;

  if (view !== 'study') stopStudyTimer();

  $$('.view').forEach((element) => element.classList.remove('active'));
  section.classList.add('active');

  const navView = view === 'study' ? 'learn' : view;
  $$('.nav-item[data-view]').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === navView);
  });

  const labels = {
    dashboard: 'Tổng quan',
    learn: 'Học Kanji',
    minna: 'Minna no Nihongo',
    study: 'Bài học',
    search: 'Tra cứu',
    writing: 'Luyện viết',
    quiz: 'Kiểm tra'
  };
  if ($('#pageLabel')) $('#pageLabel').textContent = labels[view] || view;

  $('#sidebar')?.classList.remove('open');
  $('#mobileMenu')?.setAttribute('aria-expanded', 'false');
  try {
    window.sessionStorage?.setItem('kanjiMichi.activeView', view);
    window.localStorage?.setItem('kanjiMichi.activeView', view);
    if (view !== 'quiz') window.sessionStorage?.removeItem('minnaLearning.activePanel');
  } catch {
    // Storage may be unavailable in private browsing contexts.
  }

  if (view === 'learn') renderCourse();
  if (view === 'study' && unitCards.length) startStudyTimer();
  if (view === 'search') renderSearch();
  if (view === 'minna') window.MinnaLearning?.render();
}

function renderCourse() {
  if (!course?.units) return;

  const volumeOne = course.units.filter((unit) => unit.volume === 'I' || unit.volume === 1);
  const volumeTwo = course.units.filter((unit) => unit.volume === 'II' || unit.volume === 2);

  if ($('#bookOneUnits')) $('#bookOneUnits').innerHTML = volumeOne.map(unitHTML).join('');
  if ($('#bookTwoUnits')) $('#bookTwoUnits').innerHTML = volumeTwo.map(unitHTML).join('');

  $$('[data-open-unit]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      openUnit(Number(button.dataset.openUnit));
    });
  });

  $$('[data-unit-card]').forEach((card) => {
    card.addEventListener('click', (event) => {
      if (!event.target.closest('button')) openUnit(Number(card.dataset.unitCard));
    });
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openUnit(Number(card.dataset.unitCard));
      }
    });
  });

  $$('[data-course-book]').forEach((button) => {
    button.onclick = () => {
      showView('learn');
      $('#sidebar')?.classList.remove('open');
      const target = button.dataset.courseBook === 'I' ? $('#bookOneUnits') : $('#bookTwoUnits');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  });

  if ($('#reviewCount')) {
    $('#reviewCount').textContent = `${course.units.filter((unit) => unit.type === 'review').length} bài ôn tập`;
  }
  updateStats();
}

function unitHTML(unit) {
  const isReview = unit.type === 'review';
  const items = listFor(unit);
  const known = items.filter((item) => {
    const id = typeof item === 'string' ? item : (item.id || item.kanji);
    return state.cards?.[id]?.status === 'known';
  }).length;
  const total = items.length;
  const status = isReview ? 'ÔN TẬP' : `${known}/${total} ĐÃ NHỚ`;
  const description = isReview
    ? 'Luyện lại chữ đã học ở Unit 1–20'
    : `${total} Kanji theo thứ tự sách`;

  return `
    <article class="lesson-card unit-card" data-unit-card="${unit.unit}" tabindex="0" role="button" aria-label="Mở bài học Unit ${unit.unit}">
      <div class="lesson-number">${String(unit.unit).padStart(2, '0')}</div>
      <div class="unit-card-body" style="flex:1">
        <span class="tag">${status}</span>
        <h3>Unit ${unit.unit}${isReview ? ' · Ôn tập' : ''}</h3>
        <p>Quyển ${unit.volume} · ${description}</p>
        <div class="card-footer">
          <span>${isReview ? 'Ôn tập' : `${known}/${total} chữ nhớ`}</span>
          <div class="progress-line"><span style="width:${total ? known / total * 100 : 0}%"></span></div>
          <button class="small-arrow" type="button" data-open-unit="${unit.unit}" aria-label="Học Unit ${unit.unit}">→</button>
        </div>
      </div>
    </article>
  `;
}

function openUnit(id) {
  const unit = course?.units?.find((item) => item.unit === id);
  if (!unit) return;

  selectedUnit = id;
  unitCards = unit.type === 'review'
    ? getReviewCards(unit)
    : listFor(unit).map((item, index) => cardFrom(item, index, unit.unit));

  cardIndex = Math.min(
    state.unitPosition?.[id] || 0,
    Math.max(0, unitCards.length - 1)
  );

  const empty = unitCards.length === 0;
  $('#studyBox')?.classList.remove('hidden');
  if ($('#studyLessonLabel')) {
    $('#studyLessonLabel').textContent = `QUYỂN ${unit.volume} · UNIT ${String(id).padStart(2, '0')}`;
  }
  if ($('#studyLessonTitle')) {
    $('#studyLessonTitle').textContent = unit.type === 'review'
      ? 'Ôn tập Kanji'
      : `Unit ${id} · ${listFor(unit).length} Kanji`;
  }
  $('#studyActions')?.classList.toggle('hidden', empty);
  $('#studyControls')?.classList.toggle('hidden', empty);

  if (empty) {
    stopStudyTimer();
    $('#studyCard').innerHTML = `
      <div class="data-empty">
        <span class="study-char" aria-hidden="true">復習</span>
        <div>
          <h3>${unit.type === 'review' ? 'Chưa có chữ đến hạn ôn' : 'Unit này chưa có Kanji'}</h3>
          <p>${unit.type === 'review'
            ? 'Hãy đánh dấu chữ “Cần ôn” ở các unit trước.'
            : 'Dữ liệu chữ của unit chưa có sẵn.'}</p>
          <button class="secondary-btn" type="button" data-empty-action>Quay lại lộ trình</button>
        </div>
      </div>
    `;
    $('#studyCard [data-empty-action]')?.addEventListener('click', closeStudy);
  } else {
    renderCard();
  }

  showView('study');
  $('#studyBox')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function getReviewCards(unit) {
  const pool = new Set(
    unit.review_pool_units?.length
      ? unit.review_pool_units
      : course.units.filter((item) => item.unit >= 1 && item.unit <= 20).map((item) => item.unit)
  );
  const now = Date.now();

  return allCards()
    .filter((card) => {
      const record = state.cards?.[card.id];
      return pool.has(card.source_unit) && record && (
        record.status === 'review' || (record.dueAt && record.dueAt <= now)
      );
    })
    .sort((a, b) => (state.cards[a.id].dueAt || 0) - (state.cards[b.id].dueAt || 0));
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function furigana(text) {
  if (!window.JapaneseFurigana?.isReady()) return escapeHTML(text);
  return window.JapaneseFurigana.render(text, { enabled: true });
}

function renderCard() {
  const card = unitCards[cardIndex];
  if (!card || !$('#studyCard')) return;

  const meta = window.kanjiDictionary?.[card.kanji] || {};
  const onReadings = asReadingList(card.on_readings ?? meta.on_readings);
  const kunReadings = asReadingList(card.kun_readings ?? meta.kun_readings);
  const meaning = card.meaning_vi || meta.meanings_en?.slice(0, 5).join(' · ') || 'Chưa có nghĩa trong dữ liệu hiện tại.';
  const status = state.cards?.[card.id]?.status;

  $('#studyCard').innerHTML = `
    <article class="study-card" tabindex="0" id="studyCardInner" aria-label="Kanji ${escapeHTML(card.kanji)}. Chạm để lật thẻ.">
      <div class="study-front">
        <span class="study-hint">HÃY THỬ NHỚ KANJI NÀY</span>
        <div class="study-char" lang="ja">${furigana(card.kanji)}</div>
        <span class="study-source">Unit ${escapeHTML(card.source_unit)} <i>·</i> vị trí ${card.position + 1}</span>
        <span class="tap-hint">Chạm vào thẻ để xem thông tin</span>
      </div>
      <div class="study-back">
        <div class="study-back-head">
          <span class="tag">THÔNG TIN KANJI</span>
          <span class="study-status-chip ${status === 'known' ? 'known' : status === 'review' ? 'review' : ''}">
            ${status === 'known' ? '✓ Đã nhớ' : status === 'review' ? '↻ Cần ôn' : 'Chưa đánh dấu'}
          </span>
        </div>
        <section class="study-meaning-block">
          <span class="study-info-label">Ý nghĩa${card.meaning_vi ? ' tiếng Việt' : ' (English)'}</span>
          <h3 class="study-details">${escapeHTML(meaning)}</h3>
        </section>
        <div class="study-reading-grid">
          ${onReadings.length ? `
            <section class="study-reading-block">
              <span class="study-info-label">Âm On · 音読み</span>
              <p lang="ja">${onReadings.map(escapeHTML).join('、')}</p>
            </section>` : ''}
          ${kunReadings.length ? `
            <section class="study-reading-block">
              <span class="study-info-label">Âm Kun · 訓読み</span>
              <p lang="ja">${kunReadings.map(escapeHTML).join('、')}</p>
            </section>` : ''}
        </div>
        <section class="study-meta-block">
          <span class="study-info-label">Thông tin học tập</span>
          <div>
            <span>${meta.stroke_count ?? '—'} nét</span>
            <span>${meta.jlpt ? `JLPT N${meta.jlpt}` : 'JLPT —'}</span>
            <span>${meta.grade ? `Lớp ${meta.grade}` : 'Chưa có cấp lớp'}</span>
          </div>
        </section>
      </div>
    </article>
  `;

  $('#studyCard').classList.remove('revealed');
  $('#flipCard')?.setAttribute('aria-pressed', 'false');
  if ($('#flipCard')) $('#flipCard').textContent = 'Hiện thông tin';
  if ($('#cardPosition')) $('#cardPosition').textContent = `${cardIndex + 1} / ${unitCards.length}`;
  if ($('#studyProgressBar')) $('#studyProgressBar').style.width = `${(cardIndex + 1) / unitCards.length * 100}%`;

  state.unitPosition = state.unitPosition || {};
  state.unitPosition[selectedUnit] = cardIndex;
  save();
}

function flipCard() {
  if (!unitCards.length) return;
  const card = $('#studyCardInner');
  if (!card) return;

  const flipped = card.classList.toggle('revealed');
  $('#flipCard')?.setAttribute('aria-pressed', String(flipped));
  if ($('#flipCard')) $('#flipCard').textContent = flipped ? 'Ẩn thông tin' : 'Hiện thông tin';
}

function setCardStatus(status) {
  const card = unitCards[cardIndex];
  if (!card) return;

  state.cards = state.cards || {};
  const old = state.cards[card.id] || { interval: 0 };
  const interval = status === 'known' ? Math.max(1, (old.interval || 0) * 2) : 1;

  state.cards[card.id] = {
    ...old,
    status,
    interval,
    dueAt: status === 'review' ? Date.now() : Date.now() + interval * 86400000,
    lastReviewed: Date.now(),
    sourceUnit: card.source_unit
  };

  save();
  renderCard();
  renderCourse();
  toast(status === 'known' ? 'Đã lưu: bạn nhớ chữ này' : 'Đã thêm chữ vào danh sách cần ôn');
}

function nextCard() {
  if (!unitCards.length) return;

  if (cardIndex < unitCards.length - 1) {
    cardIndex += 1;
    renderCard();
    return;
  }

  const finishedUnit = selectedUnit;
  closeStudy();
  state.unitPosition = state.unitPosition || {};
  state.unitPosition[finishedUnit] = 0;
  save();
  toast('Đã hoàn thành unit');
}

function closeStudy() {
  $('#studyBox')?.classList.add('hidden');
  stopStudyTimer();
  showView('learn');
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('vi')
    .trim();
}

function renderSearch() {
  if (!course) return;

  const query = normalizeText($('#searchInput')?.value);
  const unit = $('#unitFilter')?.value || '';
  const status = $('#statusFilter')?.value || '';
  const jlpt = $('#jlptFilter')?.value || '';
  const strokeRange = $('#strokeFilter')?.value || '';
  const sort = $('#searchSort')?.value || 'unit';
  const favoritesOnly = $('#favoritesOnly')?.checked || false;

  state.searchFavorites ||= [];

  const filtered = allCards().filter((card) => {
    const meta = window.kanjiDictionary?.[card.kanji] || {};
    const record = state.cards?.[card.id];
    const favorite = state.searchFavorites.includes(card.id);
    const text = normalizeText([
      card.kanji,
      card.meaning_vi,
      ...asReadingList(card.on_readings ?? meta.on_readings),
      ...asReadingList(card.kun_readings ?? meta.kun_readings),
      ...(meta.meanings_en || [])
    ].join(' '));
    const strokes = Number(meta.stroke_count) || 0;
    const level = Number(meta.jlpt) || 0;
    const strokeMatch = !strokeRange || (strokeRange === '16+'
      ? strokes >= 16
      : strokes >= Number(strokeRange.split('-')[0]) && strokes <= Number(strokeRange.split('-')[1]));

    return (!query || text.includes(query))
      && (!unit || String(card.source_unit) === unit)
      && (!status || (status === 'unmarked' ? !record : record?.status === status))
      && (!jlpt || level === Number(jlpt))
      && strokeMatch
      && (!favoritesOnly || favorite);
  });

  filtered.sort((a, b) => {
    const metaA = window.kanjiDictionary?.[a.kanji] || {};
    const metaB = window.kanjiDictionary?.[b.kanji] || {};
    if (sort === 'strokes') return (Number(metaA.stroke_count) || 99) - (Number(metaB.stroke_count) || 99) || a.source_unit - b.source_unit;
    if (sort === 'jlpt') return (Number(metaA.jlpt) || 99) - (Number(metaB.jlpt) || 99) || a.source_unit - b.source_unit;
    if (sort === 'kana') return String(a.kanji).localeCompare(String(b.kanji), 'ja');
    return a.source_unit - b.source_unit || a.position - b.position;
  });

  if ($('#searchResultCount')) $('#searchResultCount').textContent = `${filtered.length} kết quả`;

  const results = $('#searchResults');
  if (!results) return;

  results.innerHTML = filtered.length ? filtered.map((card) => {
    const meta = window.kanjiDictionary?.[card.kanji] || {};
    const favorite = state.searchFavorites.includes(card.id);
    const readings = [
      ...asReadingList(meta.on_readings).slice(0, 2),
      ...asReadingList(meta.kun_readings).slice(0, 2)
    ].join(' · ') || 'Chưa có dữ liệu cách đọc';
    const meanings = card.meaning_vi || meta.meanings_en?.slice(0, 3).join(' · ') || 'Mở thẻ học Kanji này';
    const cardStatus = state.cards?.[card.id]?.status;

    return `
      <article class="kanji-result-card">
        <button class="kanji-result" type="button" data-result="${card.source_unit}:${card.position}" aria-label="Mở Kanji ${escapeHTML(card.kanji)}">
          <span class="result-char" lang="ja">${furigana(card.kanji)}</span>
          <span class="result-info">
            <strong>${escapeHTML(meanings)}</strong>
            <span lang="ja">${escapeHTML(readings)}</span>
            <small>Unit ${card.source_unit} · ${meta.stroke_count ?? '—'} nét · ${meta.jlpt ? `JLPT N${meta.jlpt}` : 'JLPT —'} · ${cardStatus === 'known' ? 'Đã nhớ' : cardStatus === 'review' ? 'Cần ôn' : 'Chưa học'}</small>
          </span>
        </button>
        <button class="search-favorite ${favorite ? 'saved' : ''}" type="button" data-favorite="${escapeHTML(card.id)}" aria-pressed="${favorite}" aria-label="${favorite ? 'Bỏ yêu thích' : 'Thêm yêu thích'}">${favorite ? '★' : '☆'}</button>
      </article>
    `;
  }).join('') : '<p class="muted search-empty">Không tìm thấy Kanji phù hợp với bộ lọc hiện tại.</p>';

  $$(`#searchResults [data-result]`).forEach((button) => {
    button.addEventListener('click', () => {
      const [unitId, position] = button.dataset.result.split(':').map(Number);
      openUnit(unitId);
      cardIndex = position;
      renderCard();
    });
  });

  $$('#searchResults [data-favorite]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const id = button.dataset.favorite;
      state.searchFavorites = state.searchFavorites.includes(id)
        ? state.searchFavorites.filter((item) => item !== id)
        : [...state.searchFavorites, id];
      save();
      renderSearch();
    });
  });
}

function toast(message) {
  const element = $('#toast');
  if (!element) return;
  element.textContent = message;
  element.classList.add('show');
  window.setTimeout(() => element.classList.remove('show'), 2400);
}

function wireExtendedSearch() {
  ['jlptFilter', 'strokeFilter', 'searchSort', 'favoritesOnly'].forEach((id) => {
    const control = $(`#${id}`);
    control?.addEventListener('change', renderSearch);
  });

  $('#clearSearch')?.addEventListener('click', () => {
    if ($('#searchInput')) $('#searchInput').value = '';
    $('#searchInput')?.focus();
    renderSearch();
  });

  $('#clearSearchFilters')?.addEventListener('click', () => {
    ['searchInput', 'unitFilter', 'statusFilter', 'jlptFilter', 'strokeFilter'].forEach((id) => {
      const control = $(`#${id}`);
      if (control) control.value = '';
    });
    if ($('#searchSort')) $('#searchSort').value = 'unit';
    if ($('#favoritesOnly')) $('#favoritesOnly').checked = false;
    renderSearch();
  });
}

async function wireVocabularyLookup() {
  const host = $('#vocabularySearchResults');
  if (!host) return;

  const escape = escapeHTML;
  const kanaMap = new Map();
  [
    ['あいうえお', 'a i u e o'], ['かきくけこ', 'ka ki ku ke ko'],
    ['がぎぐげご', 'ga gi gu ge go'], ['さしすせそ', 'sa shi su se so'],
    ['ざじずぜぞ', 'za ji zu ze zo'], ['たちつてと', 'ta chi tsu te to'],
    ['だぢづでど', 'da ji zu de do'], ['なにぬねの', 'na ni nu ne no'],
    ['はひふへほ', 'ha hi fu he ho'], ['ばびぶべぼ', 'ba bi bu be bo'],
    ['ぱぴぷぺぽ', 'pa pi pu pe po'], ['まみむめも', 'ma mi mu me mo'],
    ['や　ゆ　よ', 'ya _ yu _ yo'], ['らりるれろ', 'ra ri ru re ro'],
    ['わ　　を', 'wa _ _ o'], ['ん', 'n']
  ].forEach(([characters, values]) => {
    [...characters].forEach((character, index) => {
      const value = values.split(/\s+/)[index];
      if (value && value !== '_') kanaMap.set(character, value);
    });
  });

  const digraphs = new Map();
  [['き', 'k'], ['ぎ', 'g'], ['し', 'sh'], ['じ', 'j'], ['ち', 'ch'], ['ぢ', 'j'], ['に', 'n'], ['ひ', 'h'], ['び', 'b'], ['ぴ', 'p'], ['み', 'm'], ['り', 'r']]
    .forEach(([character, onset]) => {
      [['ゃ', 'ya'], ['ゅ', 'yu'], ['ょ', 'yo']].forEach(([small, vowel]) => {
        digraphs.set(character + small, onset + vowel);
      });
    });
  [
    ['ふぁ', 'fa'], ['ふぃ', 'fi'], ['ふぇ', 'fe'], ['ふぉ', 'fo'],
    ['てぃ', 'ti'], ['でぃ', 'di'], ['うぃ', 'wi'], ['うぇ', 'we'],
    ['うぉ', 'wo'], ['ゔぁ', 'va'], ['ゔぃ', 'vi'], ['ゔぇ', 've'],
    ['ゔぉ', 'vo'], ['しぇ', 'she'], ['ちぇ', 'che'], ['じぇ', 'je']
  ].forEach(([kana, romaji]) => digraphs.set(kana, romaji));

  const toRomaji = (value) => {
    const characters = [...String(value || '')].map((character) => {
      const codePoint = character.codePointAt(0);
      return codePoint >= 0x30a1 && codePoint <= 0x30f6
        ? String.fromCodePoint(codePoint - 0x60)
        : character;
    });

    let result = '';
    let geminate = false;

    for (let index = 0; index < characters.length; index += 1) {
      const character = characters[index];
      if (character === 'っ') {
        geminate = true;
        continue;
      }
      if (character === 'ー') {
        const vowel = result.match(/[aeiou](?!.*[aeiou])/);
        if (vowel) result += vowel[0];
        continue;
      }

      const pair = character + (characters[index + 1] || '');
      let syllable = digraphs.get(pair);
      if (syllable) index += 1;
      else syllable = kanaMap.get(character) || character;

      if (geminate) {
        const consonant = syllable.match(/^[bcdfghjklmnpqrstvwxyz]/i);
        if (consonant) result += consonant[0];
        geminate = false;
      }
      result += syllable;
    }

    return result.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('en')
      .replace(/[^a-z]/g, '');
  };

  let lessons = [];
  let limit = 60;
  const bookSelect = $('#vocabularyBookFilter');
  const lessonSelect = $('#vocabularyLessonFilter');
  const queryInput = $('#vocabularySearchInput');
  const readingOnly = $('#vocabularyReadingOnly');

  const render = () => {
    const query = normalizeText(queryInput?.value);
    const book = bookSelect?.value || '';
    const lesson = lessonSelect?.value || '';
    const onlyWithReading = readingOnly?.checked || false;

    const rows = lessons.flatMap((item) => (item.vocabulary || []).map((word) => ({
      ...word,
      lesson: item.lesson,
      book: item.book
    }))).filter((word) => {
      const text = normalizeText([
        word.japanese,
        word.reading,
        word.meaning_vi,
        word.part_of_speech
      ].filter(Boolean).join(' '));
      const romanized = toRomaji(word.reading || word.japanese);
      const volume = word.lesson <= 25 ? 'I' : 'II';
      const latinQuery = query.replace(/[^a-z]/g, '');

      return (!query || text.includes(query) || (latinQuery.length >= 3 && romanized.includes(latinQuery)))
        && (!book || book === volume)
        && (!lesson || word.lesson === Number(lesson))
        && (!onlyWithReading || Boolean(word.reading));
    });

    const visible = rows.slice(0, limit);
    const resultCount = $('#vocabularyResultCount');
    if (resultCount) {
      resultCount.textContent = `${rows.length} từ phù hợp${rows.length > visible.length ? ` · đang hiện ${visible.length}` : ''}`;
    }

    host.innerHTML = visible.length ? visible.map((word) => {
      const audioText = word.reading || String(word.japanese || '').split(/[（(]/)[0].trim();
      const volume = word.lesson <= 25 ? 'I' : 'II';
      return `
        <article class="vocabulary-result-card">
          <div class="vocabulary-result-meta">
            <span>Bài ${word.lesson} · Quyển ${volume}</span>
            <span>${escape(word.part_of_speech || '')}</span>
          </div>
          <div class="vocabulary-result-word" lang="ja">${window.JapaneseFurigana?.render(word.japanese, { enabled: true }) || escape(word.japanese)}</div>
          ${word.reading ? `<div class="vocabulary-result-reading" lang="ja">${escape(word.reading)}</div>` : ''}
          <p>${escape(word.meaning_vi)}</p>
          <div class="vocabulary-result-actions">
            <button class="secondary-btn" type="button" data-vocabulary-audio="${escape(audioText)}">🔊 Nghe</button>
            <button class="text-btn" type="button" data-vocabulary-lesson="${word.lesson}">Mở bài ${word.lesson} →</button>
          </div>
        </article>
      `;
    }).join('') : '<p class="muted search-empty">Không tìm thấy từ vựng phù hợp.</p>';

    if (rows.length > visible.length) {
      host.insertAdjacentHTML('beforeend', '<button class="secondary-btn vocabulary-show-more" id="vocabularyShowMore" type="button">Hiện thêm 60 từ</button>');
    }

    $('#vocabularyShowMore')?.addEventListener('click', () => {
      limit += 60;
      render();
    });

    host.querySelectorAll('[data-vocabulary-audio]').forEach((button) => {
      button.addEventListener('click', () => window.MinnaAudio?.speak(button.dataset.vocabularyAudio));
    });
    host.querySelectorAll('[data-vocabulary-lesson]').forEach((button) => {
      button.addEventListener('click', () => {
        window.KanjiMichiApp?.showView('minna');
        window.MinnaLearning?.selectLesson(Number(button.dataset.vocabularyLesson));
      });
    });
  };

  try {
    const response = await fetch(MINNA_VOCAB_URL);
    if (!response.ok) throw new Error('Không tải được dữ liệu từ vựng.');
    const source = await response.json();
    lessons = Array.isArray(source?.lessons) ? source.lessons : [];

    if (lessonSelect) {
      lessonSelect.innerHTML = '<option value="">Tất cả bài</option>' + lessons
        .map((item) => `<option value="${item.lesson}">Bài ${item.lesson}</option>`)
        .join('');
    }
    render();
  } catch (error) {
    const resultCount = $('#vocabularyResultCount');
    if (resultCount) resultCount.textContent = error.message;
  }

  queryInput?.addEventListener('input', () => {
    limit = 60;
    render();
  });
  window.addEventListener('furigana:ready', render);
  [bookSelect, lessonSelect, readingOnly].filter(Boolean).forEach((control) => {
    control.addEventListener('change', () => {
      limit = 60;
      render();
    });
  });

  $('#clearVocabularySearch')?.addEventListener('click', () => {
    if (queryInput) queryInput.value = '';
    queryInput?.focus();
    limit = 60;
    render();
  });

  $('#clearVocabularyFilters')?.addEventListener('click', () => {
    if (bookSelect) bookSelect.value = '';
    if (lessonSelect) lessonSelect.value = '';
    if (readingOnly) readingOnly.checked = false;
    if (queryInput) queryInput.value = '';
    limit = 60;
    render();
  });
}

// Initialize once the document is ready. The companion scripts are loaded after this file;
// their own initialization remains independent and keeps the existing integration contract.
let appInitializationStarted = false;
function startKanjiMichiApp() {
  if (appInitializationStarted) return;
  appInitializationStarted = true;
  wireExtendedSearch();
  wireVocabularyLookup();
  init();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startKanjiMichiApp, { once: true });
} else {
  startKanjiMichiApp();
}

window.addEventListener('pagehide', stopStudyTimer);

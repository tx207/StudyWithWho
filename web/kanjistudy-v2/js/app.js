(() => {
  "use strict";

  const STORAGE_KEY = "kanjimichi_v2_state";
  const V1_DATA = "../kanjistudy/main/data";

  const state = {
    theme: "light",
    showFurigana: false,
    kanjiKnown: {},
    mistakes: {},      // { [id]: questionObj }
    history: [],       // array of exam summaries
    typeStats: {},     // { [typeLabel]: { correct, total } }
    lastUnit: 1,
  };

  const selectedLessons = new Set(Array.from({ length: 50 }, (_, i) => i + 1));
  const kanjiFuriMap = new Map();
  const KANJI_RE = /[一-龯々]/;

  const data = {
    v2Questions: [],
    qbQuestions: [],
    qbPassages: {},
    qbAudios: {},
    minnaQuestions: [],
    kanjiDict: {},
    kanjiUnits: [],
    loaded: false,
  };

  const exam = {
    questions: [],
    answers: {},
    flagged: new Set(),
    index: 0,
    mode: "exam",
    timerSec: 0,
    timerId: null,
    startedAt: 0,
    finished: false,
    resFilter: "all",
  };

  const kanjiUI = {
    unit: 1,
    chars: [],
    idx: 0,
    flipped: false,
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function buildFuriganaMap() {
    kanjiFuriMap.clear();
    // Single-kanji fallback readings from kanji_dictionary.json
    for (const [ch, meta] of Object.entries(data.kanjiDict || {})) {
      if (!KANJI_RE.test(ch)) continue;
      const kun = (meta.kun_readings || [])
        .map((r) => r.split(".")[0].replace(/-/g, ""))
        .find((r) => /^[\u3040-\u309fー]+$/.test(r));
      const on = (meta.on_readings || [])
        .map((r) => r.replace(/[\u30a1-\u30f6]/g, (m) => String.fromCharCode(m.charCodeAt(0) - 0x60)))
        .find((r) => /^[\u3040-\u309fー]+$/.test(r));
      const reading = kun || on;
      if (reading) kanjiFuriMap.set(ch, reading);
    }
  }

  function addRuby(rawText) {
    if (!state.showFurigana || !kanjiFuriMap.size) return escapeHtml(rawText);
    let out = "";
    for (const ch of String(rawText ?? "")) {
      const r = kanjiFuriMap.get(ch);
      if (r) out += `<ruby>${escapeHtml(ch)}<rt>${escapeHtml(r)}</rt></ruby>`;
      else out += escapeHtml(ch);
    }
    return out;
  }

  function highlightPrompt(text, skipInsideBrackets = false) {
    const src = String(text ?? "");
    const parts = src.split(/(【[^】]+】)/g);
    return parts.map((part) => {
      if (part.startsWith("【") && part.endsWith("】")) {
        const inner = part.slice(1, -1);
        const body = skipInsideBrackets ? escapeHtml(inner) : addRuby(inner);
        return `<span class="target-hi">${body}</span>`;
      }
      return addRuby(part);
    }).join("");
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      Object.assign(state, parsed);
    } catch {}
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
  }

  // Navigation
  const VIEW_TITLES = {
    dashboard: "Tổng quan",
    exam: "Phòng thi JLPT",
    kanji: "Lộ trình 50 Unit",
    lookup: "Tra cứu & Viết",
    mistakes: "Sổ tay câu sai",
    history: "Lịch sử thi",
  };

  function showView(name) {
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${name}`));
    $$(".nav-item[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
    $("#pageTitle").textContent = VIEW_TITLES[name] || name;
    $("#sidebar").classList.remove("open");
    if (name === "dashboard") renderDashboard();
    if (name === "mistakes") renderMistakes();
    if (name === "history") renderHistory();
    if (name === "kanji" && data.kanjiUnits.length) renderKanjiUnit(kanjiUI.unit);
    if (name === "lookup") renderLookup($("#lookupInput").value);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // Data loading
  async function fetchJson(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res.json();
  }

  function normalizeQuestion(q, source) {
    const typeMap = {
      V01: "問題1 漢字読み",
      V02: "問題2 表記",
      V03: "問題3 文脈規定",
      V04: "問題4 言い換え類義",
      V05: "問題5 用法",
      G01: "文法1 文法形式",
      G02: "文法2 文の組み立て ★",
      G03: "文法3 文章の文法",
      RC1: "読解 内容理解",
      kanji_reading: "問題1 漢字読み",
      orthography: "問題2 表記",
      contextual_expression: "問題3 文脈規定",
      paraphrase: "問題4 言い換え類義",
      usage: "問題5 用法",
      sentential_grammar: "文法1 文法形式",
      sentence_ordering: "文法2 文の組み立て ★",
      short_sentence_comprehension: "読解 内容理解",
      vocabulary_selection: "問題3 文脈規定",
      translation_application: "運用 Dịch ý",
      grammar_explanation: "文法 Chức năng",
    };
    const mod = q.module === "particle" ? "grammar" : (q.module || "vocabulary");
    return {
      id: q.id,
      source,
      lesson: q.lesson || null,
      jlptLevel: q.jlptLevel || "N5",
      module: mod,
      questionType: q.questionType || "V01",
      typeLabel: q.typeLabel || typeMap[q.questionType] || q.questionType || "Tổng hợp",
      prompt: q.prompt || q.stimulus || "",
      options: Array.isArray(q.options) ? q.options : [],
      answer: q.answer,
      explanation: q.explanation || "",
      distractorNotes: q.distractorNotes || "",
      passageId: q.passageId || null,
      audioId: q.audioId || null,
    };
  }

  async function loadAllData() {
    try {
      const [v2, qb, minna, kd, units] = await Promise.all([
        fetchJson("data/jlpt-v2-exam-bank.json"),
        fetchJson(`${V1_DATA}/question-bank.json`),
        fetchJson(`${V1_DATA}/minna-assessment-bank.json`),
        fetchJson(`${V1_DATA}/kanji_dictionary.json`),
        fetchJson(`${V1_DATA}/minna_kanji_eigoban_536_units.json`),
      ]);
      data.v2Questions = (v2.questions || []).map((q) => normalizeQuestion(q, "v2"));
      (qb.passages || []).forEach((p) => { data.qbPassages[p.id] = p; });
      (qb.audios || []).forEach((a) => { data.qbAudios[a.id] = a; });
      data.qbQuestions = (qb.questions || []).map((q) => normalizeQuestion(q, "qb"));
      data.minnaQuestions = (minna.lessons || []).flatMap((l) =>
        (l.questions || []).map((q) => normalizeQuestion(q, "minna"))
      );
      data.kanjiDict = kd || {};
      data.kanjiUnits = units.units || [];
      data.loaded = true;
      kanjiUI.unit = state.lastUnit || 1;
      buildFuriganaMap();
      renderLessonPicker();
      updatePoolInfo();
      renderDashboard();
      renderUnitPills();
    } catch (err) {
      console.error(err);
      $("#cfgPoolInfo").textContent = "Không tải được dữ liệu JSON. Hãy chạy bằng HTTP server (ví dụ: python3 -m http.server).";
      toast("Lỗi tải dữ liệu — cần chạy qua HTTP server");
    }
  }

  function getFilteredPool() {
    const src = $("#cfgSource").value;
    const lvl = $("#cfgLevel").value;
    const mod = $("#cfgModule").value;
    let pool = [];
    if (src === "v2") pool = data.v2Questions;
    else if (src === "qb") pool = data.qbQuestions;
    else if (src === "v2_plus_qb") pool = [...data.v2Questions, ...data.qbQuestions];
    else if (src === "minna") pool = data.minnaQuestions;
    else pool = [...data.v2Questions, ...data.qbQuestions, ...data.minnaQuestions];

    return pool.filter((q) => {
      if (src === "minna" && q.lesson && !selectedLessons.has(q.lesson)) return false;
      if (src === "all" && q.source === "minna" && q.lesson && !selectedLessons.has(q.lesson)) return false;
      if (lvl !== "ALL" && q.jlptLevel !== lvl) return false;
      if (mod !== "ALL" && q.module !== mod) return false;
      return q.options.length >= 2;
    });
  }

  function renderLessonPicker() {
    const picker = $("#lessonPicker");
    const src = $("#cfgSource").value;
    picker.hidden = !(src === "minna" || src === "all");
    $("#selectedLessonCount").textContent = selectedLessons.size;
    const sumEl = $("#selectedLessonSummary");
    if (sumEl) {
      const sorted = Array.from(selectedLessons).sort((a, b) => a - b);
      if (!sorted.length) {
        sumEl.textContent = "Chưa chọn bài nào — hãy bấm chọn hoặc nhập nhanh ở trên.";
      } else {
        const ranges = [];
        let start = sorted[0], prev = sorted[0];
        for (let i = 1; i <= sorted.length; i++) {
          const cur = sorted[i];
          if (cur === prev + 1) { prev = cur; continue; }
          ranges.push(start === prev ? `Bài ${start}` : `Bài ${start}–${prev}`);
          start = prev = cur;
        }
        sumEl.innerHTML = `<strong>Đề sẽ gồm câu hỏi từ:</strong> ${ranges.join(", ")}`;
      }
    }
    $("#lessonPills").innerHTML = Array.from({ length: 50 }, (_, i) => {
      const n = i + 1;
      return `<button class="lesson-pill ${selectedLessons.has(n) ? "active" : ""}" type="button" data-lnum="${n}">B${n}</button>`;
    }).join("");
    $("#lessonPills").querySelectorAll("[data-lnum]").forEach((btn) => {
      btn.onclick = () => {
        const n = Number(btn.dataset.lnum);
        if (selectedLessons.has(n)) selectedLessons.delete(n);
        else selectedLessons.add(n);
        renderLessonPicker();
        updatePoolInfo();
      };
    });
  }

  function updatePoolInfo() {
    const src = $("#cfgSource").value;
    const picker = $("#lessonPicker");
    if (picker) picker.hidden = !(src === "minna" || src === "all");
    if (!data.loaded) return;
    const pool = getFilteredPool();
    $("#cfgPoolInfo").textContent = `Tìm thấy ${pool.length} câu phù hợp với bộ lọc hiện tại.`;
  }

  // Dashboard
  function renderDashboard() {
    const totalBank = data.v2Questions.length + data.qbQuestions.length + data.minnaQuestions.length;
    $("#statBankTotal").textContent = totalBank ? totalBank.toLocaleString("vi-VN") : "—";

    const typeEntries = Object.entries(state.typeStats);
    const totalAns = typeEntries.reduce((s, [, v]) => s + v.total, 0);
    const totalOk = typeEntries.reduce((s, [, v]) => s + v.correct, 0);
    const acc = totalAns ? Math.round((totalOk / totalAns) * 100) : 0;
    $("#statAnswered").textContent = totalAns;
    $("#dashAccuracy").textContent = `${acc}%`;
    $("#dashRing").style.setProperty("--pct", acc);

    const knownCount = Object.values(state.kanjiKnown).filter(Boolean).length;
    const dictCount = Object.keys(data.kanjiDict).length || 535;
    $("#statKanjiKnown").textContent = `${knownCount} / ${dictCount}`;

    const mistakeCount = Object.keys(state.mistakes).length;
    $("#statMistakes").textContent = mistakeCount;
    const badge = $("#mistakeBadge");
    badge.textContent = mistakeCount;
    badge.hidden = mistakeCount === 0;

    const bd = $("#dashBreakdown");
    if (!typeEntries.length) {
      bd.innerHTML = '<div class="empty-state" style="padding:18px 0;">Chưa có dữ liệu. Hãy làm một đề thi thử để xem phân tích điểm yếu.</div>';
    } else {
      typeEntries.sort((a, b) => (a[1].correct / a[1].total) - (b[1].correct / b[1].total));
      bd.innerHTML = typeEntries.slice(0, 6).map(([label, st]) => {
        const pct = Math.round((st.correct / st.total) * 100);
        return `
          <div class="bar-row">
            <span class="jp" style="font-size:12.5px;">${escapeHtml(label)}</span>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            <span class="mono" style="text-align:right;font-size:12px;">${pct}% (${st.correct}/${st.total})</span>
          </div>`;
      }).join("");
    }
  }

  // Exam Engine
  function startExam(customQuestions, customMode) {
    const pool = customQuestions || shuffle(getFilteredPool());
    if (!pool.length) {
      toast("Không có câu hỏi phù hợp với bộ lọc!");
      return;
    }
    const count = customQuestions ? pool.length : Math.min(pool.length, Number($("#cfgCount").value));
    const timerMin = customQuestions ? 0 : Number($("#cfgTimer").value);

    exam.questions = pool.slice(0, count);
    exam.answers = {};
    exam.flagged = new Set();
    exam.index = 0;
    exam.mode = customMode || $("#cfgMode").value;
    exam.timerSec = timerMin * 60;
    exam.startedAt = Date.now();
    exam.finished = false;
    exam.resFilter = "all";

    clearInterval(exam.timerId);
    if (exam.timerSec > 0) {
      updateTimerDisplay();
      exam.timerId = setInterval(() => {
        exam.timerSec -= 1;
        updateTimerDisplay();
        if (exam.timerSec <= 0) {
          clearInterval(exam.timerId);
          toast("Hết giờ! Hệ thống tự động nộp bài.");
          submitExam();
        }
      }, 1000);
    } else {
      $("#examTimer").textContent = "∞";
      $("#examTimer").classList.remove("urgent");
    }

    $("#examConfig").hidden = true;
    $("#examResult").hidden = true;
    $("#examRunner").hidden = false;
    renderQuestion();
  }

  function updateTimerDisplay() {
    const m = Math.floor(Math.max(0, exam.timerSec) / 60);
    const s = Math.max(0, exam.timerSec) % 60;
    const el = $("#examTimer");
    el.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    el.classList.toggle("urgent", exam.timerSec > 0 && exam.timerSec <= 120);
  }

  function speakJP(text) {
    if (!("speechSynthesis" in window)) {
      toast("Trình duyệt không hỗ trợ đọc tiếng Nhật.");
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP";
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  }

  function renderQuestion() {
    const q = exam.questions[exam.index];
    if (!q) return;
    const total = exam.questions.length;
    const chosen = exam.answers[q.id];
    const showFeedback = exam.mode === "practice" && chosen !== undefined;

    $("#runnerLabel").textContent = `Câu ${exam.index + 1} / ${total}`;
    $("#examProgressBar").style.width = `${((exam.index + 1) / total) * 100}%`;
    $("#flagBtn").textContent = exam.flagged.has(q.id) ? "⚑ Đã đánh dấu" : "⚑ Đánh dấu";

    const lvlCls = (q.jlptLevel || "n5").toLowerCase();
    $("#qMeta").innerHTML = `
      <span class="tag ${lvlCls}">${escapeHtml(q.jlptLevel)}</span>
      ${q.lesson ? `<span class="tag">Bài ${q.lesson}</span>` : ""}
      <span class="tag jp">${escapeHtml(q.typeLabel)}</span>
      ${q.source === "v2" ? '<span class="tag" style="background:var(--accent-soft);color:var(--accent);">V2 Chuẩn đề</span>' : ""}
    `;

    // Reading passage
    const pEl = $("#qPassage");
    if (q.passageId && data.qbPassages[q.passageId]) {
      const p = data.qbPassages[q.passageId];
      pEl.innerHTML = `<div class="passage-box">${addRuby(p.text || p.content || "")}</div>`;
    } else {
      pEl.innerHTML = "";
    }

    // Audio listening
    const aEl = $("#qAudio");
    if (q.audioId && data.qbAudios[q.audioId]) {
      const a = data.qbAudios[q.audioId];
      aEl.innerHTML = `<div style="margin-bottom:12px;">
        <button class="btn btn-sm btn-primary" type="button" id="playAudioBtn">▶ Nghe đoạn hội thoại (TTS)</button>
      </div>`;
      $("#playAudioBtn").onclick = () => speakJP(a.transcript || a.script || "");
    } else {
      aEl.innerHTML = "";
    }

    const isReadingQ = q.questionType === "V01" || q.questionType === "kanji_reading";
    $("#qPrompt").innerHTML = highlightPrompt(q.prompt, isReadingQ);
    const furiBtn = $("#furiToggleBtn");
    if (furiBtn) furiBtn.classList.toggle("active", state.showFurigana);

    const optEl = $("#qOptions");
    optEl.innerHTML = q.options.map((opt, idx) => {
      let cls = "option-btn";
      if (showFeedback) {
        if (opt === q.answer) cls += " correct";
        else if (opt === chosen) cls += " wrong";
      } else if (opt === chosen) {
        cls += " selected";
      }
      return `<button class="${cls}" type="button" data-opt-idx="${idx}" ${showFeedback ? "disabled" : ""}>
        <span class="opt-key">${idx + 1}</span>
        <span>${isReadingQ ? escapeHtml(opt) : addRuby(opt)}</span>
      </button>`;
    }).join("");

    optEl.querySelectorAll(".option-btn").forEach((btn) => {
      btn.onclick = () => selectOption(Number(btn.dataset.optIdx));
    });

    const expEl = $("#qExplanation");
    if (showFeedback) {
      const ok = chosen === q.answer;
      expEl.innerHTML = `
        <div class="explanation-box">
          <strong class="exp-title">${ok ? "✓ Chính xác!" : `✗ Chưa đúng — Đáp án đúng: ${escapeHtml(q.answer)}`}</strong>
          <div>${escapeHtml(q.explanation)}</div>
          ${q.distractorNotes ? `<div class="distractor-note"><strong>Phân tích bẫy:</strong> ${escapeHtml(q.distractorNotes)}</div>` : ""}
        </div>`;
    } else {
      expEl.innerHTML = "";
    }

    $("#prevQBtn").disabled = exam.index === 0;
    $("#nextQBtn").disabled = exam.index === total - 1;
    renderSheet();
  }

  function selectOption(idx) {
    const q = exam.questions[exam.index];
    if (!q || idx < 0 || idx >= q.options.length) return;
    if (exam.mode === "practice" && exam.answers[q.id] !== undefined) return;
    exam.answers[q.id] = q.options[idx];
    renderQuestion();
  }

  function renderSheet() {
    const answeredCount = Object.keys(exam.answers).length;
    $("#sheetSummary").textContent = `${answeredCount} / ${exam.questions.length} đã chọn`;
    $("#sheetGrid").innerHTML = exam.questions.map((q, i) => {
      const cls = ["sheet-num"];
      if (i === exam.index) cls.push("current");
      if (exam.answers[q.id] !== undefined) cls.push("answered");
      if (exam.flagged.has(q.id)) cls.push("flagged");
      return `<button class="${cls.join(" ")}" type="button" data-jump="${i}">${i + 1}</button>`;
    }).join("");
    $("#sheetGrid").querySelectorAll("[data-jump]").forEach((b) => {
      b.onclick = () => {
        exam.index = Number(b.dataset.jump);
        renderQuestion();
      };
    });
  }

  function submitExam() {
    clearInterval(exam.timerId);
    exam.finished = true;

    let correct = 0;
    const perType = {};
    const wrongList = [];

    exam.questions.forEach((q) => {
      const chosen = exam.answers[q.id];
      const ok = chosen === q.answer;
      if (ok) {
        correct += 1;
        if (state.mistakes[q.id]) delete state.mistakes[q.id];
      } else {
        wrongList.push(q);
        state.mistakes[q.id] = q;
      }
      if (!perType[q.typeLabel]) perType[q.typeLabel] = { correct: 0, total: 0 };
      perType[q.typeLabel].total += 1;
      if (ok) perType[q.typeLabel].correct += 1;

      if (!state.typeStats[q.typeLabel]) state.typeStats[q.typeLabel] = { correct: 0, total: 0 };
      state.typeStats[q.typeLabel].total += 1;
      if (ok) state.typeStats[q.typeLabel].correct += 1;
    });

    const total = exam.questions.length;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    const elapsedSec = Math.round((Date.now() - exam.startedAt) / 1000);

    state.history.unshift({
      date: new Date().toLocaleString("vi-VN"),
      correct,
      total,
      pct,
      elapsedSec,
      mode: exam.mode,
    });
    state.history = state.history.slice(0, 40);
    saveState();

    $("#examRunner").hidden = true;
    $("#examResult").hidden = false;
    $("#resScore").textContent = `${correct} / ${total} (${pct}%)`;
    const est180 = Math.round((correct / Math.max(1, total)) * 180);
    $("#resSub").textContent = `Ước lượng quy đổi: ~${est180}/180 điểm · Thời gian: ${Math.floor(elapsedSec / 60)}p ${elapsedSec % 60}s · ${wrongList.length} câu cần xem lại.`;

    $("#resBreakdown").innerHTML = Object.entries(perType).map(([label, st]) => {
      const p = Math.round((st.correct / st.total) * 100);
      return `<div class="bar-row">
        <span class="jp" style="font-size:12.5px;">${escapeHtml(label)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${p}%"></div></div>
        <span class="mono" style="text-align:right;font-size:12px;">${st.correct}/${st.total}</span>
      </div>`;
    }).join("");

    $("#retryWrongBtn").disabled = wrongList.length === 0;
    $("#retryWrongBtn").onclick = () => startExam(shuffle(wrongList), "practice");
    renderResultList();
    renderDashboard();
  }

  function renderResultList() {
    const f = exam.resFilter;
    const items = exam.questions.filter((q) => {
      const ok = exam.answers[q.id] === q.answer;
      if (f === "wrong") return !ok;
      if (f === "flagged") return exam.flagged.has(q.id);
      return true;
    });
    if (!items.length) {
      $("#resList").innerHTML = '<div class="empty-state">Không có câu nào trong bộ lọc này.</div>';
      return;
    }
    $("#resList").innerHTML = items.map((q) => {
      const chosen = exam.answers[q.id];
      const ok = chosen === q.answer;
      return `<div class="review-item ${ok ? "ok" : "bad"}">
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap;">
          <span class="tag">${escapeHtml(q.jlptLevel)}</span>
          <span class="tag jp">${escapeHtml(q.typeLabel)}</span>
          <strong style="margin-left:auto;color:${ok ? "var(--ok)" : "var(--accent)"};">${ok ? "Đúng" : "Sai"}</strong>
        </div>
        <div class="jp" style="font-size:15.5px;margin-bottom:6px;white-space:pre-line;">${highlightPrompt(q.prompt)}</div>
        <div class="muted" style="font-size:13.5px;">
          Bạn chọn: <strong>${escapeHtml(chosen ?? "Bỏ trống")}</strong> · Đáp án đúng: <strong style="color:var(--ok);">${escapeHtml(q.answer)}</strong>
        </div>
        ${q.explanation ? `<div style="margin-top:6px;font-size:13.5px;">${escapeHtml(q.explanation)}</div>` : ""}
        ${q.distractorNotes ? `<div class="muted" style="margin-top:4px;font-size:12.5px;"><strong>Bẫy:</strong> ${escapeHtml(q.distractorNotes)}</div>` : ""}
      </div>`;
    }).join("");
  }

  // Kanji 50 Unit
  function renderUnitPills() {
    $("#unitPills").innerHTML = data.kanjiUnits.map((u) => {
      const num = u.unit || u.unit_number;
      return `<button class="unit-pill ${num === kanjiUI.unit ? "active" : ""}" type="button" data-unit="${num}">U${num}</button>`;
    }).join("");
    $("#unitPills").querySelectorAll("[data-unit]").forEach((b) => {
      b.onclick = () => renderKanjiUnit(Number(b.dataset.unit));
    });
  }

  function renderKanjiUnit(unitNum) {
    kanjiUI.unit = unitNum;
    state.lastUnit = unitNum;
    saveState();
    const u = data.kanjiUnits.find((x) => (x.unit || x.unit_number) === unitNum) || data.kanjiUnits[0];
    if (!u) return;
    kanjiUI.chars = (u.kanji || u.characters || u.items || []).map((item) =>
      typeof item === "string" ? item : item.character || item.kanji
    ).filter(Boolean);
    kanjiUI.idx = 0;
    kanjiUI.flipped = false;

    $("#unitInfoBadge").textContent = `Unit ${unitNum} · ${kanjiUI.chars.length} chữ`;
    $$("#unitPills .unit-pill").forEach((p) => p.classList.toggle("active", Number(p.dataset.unit) === unitNum));

    renderUnitGrid();
    renderFlashcard();
  }

  function renderUnitGrid() {
    if (!kanjiUI.chars.length) {
      $("#unitKanjiGrid").innerHTML = '<div class="muted" style="grid-column:1/-1;">Unit ôn tập (không thêm Kanji mới).</div>';
      return;
    }
    $("#unitKanjiGrid").innerHTML = kanjiUI.chars.map((ch, i) => `
      <button class="kanji-tile ${state.kanjiKnown[ch] ? "known" : ""}" type="button" data-kidx="${i}">${ch}</button>
    `).join("");
    $("#unitKanjiGrid").querySelectorAll("[data-kidx]").forEach((b) => {
      b.onclick = () => {
        kanjiUI.idx = Number(b.dataset.kidx);
        kanjiUI.flipped = false;
        renderFlashcard();
      };
    });
  }

  function renderFlashcard() {
    const ch = kanjiUI.chars[kanjiUI.idx];
    if (!ch) {
      $("#fcChar").textContent = "複";
      $("#fcDetails").textContent = "Unit ôn tập tổng hợp — hãy chọn Unit khác hoặc vào Phòng thi.";
      return;
    }
    $("#fcChar").textContent = ch;
    if (!kanjiUI.flipped) {
      $("#fcDetails").innerHTML = "Nhấn vào thẻ để xem âm On / Kun, nghĩa và số nét";
    } else {
      const info = data.kanjiDict[ch];
      if (!info) {
        $("#fcDetails").textContent = "Chưa có mục từ điển cho chữ này.";
      } else {
        $("#fcDetails").innerHTML = `
          <div class="jp" style="font-size:16px;color:var(--text);">
            <strong>On:</strong> ${(info.on_readings || []).join(", ") || "—"}<br>
            <strong>Kun:</strong> ${(info.kun_readings || []).join(", ") || "—"}
          </div>
          <div style="margin-top:6px;"><strong>Nghĩa (EN):</strong> ${(info.meanings_en || []).join(", ") || "—"}</div>
          <div class="muted" style="margin-top:4px;font-size:13px;">${info.stroke_count || "?"} nét · JLPT cũ: N${info.jlpt ? info.jlpt + 1 : "?"}</div>
        `;
      }
    }
  }

  // Lookup & Writing Canvas
  let showGhost = true;
  function renderLookup(query) {
    const q = (query || "").trim().toLowerCase();
    const entries = Object.entries(data.kanjiDict).filter(([ch, info]) => {
      if (!q) return true;
      if (ch.includes(q)) return true;
      if ((info.on_readings || []).some((r) => r.toLowerCase().includes(q))) return true;
      if ((info.kun_readings || []).some((r) => r.toLowerCase().includes(q))) return true;
      if ((info.meanings_en || []).some((m) => m.toLowerCase().includes(q))) return true;
      return false;
    }).slice(0, 60);

    $("#lookupResults").innerHTML = entries.map(([ch]) => `
      <button class="kanji-tile" type="button" data-pick-ch="${ch}">${ch}</button>
    `).join("") || '<div class="muted" style="grid-column:1/-1;">Không tìm thấy chữ phù hợp.</div>';

    $("#lookupResults").querySelectorAll("[data-pick-ch]").forEach((b) => {
      b.onclick = () => selectWriteChar(b.dataset.pickCh);
    });
  }

  function selectWriteChar(ch) {
    const info = data.kanjiDict[ch] || {};
    $("#writeTargetLabel").textContent = ch;
    $("#writeMeta").textContent = `${info.stroke_count || "?"} nét · ${(info.meanings_en || []).slice(0, 3).join(", ")}`;
    $("#canvasGhost").textContent = showGhost ? ch : "";
    clearCanvas();

    const hex = ch.codePointAt(0).toString(16).padStart(5, "0");
    fetch(`${V1_DATA}/kanjivg/${hex}.svg`)
      .then((r) => (r.ok ? r.text() : ""))
      .then((svg) => {
        $("#strokePreview").innerHTML = svg ? `<div style="width:96px;height:96px;opacity:.9;">${svg}</div>` : "";
      })
      .catch(() => { $("#strokePreview").innerHTML = ""; });
  }

  const canvas = $("#writeCanvas");
  const ctx = canvas.getContext("2d");
  let drawing = false;

  function clearCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }

  function bindCanvas() {
    const start = (e) => {
      drawing = true;
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1c2026";
    };
    const move = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };
    const end = () => { drawing = false; };
    canvas.addEventListener("pointerdown", start);
    canvas.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
  }

  // Mistakes & History
  function renderMistakes() {
    const list = Object.values(state.mistakes);
    $("#practiceMistakesBtn").disabled = list.length === 0;
    if (!list.length) {
      $("#mistakesList").innerHTML = '<div class="empty-state">Tuyệt vời! Sổ tay câu sai đang trống.</div>';
      return;
    }
    $("#mistakesList").innerHTML = list.map((q) => `
      <div class="review-item bad">
        <div style="display:flex;gap:8px;margin-bottom:4px;">
          <span class="tag">${escapeHtml(q.jlptLevel)}</span>
          <span class="tag jp">${escapeHtml(q.typeLabel)}</span>
        </div>
        <div class="jp" style="font-size:15px;white-space:pre-line;">${highlightPrompt(q.prompt)}</div>
        <div class="muted" style="font-size:13px;margin-top:4px;">Đáp án đúng: <strong style="color:var(--ok);">${escapeHtml(q.answer)}</strong></div>
      </div>
    `).join("");
  }

  function renderHistory() {
    if (!state.history.length) {
      $("#historyList").innerHTML = '<div class="empty-state">Chưa có lịch sử làm bài.</div>';
      return;
    }
    $("#historyList").innerHTML = state.history.map((h) => `
      <div class="review-item ${h.pct >= 70 ? "ok" : "bad"}" style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <strong>${h.correct} / ${h.total} (${h.pct}%)</strong>
          <div class="muted" style="font-size:12.5px;">${escapeHtml(h.date)} · ${h.mode === "exam" ? "Thi thử" : "Luyện tập"}</div>
        </div>
        <span class="mono muted" style="font-size:13px;">${Math.floor(h.elapsedSec / 60)}p ${h.elapsedSec % 60}s</span>
      </div>
    `).join("");
  }

  // Init bindings
  function bindEvents() {
    $$(".nav-item[data-view]").forEach((b) => b.onclick = () => showView(b.dataset.view));
    $$("[data-goto]").forEach((b) => b.onclick = () => showView(b.dataset.goto));
    $("#mobileMenu").onclick = () => $("#sidebar").classList.add("open");
    $("#sidebarClose").onclick = () => $("#sidebar").classList.remove("open");
    $("#themeToggle").onclick = () => {
      state.theme = state.theme === "light" ? "dark" : "light";
      applyTheme();
      saveState();
    };
    $("#quickExamBtn").onclick = () => {
      showView("exam");
      startExam(shuffle([...data.v2Questions, ...data.qbQuestions]).slice(0, 10), "practice");
    };

    ["#cfgSource", "#cfgLevel", "#cfgModule"].forEach((s) => $(s).onchange = updatePoolInfo);
    $("#cfgFurigana").checked = state.showFurigana;
    $("#cfgFurigana").onchange = (e) => {
      state.showFurigana = e.target.checked;
      saveState();
      if (!$("#examRunner").hidden) renderQuestion();
    };
    $("#furiToggleBtn").onclick = () => {
      state.showFurigana = !state.showFurigana;
      $("#cfgFurigana").checked = state.showFurigana;
      saveState();
      renderQuestion();
      toast(state.showFurigana ? "Đã bật Furigana" : "Đã tắt Furigana");
    };
    $("#lpAll").onclick = () => {
      selectedLessons.clear();
      for (let i = 1; i <= 50; i++) selectedLessons.add(i);
      renderLessonPicker();
      updatePoolInfo();
    };
    $("#lpBook1").onclick = () => {
      selectedLessons.clear();
      for (let i = 1; i <= 25; i++) selectedLessons.add(i);
      renderLessonPicker();
      updatePoolInfo();
    };
    $("#lpBook2").onclick = () => {
      selectedLessons.clear();
      for (let i = 26; i <= 50; i++) selectedLessons.add(i);
      renderLessonPicker();
      updatePoolInfo();
    };
    $("#lpNone").onclick = () => {
      selectedLessons.clear();
      renderLessonPicker();
      updatePoolInfo();
    };
    const applyLessonRange = () => {
      const raw = ($("#lessonRangeInput").value || "").trim();
      if (!raw) return;
      const next = new Set();
      raw.split(/[,\s;]+/).forEach((tok) => {
        const range = tok.match(/^(\d+)-(\d+)$/);
        if (range) {
          const a = Math.max(1, Math.min(50, Number(range[1])));
          const b = Math.max(1, Math.min(50, Number(range[2])));
          for (let i = Math.min(a, b); i <= Math.max(a, b); i++) next.add(i);
        } else if (/^\d+$/.test(tok)) {
          const n = Number(tok);
          if (n >= 1 && n <= 50) next.add(n);
        }
      });
      if (!next.size) {
        toast("Không tìm thấy số bài hợp lệ (1–50).");
        return;
      }
      selectedLessons.clear();
      next.forEach((n) => selectedLessons.add(n));
      renderLessonPicker();
      updatePoolInfo();
      toast(`Đã chọn ${selectedLessons.size} bài.`);
    };
    $("#applyLessonRangeBtn").onclick = applyLessonRange;
    $("#lessonRangeInput").onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyLessonRange();
      }
    };
    $("#startExamBtn").onclick = () => startExam();
    $("#prevQBtn").onclick = () => { if (exam.index > 0) { exam.index -= 1; renderQuestion(); } };
    $("#nextQBtn").onclick = () => { if (exam.index < exam.questions.length - 1) { exam.index += 1; renderQuestion(); } };
    $("#flagBtn").onclick = () => {
      const q = exam.questions[exam.index];
      if (!q) return;
      if (exam.flagged.has(q.id)) exam.flagged.delete(q.id);
      else exam.flagged.add(q.id);
      renderQuestion();
    };
    $("#submitExamBtn").onclick = submitExam;
    $("#abortExamBtn").onclick = () => {
      clearInterval(exam.timerId);
      $("#examRunner").hidden = true;
      $("#examConfig").hidden = false;
    };
    $("#newExamBtn").onclick = () => {
      $("#examResult").hidden = true;
      $("#examConfig").hidden = false;
    };
    $$("[data-res-filter]").forEach((b) => {
      b.onclick = () => {
        exam.resFilter = b.dataset.resFilter;
        renderResultList();
      };
    });

    // Flashcard
    $("#flashcard").onclick = () => { kanjiUI.flipped = !kanjiUI.flipped; renderFlashcard(); };
    $("#fcPrev").onclick = () => {
      if (!kanjiUI.chars.length) return;
      kanjiUI.idx = (kanjiUI.idx - 1 + kanjiUI.chars.length) % kanjiUI.chars.length;
      kanjiUI.flipped = false;
      renderFlashcard();
    };
    $("#fcNext").onclick = () => {
      if (!kanjiUI.chars.length) return;
      kanjiUI.idx = (kanjiUI.idx + 1) % kanjiUI.chars.length;
      kanjiUI.flipped = false;
      renderFlashcard();
    };
    $("#fcKnown").onclick = () => {
      const ch = kanjiUI.chars[kanjiUI.idx];
      if (!ch) return;
      state.kanjiKnown[ch] = true;
      saveState();
      renderUnitGrid();
      renderDashboard();
      toast(`Đã đánh dấu thuộc: ${ch}`);
    };
    $("#fcHard").onclick = () => {
      const ch = kanjiUI.chars[kanjiUI.idx];
      if (!ch) return;
      delete state.kanjiKnown[ch];
      saveState();
      renderUnitGrid();
      renderDashboard();
      toast(`Đã đưa vào cần ôn lại: ${ch}`);
    };

    // Lookup & Canvas
    $("#lookupInput").oninput = (e) => renderLookup(e.target.value);
    $("#toggleGhostBtn").onclick = () => {
      showGhost = !showGhost;
      const ch = $("#writeTargetLabel").textContent;
      $("#canvasGhost").textContent = showGhost && ch.length === 1 ? ch : "";
    };
    $("#clearCanvasBtn").onclick = clearCanvas;
    bindCanvas();

    // Mistakes & History
    $("#practiceMistakesBtn").onclick = () => {
      showView("exam");
      startExam(shuffle(Object.values(state.mistakes)), "practice");
    };
    $("#clearMistakesBtn").onclick = () => {
      state.mistakes = {};
      saveState();
      renderMistakes();
      renderDashboard();
      toast("Đã xóa sổ tay câu sai");
    };
    $("#clearHistoryBtn").onclick = () => {
      state.history = [];
      saveState();
      renderHistory();
      toast("Đã xóa lịch sử thi");
    };

    // Keyboard shortcuts in Exam Runner
    document.addEventListener("keydown", (e) => {
      if ($("#examRunner").hidden) return;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      if (e.key >= "1" && e.key <= "4") selectOption(Number(e.key) - 1);
      else if (e.key === "ArrowLeft") $("#prevQBtn").click();
      else if (e.key === "ArrowRight") $("#nextQBtn").click();
      else if (e.key.toLowerCase() === "f") $("#flagBtn").click();
    });
  }

  loadState();
  applyTheme();
  bindEvents();
  loadAllData();
})();

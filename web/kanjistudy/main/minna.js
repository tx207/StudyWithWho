(() => {
  'use strict';
  const DATA_URL = 'data/minna-no-nihongo-50-lessons.json';
  const TEXTBOOK_URL = 'data/minna-textbook.json';
  const VERB_RULES_URL = 'data/minna-verb-conjugation-guide.json';
  const ASSESSMENT_BANK_URL = 'data/minna-assessment-bank.json';
  const FURIGANA_KEY = 'minna-learning.showFurigana.v2';
  const PROGRESS_KEY = 'minnaLearning';
  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  let data = null;
  let textbook = null;
  let verbGuideData = null;
  let verbRulesText = '';
  let lessonNumber = 1;
  let showFurigana = true;
  let vocabularyQuery = '';
  let quiz = null;
  let assessmentBank = null;
  let activeContentTab = 'vocabulary';
  let vocabViewMode = 'list';
  let flashIndex = 0;
  let flashOrder = [];
  const lessonExampleCache = new Map();

  function appState() {
    const app = window.KanjiMichiApp;
    if (!app) return {};
    app.state.minnaLearning ||= { completedLessons: [], currentLesson: 1 };
    return app.state.minnaLearning;
  }
  function saveProgress() { window.KanjiMichiApp?.save(); }
  function setFurigana(value) {
    showFurigana = Boolean(value);
    try { localStorage.setItem(FURIGANA_KEY, String(showFurigana)); } catch {}
    const toggle = $('#minnaFurigana');
    if (toggle) toggle.checked = showFurigana;
    renderLessonContent();
  }
  function ruby(text, reading) {
    const base = escapeHTML(text);
    return showFurigana && reading ? `<ruby><rb>${base}</rb><rt>${escapeHTML(reading)}</rt></ruby>` : base;
  }
  function japaneseText(text, enabled = showFurigana) {
    return window.JapaneseFurigana?.render(text, { enabled }) || escapeHTML(text);
  }

  function exampleText(example) {
    return window.JapaneseFurigana?.renderSegments(example.segments, { enabled: showFurigana }) || (example.segments || []).map(segment => segment.reading ? ruby(segment.text, segment.reading) : japaneseText(segment.text)).join('');
  }
  function examplePlainText(example) { return (example?.segments || []).map(segment=>segment.text).join(''); }
  function vocabularyAudioText(value) {
    const raw=String(value||'').replace(/\[[^\]]*\]/g,'').trim();
    const paren=raw.match(/[（(]([^）)]+)[）)]/);
    const base=raw.replace(/[（(][^）)]*[）)]/g,'').trim();
    const kana=/^[\u3040-\u30ffー\s・]+$/;
    if (/[\u3040-\u30ff]/.test(base)) return base;
    if (paren&&kana.test(paren[1].trim())) return paren[1].trim();
    return base||raw;
  }
  function vocabVariants(item) {
    const text=String(item.japanese||'');
    const matches=[text.split(/[[(（]/)[0].trim(),...Array.from(text.matchAll(/[（(]([^）)]+)[）)]/g),m=>m[1].trim())];
    return [...new Set(matches.filter(Boolean))];
  }
  function examplesAvailableThrough(number) {
    if(lessonExampleCache.has(number))return lessonExampleCache.get(number);
    const rows=[];
    for(const lesson of textbook.lessons.filter(item=>item.lesson<=number)) for(const grammar of lesson.grammar) if(grammar.example_ja) rows.push({japanese:grammar.example_ja,meaning_vi:grammar.meaning_vi,lesson:lesson.lesson,source:'textbook'});
    for(const lesson of data.lessons.filter(item=>item.lesson<=number)) for(const example of lesson.examples||[]) rows.push({japanese:examplePlainText(example),segments:example.segments,kana_full:example.kana_full,meaning_vi:example.meaning_vi,lesson:lesson.lesson,source:'supplement'});
    lessonExampleCache.set(number,rows);return rows;
  }
  function exampleForVocabulary(item, number) {
    const rows=examplesAvailableThrough(number), variants=vocabVariants(item);
    const exact=rows.filter(row=>variants.some(variant=>variant.length>1&&row.japanese.includes(variant)));
    if(exact.length)return {item:exact[(item.source_order-1)%exact.length],label:'Có từ mục tiêu'};
    const known=textbook.lessons.filter(lesson=>lesson.lesson<=number).flatMap(lesson=>lesson.vocabulary).flatMap(vocabVariants).filter(word=>word.length>1);
    const related=rows.map(row=>({...row,overlap:known.reduce((count,word)=>count+(row.japanese.includes(word)?1:0),0)})).filter(row=>row.overlap>0).sort((a,b)=>b.overlap-a.overlap||b.lesson-a.lesson);
    if(related.length)return {item:related[(item.source_order-1)%Math.min(related.length,8)],label:'Ôn từ vựng đã học'};
    return null;
  }
  function currentLesson() { return data.lessons.find(item => item.lesson === lessonNumber); }

  function render() {
    const root = $('#minnaView');
    if (!root || !data) return;
    const progress = appState();
    const completed = new Set(progress.completedLessons || []);
    const currentForSidebar = data.lessons.find(item => item.lesson === lessonNumber);
    const currentLabel = $('#minnaCurrentSidebarLabel');
    if (currentLabel) currentLabel.textContent = currentForSidebar ? `Bài ${lessonNumber} · ${currentForSidebar.title_vi}` : 'Tiếp tục học';
    root.innerHTML = `<div class="page-intro minna-intro"><div><h1>Minna no Nihongo I &amp; II</h1></div><label class="minna-furigana-toggle"><input id="minnaFurigana" type="checkbox" ${showFurigana ? 'checked' : ''}><span>Hiện Furigana</span></label></div>
      <div class="minna-course-layout"><aside class="minna-lesson-nav" aria-label="Chọn bài học"><h2>Danh sách bài</h2><input class="minna-lesson-filter" type="search" placeholder="Tìm số bài hoặc tên bài…" aria-label="Tìm bài học"><p class="minna-lesson-search-count" aria-live="polite"></p><div class="minna-lesson-group"><h3>Minna no Nihongo I · Bài 1–25</h3>${data.lessons.filter(item => item.lesson <= 25).map(item => lessonLink(item, completed)).join('')}</div><div class="minna-lesson-group"><h3>Minna no Nihongo II · Bài 26–50</h3>${data.lessons.filter(item => item.lesson > 25).map(item => lessonLink(item, completed)).join('')}</div><p class="minna-lesson-no-results" hidden>Không tìm thấy bài phù hợp.</p></aside>
      <article class="minna-lesson-content" id="minnaLessonContent" aria-live="polite"></article></div>`;
    $('#minnaFurigana').addEventListener('change', event => setFurigana(event.target.checked));
    root.onclick = event => { const button=event.target.closest('[data-audio-text]'); if(!button)return; event.stopPropagation(); window.MinnaAudio?.speak(button.dataset.audioText,{id:button.dataset.audioId}); };
    root.querySelectorAll('[data-minna-lesson]').forEach(button => button.addEventListener('click', () => selectLesson(Number(button.dataset.minnaLesson))));
    const lessonFilter = $('.minna-lesson-filter', root);
    const filterLessons = () => {
      const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi').trim();
      const query = normalize(lessonFilter.value);
      let shown = 0;
      root.querySelectorAll('.minna-lesson-group').forEach(group => {
        const links = [...group.querySelectorAll('[data-minna-lesson]')];
        links.forEach(button => {
          const lesson = Number(button.dataset.minnaLesson);
          const padded = String(lesson).padStart(2,'0');
          const haystack = normalize(`${lesson} ${padded} bai ${lesson} bai ${padded} ${button.querySelector('.minna-link-title strong')?.textContent || ''} ${button.textContent}`);
          button.hidden = Boolean(query) && !haystack.includes(query);
        });
        const groupShown = links.filter(button => !button.hidden).length;
        group.hidden = groupShown === 0;
        shown += groupShown;
      });
      $('.minna-lesson-search-count', root).textContent = query ? `${shown} bài phù hợp` : '50 bài học';
      $('.minna-lesson-no-results', root).hidden = shown !== 0;
    };
    lessonFilter.addEventListener('input', filterLessons);
    document.querySelectorAll('[data-minna-shortcut]').forEach(button => button.onclick = () => {
      const start = Number(button.dataset.minnaShortcut);
      window.KanjiMichiApp?.showView('minna');
      $('#sidebar').classList.remove('open');
      const groups = [...root.querySelectorAll('.minna-lesson-group')];
      const target = groups[start === 1 ? 0 : 1];
      const filter = $('.minna-lesson-filter', root);
      if (filter) { filter.value = ''; filterLessons(); }
      groups.forEach((group,index) => { group.hidden = index !== (start === 1 ? 0 : 1); });
      target?.scrollIntoView({behavior:'smooth',block:'start'});
      $('.minna-lesson-nav',root)?.scrollTo({top:0,behavior:'smooth'});
    });
    const currentButton = document.querySelector('[data-minna-current]');
    if (currentButton) currentButton.onclick = () => {
      window.KanjiMichiApp?.showView('minna');
      selectLesson(Number(appState().currentLesson) || lessonNumber || 1);
      $('#sidebar')?.classList.remove('open');
    };
    renderLessonContent();
  }
  function lessonLink(item, completed) {
    return `<button class="minna-lesson-link ${item.lesson === lessonNumber ? 'active' : ''}" data-minna-lesson="${item.lesson}" aria-current="${item.lesson === lessonNumber ? 'page' : 'false'}"><span class="minna-lesson-index">${String(item.lesson).padStart(2,'0')}</span><span class="minna-link-title"><strong>${escapeHTML(item.title_vi)}</strong><small>${escapeHTML(item.approx_jlpt)} · ${completed.has(item.lesson) ? 'Đã hoàn thành' : item.book === 'Minna no Nihongo I' ? 'Quyển I' : 'Quyển II'}</small></span><span aria-hidden="true">${completed.has(item.lesson) ? '✓' : '›'}</span></button>`;
  }
  function selectLesson(number) {
    lessonNumber = Math.max(1, Math.min(50, number));
    vocabularyQuery = '';
    appState().currentLesson = lessonNumber;
    saveProgress();
    render();
    const content = $('#minnaLessonContent');
    if (content) {
      const top = content.getBoundingClientRect().top + window.scrollY - 88;
      window.scrollTo({top: Math.max(0, top), behavior: 'smooth'});
    }
  }
  function verbFormsFromGrammar(item) {
    const pattern = String(item.pattern || '');
    const forms = pattern.match(/V(?:なければなりません|てはいけません|なくてもいいです|なければいけません|ませんでした|られます|させます|ている|ましょう|ません|ました|なさい|てから|ても|させる|られる|ない|ます|て|た|る|ば|よう|ろ|な)?/g) || [];
    const conjugationTitle = String(item.title || '').match(/Cách chia thể\s+(.+)/i);
    if (conjugationTitle) {
      const form = `V${conjugationTitle[1].trim()}`;
      if (!forms.includes(form)) forms.unshift(form);
    }
    return [...new Set(forms)];
  }
  function verbFormStudy(item, lesson) {
    const source = `${item.title || ''} ${item.pattern || ''}`;
    const types = [
      {key:'causativePassive',label:'Thể sai khiến bị động',test:/使役受身形|sai khiến bị động/i,ids:['5.9']},
      {key:'causative',label:'Thể sai khiến',test:/使役形|sai khiến/i,ids:['5.8']},
      {key:'passive',label:'Thể bị động',test:/受身形|bị động/i,ids:['5.7']},
      {key:'potential',label:'Thể khả năng',test:/可能形|thể khả năng/i,ids:['5.6']},
      {key:'command',label:'Thể mệnh lệnh',test:/命令形|mệnh lệnh/i,ids:['5.2']},
      {key:'prohibition',label:'Thể cấm đoán',test:/禁止形|cấm đoán/i,ids:['5.3']},
      {key:'conditionalB',label:'Điều kiện ば',test:/ば形|điều kiện ば|Vば/i,ids:['5.4','12.1']},
      {key:'conditionalTara',label:'Điều kiện たら',test:/たら形|điều kiện たら|Vたら/i,ids:['5.5','13.1']},
      {key:'conditionalTo',label:'Điều kiện と',test:/と条件|điều kiện と|Vると/i,ids:['13.3']},
      {key:'conditionalTemo',label:'Điều kiện ても',test:/ても|điều kiện ても/i,ids:['13.2','13.3']},
      {key:'volitional',label:'Thể ý chí',test:/意向形|thể ý chí/i,ids:['5.1','12.2']},
      {key:'nai',label:'ない形',test:/ない形|Vない/i,ids:['2.3','9']},
      {key:'ta',label:'た形',test:/た形|Vた/i,ids:['2.5','8']},
      {key:'te',label:'て形',test:/て形|Vて/i,ids:['2.4','7']},
      {key:'masu',label:'ます形',test:/ます形|Vます/i,ids:['2.2','4.6']},
      {key:'dictionary',label:'辞書形 · thể từ điển',test:/辞書形|thể từ điển|Vる/i,ids:['2.1','10']},
      {key:'plain',label:'普通形 · thể thường',test:/普通形|thể thường/i,ids:['2.6','11']},
      {key:'honorific',label:'Tôn kính ngữ',test:/尊敬語|tôn kính/i,ids:['16']},
      {key:'humble',label:'Khiêm nhường ngữ',test:/謙譲語|khiêm nhường/i,ids:['17']}
    ];
    const type=types.find(item=>item.test.test(source));
    if(!type || !verbGuideData) return '';
    const selected=verbGuideData.sections.filter(section=>type.ids.some(id=>section.title.startsWith(id+'.')||section.title.startsWith(id+' ')));
    if(!selected.length) return '';
    const body=selected.map(section=>`<section class="minna-rule-block"><h5>${escapeHTML(section.title.replace(/^\d+(?:\.\d+)?\.\s*/,''))}</h5>${(section.paragraphs||[]).map(text=>`<p>${escapeHTML(text)}</p>`).join('')}</section>`).join('');
    const column=({masu:'ます形',nai:'ない形',ta:'た形',te:'て形',dictionary:'辞書形',potential:'可能形',passive:'受身形',causative:'使役形',volitional:'意向形'})[type.key];
    const conjugationRows=column?(textbook?.verb_forms||[]).filter(row=>row[column]&&row['辞書形']&&!/^(QUY TẮC|Nhóm|Âm cuối|Bỏ )/i.test(row['辞書形'])).slice(0,10):[];
    const formTable=conjugationRows.length?`<section class="minna-conjugation-panel"><h4>${escapeHTML(type.label)} · Bảng đối chiếu</h4><div class="minna-conjugation-table-wrap"><table class="minna-conjugation-table"><thead><tr><th>Dạng từ điển</th><th>${escapeHTML(type.label)}</th></tr></thead><tbody>${conjugationRows.map(row=>`<tr><td lang="ja">${japaneseText(row['辞書形'])}</td><td lang="ja">${japaneseText(row[column])}</td></tr>`).join('')}</tbody></table></div></section>`:'';
    const plainForms=type.key==='plain'?`<section class="minna-conjugation-panel"><h4>Động từ có bốn dạng chính</h4><div class="minna-conjugation-table-wrap"><table class="minna-conjugation-table"><thead><tr><th>Thời – thể</th><th>Dạng ví dụ <span lang="ja">${japaneseText("書く")}</span></th><th>Đối chiếu lịch sự</th></tr></thead><tbody><tr><th>Hiện tại khẳng định</th><td lang="ja">${japaneseText("書く")}</td><td lang="ja">${japaneseText("書きます")}</td></tr><tr><th>Hiện tại phủ định</th><td lang="ja">${japaneseText("書かない")}</td><td lang="ja">${japaneseText("書きません")}</td></tr><tr><th>Quá khứ khẳng định</th><td lang="ja">${japaneseText("書いた")}</td><td lang="ja">${japaneseText("書きました")}</td></tr><tr><th>Quá khứ phủ định</th><td lang="ja">${japaneseText("書かなかった")}</td><td lang="ja">${japaneseText("書きませんでした")}</td></tr></tbody></table></div><h5>Ví dụ</h5><div class="minna-conjugation-examples"><p><span lang="ja">${japaneseText("明日、学校へ行く。")}</span><span>Ngày mai tôi đi học.</span></p><p><span lang="ja">${japaneseText("今日は学校へ行かない。")}</span><span>Hôm nay tôi không đi học.</span></p><p><span lang="ja">${japaneseText("昨日、学校へ行った。")}</span><span>Hôm qua tôi đã đi học.</span></p><p><span lang="ja">${japaneseText("昨日、学校へ行かなかった。")}</span><span>Hôm qua tôi đã không đi học.</span></p></div></section>`:'';
    return `<details class="minna-verb-study"><summary><span>Hướng dẫn ${type.label}</span><small>Bài ${lesson.lesson}</small></summary><div class="minna-verb-study-body">${plainForms}${formTable}<div class="minna-rule-blocks" lang="vi">${body}</div></div></details>`;
  }  function grammarCardHTML(item, index, linkedGrammar, lesson) {
    const examples = [];
    const verbForms = verbFormsFromGrammar(item);
    if (item.example_ja) examples.push({japanese:item.example_ja,meaning:item.meaning_vi,html:japaneseText(item.example_ja),audio:item.example_ja,label:'Ví dụ'});
    const linked = linkedGrammar[index]?.example_id && lesson.examples.find(example => example.id === linkedGrammar[index].example_id);
    if (linked && examplePlainText(linked) !== item.example_ja) examples.push({japanese:examplePlainText(linked),meaning:linked.meaning_vi,html:exampleText(linked),audio:examplePlainText(linked),label:'Ví dụ liên kết'});
    return `<article class="minna-grammar-item"><div class="minna-grammar-card-head"><h4>${japaneseText(item.title || item.pattern)}</h4><span class="minna-grammar-topic">${escapeHTML(item.topic || '')}</span></div><div class="minna-grammar-formula-block"><span class="minna-grammar-part-label">Mẫu câu</span><p class="minna-formula">${japaneseText(item.pattern || '')}</p></div>${verbForms.length?`<div class="minna-verb-conjugation"><span class="minna-grammar-part-label">Động từ (V) · thể cần dùng</span><div class="minna-verb-form-list">${verbForms.map(form=>`<span class="minna-verb-form" lang="ja">${japaneseText(form)}</span>`).join('')}</div></div>`:''}${verbFormStudy(item,lesson)}<p class="minna-grammar-explanation">${escapeHTML(item.explanation || item.explanation_vi)}</p>${examples.length?`<div class="minna-grammar-examples">${examples.map(example=>`<div class="minna-grammar-example"><span class="minna-grammar-example-label">${example.label}</span><div class="minna-example-line"><p class="minna-example-japanese" lang="ja">${example.html}</p><button class="minna-audio-button" data-audio-text="${escapeHTML(example.audio)}" aria-label="Nghe ví dụ tiếng Nhật">🔊</button></div>${example.meaning?`<p class="minna-grammar-translation">${escapeHTML(example.meaning)}</p>`:''}</div>`).join('')}</div>`:''}</article>`;
  }
  function verbFormCatalogHTML() {
    if (!verbRulesText) return '';
    const chunks=[...verbRulesText.matchAll(/^(\d+\.\d+)\. (.+)$/gm)];
    const accentTitle=value=>{const fixes=[[/NHOM/gi,'NHÓM'],[/Dong tu/gi,'Động từ'],[/dong tu/gi,'động từ'],[/the thuong/gi,'thể thường'],[/the tu dien/gi,'thể từ điển'],[/the lich su/gi,'thể lịch sự'],[/the/gi,'thể'],[/khang dinh/gi,'khẳng định'],[/phu dinh/gi,'phủ định'],[/qua khu/gi,'quá khứ'],[/hien tai/gi,'hiện tại'],[/ngoai le/gi,'ngoại lệ'],[/vi du/gi,'ví dụ'],[/nhom/gi,'nhóm'],[/bat quy tac/gi,'bất quy tắc'],[/du dinh/gi,'dự định'],[/loi moi/gi,'lời mời'],[/de nghi/gi,'đề nghị'],[/cam lam/gi,'cấm làm'],[/menh lenh/gi,'mệnh lệnh'],[/khiem nhuong ngu/gi,'khiêm nhường ngữ'],[/ton kinh ngu/gi,'tôn kính ngữ'],[/cach lam/gi,'cách làm'],[/muc dich/gi,'mục đích'],[/sau khi/gi,'sau khi'],[/co ve/gi,'có vẻ'],[/khong can/gi,'không cần'],[/dang lam/gi,'đang làm'],[/qua muc/gi,'quá mức'],[/de lam/gi,'dễ làm'],[/kho lam/gi,'khó làm']];return fixes.reduce((text,[pattern,replacement])=>text.replace(pattern,replacement),value)};
    const sections=chunks.filter(match=>/^\d+\./.test(match[1])).map((match,index)=>{
      const end=chunks[chunks.indexOf(match)+1]?.index ?? verbRulesText.length;
      const content=verbRulesText.slice(match.index,end).trim();
      const example=content.match(/([一-龯々ぁ-んァ-ン（）]+)\s*→\s*([一-龯々ぁ-んァ-ン（）]+)/);
      const preview=example?`${example[1]} → ${example[2]}`:'';
      return `<details class="minna-rule-catalog-item"><summary><span class="minna-rule-title">${escapeHTML(accentTitle(match[2]))}</span>${preview?`<span class="minna-rule-preview" lang="ja">${japaneseText(preview)}</span>`:''}</summary><div>${escapeHTML(content.slice(match[0].length).trim())}</div></details>`;
    }).join('');
    return `<details class="minna-verb-catalog"><summary>Tra cứu các thể và mẫu động từ trong tài liệu <span>${chunks.length} mục</span></summary><div class="minna-verb-catalog-tools"><label>Tìm thể hoặc mẫu <input type="search" data-verb-rule-search placeholder="Ví dụ: て形, khả năng, kính ngữ"></label><div class="minna-verb-catalog-list">${sections}</div></div></details>`;
  }
  function renderLessonContent() {
    if (!data) return;
    const root = $('#minnaLessonContent');
    if (!root) return;
    const lesson = currentLesson();
    if (!lesson) return;
    const completed = new Set(appState().completedLessons || []);
    const sourceLesson = textbook?.lessons?.find(item => item.lesson === lessonNumber);
    const sourceVocabulary = sourceLesson?.vocabulary || lesson.vocabulary;
    const sourceGrammar = sourceLesson?.grammar || lesson.grammar;
    const vocabulary = sourceVocabulary.filter(item => !vocabularyQuery || [item.japanese || item.word, item.reading, item.meaning_vi].some(value => String(value || '').toLocaleLowerCase('vi').includes(vocabularyQuery)));
    const learnedCount = sourceVocabulary.filter(item=>appState().vocabulary?.[`${lessonNumber}:${item.source_order}`]).length;
    root.innerHTML = `<header class="minna-lesson-heading"><div><span class="tag">${escapeHTML(lesson.book)} · ${escapeHTML(lesson.approx_jlpt)}</span><h2>Bài ${lesson.lesson}: ${escapeHTML(lesson.title_vi)}</h2></div><button class="${completed.has(lesson.lesson) ? 'secondary-btn' : 'primary-btn'}" id="minnaComplete" aria-pressed="${completed.has(lesson.lesson)}">${completed.has(lesson.lesson) ? '✓ Đã hoàn thành' : 'Đánh dấu hoàn thành'}</button></header>
      <div class="minna-content-tabs" role="tablist" aria-label="Nội dung bài học"><button role="tab" aria-selected="${activeContentTab==='vocabulary'}" data-content-tab="vocabulary">Từ vựng <span>${sourceVocabulary.length}</span></button><button role="tab" aria-selected="${activeContentTab==='grammar'}" data-content-tab="grammar">Ngữ pháp <span>${sourceGrammar.length}</span></button></div>
      <section class="minna-section" aria-labelledby="minnaVocabularyTitle"><div class="minna-section-heading"><div><span class="eyebrow">TỪ VỰNG</span><h3 id="minnaVocabularyTitle">T\u1eeb v\u1ef1ng</h3><p class="minna-vocab-progress" id="minnaVocabProgress"></p></div><label class="minna-search"><span class="sr-only">Tìm từ vựng</span><input id="minnaVocabularySearch" type="search" placeholder="Tìm Kanji, kana hoặc nghĩa tiếng Việt…" value="${escapeHTML(vocabularyQuery)}"></label></div><div class="minna-vocab-toolbar"><div class="minna-vocab-filters"><button class="active" data-vocab-filter="all">Tất cả <span>${sourceVocabulary.length}</span></button><button data-vocab-filter="unlearned">Chưa thuộc <span>${sourceVocabulary.length-learnedCount}</span></button><button data-vocab-filter="learned">Đã thuộc <span>${learnedCount}</span></button></div><div class="minna-vocab-view-switch"><button class="active" data-vocab-view="list">Danh sách</button><button data-vocab-view="flash">Flashcard</button></div></div><div class="minna-vocabulary-list" ${vocabViewMode==='flash'?'hidden':''}>${vocabulary.length ? vocabulary.map(item=>vocabularyCard(item,lessonNumber,exampleForVocabulary(item,lessonNumber))).join('') : '<p class="minna-empty">Không tìm thấy từ phù hợp.</p>'}</div><div class="minna-flash-view" ${vocabViewMode==='list'?'hidden':''}></div></section>
      <section class="minna-section minna-grammar-section"><div class="minna-grammar-list">${sourceGrammar.map((item,index)=>grammarCardHTML(item,index,lesson.grammar,lesson)).join('')}</div>${verbFormCatalogHTML()}</section>
      <section class="minna-section"><h3>Ví dụ <small>${lesson.examples.length}</small></h3><div class="minna-example-list">${lesson.examples.map(item => `<article class="minna-example-item" id="${escapeHTML(item.id)}"><div class="minna-example-japanese" lang="ja">${exampleText(item)}</div><p>${escapeHTML(item.meaning_vi)}</p></article>`).join('')}</div></section>
      <section class="minna-section"><div class="eyebrow">04 · IMPORTANT NOTES</div><h3>Lưu ý <small>${lesson.important_notes.length}</small></h3><ul class="minna-notes">${lesson.important_notes.map(note => `<li>${escapeHTML(note)}</li>`).join('')}</ul></section>
      <section class="minna-section"><div class="eyebrow">05 · PRACTICE</div><h3>Luyện tập <small>${lesson.practice.length}</small></h3><div class="minna-practice-list">${lesson.practice.map(item => `<article class="minna-practice-item"><span class="minna-item-id">${escapeHTML(item.id)} · ${escapeHTML(item.type)}</span><p>${escapeHTML(item.question_vi)}</p><details><summary>Hiện đáp án</summary><div class="minna-answer">${item.answer_japanese ? `<p lang="ja">${japaneseText(item.answer_japanese)}</p>` : ''}${item.answer_kana ? `<p lang="ja">${japaneseText(item.answer_kana)}</p>` : ''}${item.answer_vi ? `<p>${escapeHTML(item.answer_vi)}</p>` : ''}</div></details></article>`).join('')}</div></section>
      <nav class="minna-next-prev" aria-label="Điều hướng bài học"><button class="secondary-btn" data-minna-prev ${lesson.lesson === 1 ? 'disabled' : ''}>← Bài trước</button><span>Bài ${lesson.lesson} / 50</span><button class="primary-btn" data-minna-next ${lesson.lesson === 50 ? 'disabled' : ''}>Bài tiếp theo →</button></nav>`;
    $('#minnaVocabularySearch', root).addEventListener('input', event => {
      vocabularyQuery = event.target.value.trim().toLocaleLowerCase('vi');
      const list = $('.minna-vocabulary-list', root);
      const filtered = sourceVocabulary.filter(item => !vocabularyQuery || [item.japanese || item.word,item.reading,item.meaning_vi].some(value => String(value || '').toLocaleLowerCase('vi').includes(vocabularyQuery)));
      list.innerHTML = filtered.length ? filtered.map(item=>vocabularyCard(item,lessonNumber,exampleForVocabulary(item,lessonNumber))).join('') : '<p class="minna-empty">Không tìm thấy từ phù hợp.</p>';
    });
    const ruleSearch=$('[data-verb-rule-search]',root);
    ruleSearch?.addEventListener('input',()=>{const query=ruleSearch.value.trim().toLocaleLowerCase('vi');root.querySelectorAll('.minna-rule-catalog-item').forEach(card=>{card.hidden=query&&!card.textContent.toLocaleLowerCase('vi').includes(query);});});
    const list = $('.minna-vocabulary-list',root);
    list.onclick = event => {
      const button = event.target.closest('[data-vocab-learned]');
      if (!button) return;
      const state = appState(); state.vocabulary ||= {};
      const key = button.dataset.vocabLearned;
      state.vocabulary[key] = !state.vocabulary[key]; saveProgress();
      const card = button.closest('.minna-vocab-item');
      const learned = state.vocabulary[key];
      card.dataset.learned = String(learned);
      card.querySelector('.minna-vocab-status')?.classList.toggle('learned', learned);
      card.querySelector('.minna-vocab-status').textContent = learned ? 'Đã thuộc' : 'Chưa thuộc';
      button.classList.toggle('learned', learned);
      button.textContent = learned ? '✓ Đã thuộc' : 'Đánh dấu đã thuộc';
      const count = sourceVocabulary.filter(item => state.vocabulary[`${lessonNumber}:${item.source_order}`]).length;
      $('#minnaVocabProgress').textContent = `${count} / ${sourceVocabulary.length} từ đã thuộc`;
      const filters = root.querySelectorAll('[data-vocab-filter]');
      filters.forEach(filter => {
        if (filter.dataset.vocabFilter === 'learned') filter.querySelector('span').textContent = count;
        if (filter.dataset.vocabFilter === 'unlearned') filter.querySelector('span').textContent = sourceVocabulary.length - count;
      });
      const activeFilter = $('.minna-vocab-filters button.active', root)?.dataset.vocabFilter;
      if (activeFilter === 'learned' && !learned || activeFilter === 'unlearned' && learned) card.hidden = true;
    };
    root.querySelectorAll('[data-vocab-filter]').forEach(button=>button.onclick=()=>{root.querySelectorAll('[data-vocab-filter]').forEach(b=>b.classList.toggle('active',b===button));const filter=button.dataset.vocabFilter;root.querySelectorAll('.minna-vocab-item').forEach(card=>{const learned=card.dataset.learned==='true';card.hidden=filter==='learned'&&!learned||filter==='unlearned'&&learned;});});
    root.querySelectorAll('[data-vocab-view]').forEach(button=>button.onclick=()=>{vocabViewMode=button.dataset.vocabView;root.querySelectorAll('[data-vocab-view]').forEach(b=>b.classList.toggle('active',b===button));list.hidden=vocabViewMode==='flash';const flash=$('.minna-flash-view',root);flash.hidden=vocabViewMode==='list';if(vocabViewMode==='flash'){flashOrder=sourceVocabulary.filter(item=>!vocabularyQuery||[item.japanese,item.meaning_vi].some(v=>String(v||'').toLocaleLowerCase('vi').includes(vocabularyQuery)));flashIndex=0;renderFlashcard(flash,flashOrder,lessonNumber);}});
    $('#minnaVocabProgress').textContent=`${learnedCount} / ${sourceVocabulary.length} từ đã thuộc`;
    const contentSections = [...root.querySelectorAll('.minna-lesson-content > .minna-section')];
    root.querySelectorAll('[data-content-tab]').forEach(tab => tab.addEventListener('click', () => {
      activeContentTab = tab.dataset.contentTab;
      try { sessionStorage.setItem('minnaLearning.activeTab', activeContentTab); } catch {}
      root.querySelectorAll('[data-content-tab]').forEach(item => item.setAttribute('aria-selected', String(item === tab)));
      contentSections.forEach((section, index) => { section.hidden = !(activeContentTab === 'vocabulary' ? index === 0 : index === 1); });
    }));
    contentSections.forEach((section, index) => { section.hidden = !(activeContentTab === 'vocabulary' ? index === 0 : index === 1); });
    root.querySelectorAll('.minna-vocab-item').forEach((card, index) => { card.tabIndex = 0; card.dataset.index = index; });
    $('#minnaComplete', root).addEventListener('click', () => {
      const state = appState();
      const set = new Set(state.completedLessons || []);
      if (set.has(lesson.lesson)) set.delete(lesson.lesson); else set.add(lesson.lesson);
      state.completedLessons = [...set].sort((a,b) => a-b);
      saveProgress();
      const button = $('#minnaComplete', root);
      const isComplete = set.has(lesson.lesson);
      button.className = isComplete ? 'secondary-btn' : 'primary-btn';
      button.setAttribute('aria-pressed', String(isComplete));
      button.textContent = isComplete ? '✓ Đã hoàn thành' : 'Đánh dấu hoàn thành';
      const navLink = $(`[data-minna-lesson="${lesson.lesson}"]`);
      const small = navLink?.querySelector('small');
      if (small) small.textContent = `${lesson.approx_jlpt} · ${isComplete ? 'Đã hoàn thành' : lesson.book === 'Minna no Nihongo I' ? 'Quyển I' : 'Quyển II'}`;
    });
    $('[data-minna-prev]', root).addEventListener('click', () => { if (lesson.lesson > 1) selectLesson(lesson.lesson - 1); });
    $('[data-minna-next]', root).addEventListener('click', () => { if (lesson.lesson < 50) selectLesson(lesson.lesson + 1); });
    root.querySelectorAll('.minna-example-link').forEach(link => link.addEventListener('click', event => {
      const target = $(link.getAttribute('href'), root);
      if (target) { event.preventDefault(); target.scrollIntoView({behavior:'smooth',block:'center'}); target.focus({preventScroll:true}); }
    }));
  }
  function vocabularyCard(item, lessonNo, example) {
    const word = item.japanese || item.word;
    const key=`${lessonNo}:${item.source_order}`, learned=Boolean(appState().vocabulary?.[key]);
    const exampleRow=example?.item;
    const sentence=exampleRow?(exampleRow.segments?exampleText(exampleRow):escapeHTML(exampleRow.japanese)):'';
    return `<article class="minna-vocab-item" data-learned="${learned}"><div class="minna-vocab-top"><span class="minna-vocab-status ${learned?'learned':''}">${learned?'Đã thuộc':'Chưa thuộc'}</span></div><div class="minna-word-line"><div class="minna-japanese" lang="ja">${item.reading ? ruby(word,item.reading) : (window.JapaneseFurigana?.isReady() && showFurigana ? window.JapaneseFurigana.render(word, { enabled: true }) : escapeHTML(word))}</div><button class="minna-audio-button" data-audio-id="word-${key}" data-audio-text="${escapeHTML(vocabularyAudioText(word))}" aria-label="Nghe phát âm từ ${escapeHTML(word)}" title="Nghe phát âm">🔊</button></div><div class="minna-vocab-meaning">${escapeHTML(item.meaning_vi)}</div>${item.reading ? `<details class="minna-reading"><summary>Cách đọc</summary><span lang="ja">${escapeHTML(item.reading)}</span></details>` : ''}${exampleRow ? `<div class="minna-vocab-example"><span>${escapeHTML(example.label)} · Bài ${exampleRow.lesson}</span><div class="minna-example-line"><p lang="ja">${sentence}</p><button class="minna-audio-button" data-audio-id="example-${key}" data-audio-text="${escapeHTML(exampleRow.japanese)}" aria-label="Nghe câu ví dụ tiếng Nhật">🔊</button></div><small>${escapeHTML(exampleRow.meaning_vi)}</small></div>` : ''}<button class="minna-learn-button ${learned?'learned':''}" data-vocab-learned="${key}">${learned?'✓ Đã thuộc':'Đánh dấu đã thuộc'}</button></article>`;
  }
  function renderFlashcard(host, items, lessonNo) {
    if (!items.length) { host.innerHTML='<p class="minna-empty">Không có từ vựng phù hợp để học.</p>'; return; }
    const item=items[flashIndex], key=`${lessonNo}:${item.source_order}`, learned=Boolean(appState().vocabulary?.[key]);
    host.innerHTML=`<div class="minna-flash-counter">Thẻ ${flashIndex+1} / ${items.length}<button id="minnaShuffle">⤨ Trộn thẻ</button></div><div class="minna-flash-card" id="minnaFlashCard" role="button" tabindex="0" aria-label="Lật flashcard"><span class="minna-flash-front"><small>TIẾNG NHẬT</small><strong lang="ja">${japaneseText(item.japanese)}</strong><button class="minna-audio-button" data-audio-text="${escapeHTML(vocabularyAudioText(item.japanese))}" aria-label="Nghe phát âm">🔊</button><em>Chạm để xem nghĩa</em></span><span class="minna-flash-back"><small>NGHĨA TIẾNG VIỆT</small><strong>${escapeHTML(item.meaning_vi)}</strong></span></div><div class="minna-flash-actions"><button class="secondary-btn" id="minnaFlashPrev">← Trước</button><button class="minna-learn-button ${learned?'learned':''}" id="minnaFlashLearn">${learned?'✓ Đã thuộc':'Đánh dấu đã thuộc'}</button><button class="primary-btn" id="minnaFlashNext">Tiếp theo →</button></div>`;
    $('#minnaFlashCard',host).onclick=event=>{if(!event.target.closest('[data-audio-text]'))host.classList.toggle('flipped');};
    $('#minnaFlashPrev',host).onclick=()=>{flashIndex=(flashIndex-1+items.length)%items.length;renderFlashcard(host,items,lessonNo);};
    $('#minnaFlashNext',host).onclick=()=>{flashIndex=(flashIndex+1)%items.length;renderFlashcard(host,items,lessonNo);};
    $('#minnaShuffle',host).onclick=()=>{items.sort(()=>Math.random()-.5);flashIndex=0;renderFlashcard(host,items,lessonNo);};
    $('#minnaFlashLearn',host).onclick=()=>{const state=appState();state.vocabulary ||= {};state.vocabulary[key]=!state.vocabulary[key];saveProgress();renderFlashcard(host,items,lessonNo);};
  }

  async function ensureAssessmentBank() {
    if (assessmentBank) return assessmentBank;
    const response = await fetch(ASSESSMENT_BANK_URL, {cache:'no-cache'});
    if (!response.ok) throw new Error('Không tải được ngân hàng đề Minna. Hãy tải lại trang hoặc kiểm tra thư mục data.');
    assessmentBank = await response.json();
    return assessmentBank;
  }
  function openTest() {
    const panel = $('#minnaQuizPanel');
    if (!panel) return;
    panel.hidden = false;
    panel.classList.remove('hidden');
    $('#quizTrackSwitch')?.classList.remove('hidden');
    sessionStorage.setItem('minnaLearning.activePanel', 'test');
    window.KanjiMichiApp?.showView('quiz');
    $('#assessmentHome')?.classList.add('hidden');
    $('#assessmentRunner')?.classList.add('hidden');
    $('#assessmentResult')?.classList.add('hidden');
    $('#quizTrackMinna')?.classList.add('active');
    $('#quizTrackKanji')?.classList.remove('active');
    panel.innerHTML = '<div class="minna-bank-loading"><span class="loader-dot"></span><strong>Đang nạp ngân hàng đề Minna…</strong></div>';
    ensureAssessmentBank().then(bank => renderTestSetup(bank)).catch(error => {
      panel.innerHTML = `<div class="minna-bank-error"><strong>Không mở được bài kiểm tra</strong><p>${escapeHTML(error.message)}</p><button class="secondary-btn" id="minnaBankRetry">Thử tải lại</button></div>`;
      $('#minnaBankRetry')?.addEventListener('click', () => { assessmentBank = null; openTest(); });
    });
  }
  function lessonCheckbox(number, checked) {
    const item = data.lessons[number-1];
    const total = assessmentBank?.lessons?.[number-1]?.total || 20;
    return `<label class="minna-check-lesson"><input type="checkbox" name="minna-lesson" value="${number}" ${checked?'checked':''}><span>Bài ${number}</span><small>${escapeHTML(item.title_vi || `Bài ${number}`)}</small><em>${total} câu</em></label>`;
  }
  function renderTestSetup(bank) {
    const panel = $('#minnaQuizPanel');
    if (!panel) return;
    const selected = new Set([lessonNumber]);
    const saved = appState().testSession;
    const resumable = saved?.status === 'in_progress' && Array.isArray(saved.questionIds) && saved.questionIds.length;
    const meta = bank.metadata || {};
    panel.innerHTML = `
      <div class="minna-test-head minna-test-heading">
        <div><span class="eyebrow">MINNA · JLPT STYLE</span><h2>Trung tâm kiểm tra</h2><p>Ngân hàng riêng cho từng bài. Đề được rút không lặp câu, có nhiều dạng bài từ nhận diện đến vận dụng.</p></div>
        <button class="secondary-btn" id="minnaBackToLesson">← Chọn hệ thống kiểm tra</button>
      </div>
      <div class="minna-bank-stats">
        <div><strong>${Number(meta.total_questions || 1000).toLocaleString('vi-VN')}</strong><span>Câu hỏi</span></div>
        <div><strong>${meta.lesson_count || 50}</strong><span>Bài học</span></div>
        <div><strong>${meta.questions_per_lesson || 20}</strong><span>Câu / bài</span></div>
        <div><strong>${meta.question_type_count || 11}</strong><span>Dạng câu hỏi</span></div>
      </div>
      ${resumable ? `<div class="minna-resume-card"><div><strong>Bạn có bài đang làm dở</strong><small>${saved.questionIds.length} câu · ${saved.lessons.map(n=>`Bài ${n}`).join(', ')} · đã trả lời ${Object.keys(saved.answers||{}).length} câu</small></div><button class="primary-btn" id="minnaResumeQuiz">Tiếp tục làm bài</button><button class="text-btn" id="minnaDiscardQuiz">Bỏ bài dở</button></div>` : ''}
      <div class="minna-setup-grid">
        <section class="minna-setup-card">
          <div class="minna-section-heading"><span>01</span><div><h3>Chọn bài học</h3><p>Mỗi bài có bộ 20 câu riêng; có thể chọn nhiều bài để thi tổng hợp.</p></div></div>
          <div class="minna-picker-toolbar"><div class="minna-select-actions"><button class="text-btn" id="minnaSelectAll">Chọn 50 bài</button><button class="text-btn" id="minnaSelectNone">Bỏ chọn</button><button class="text-btn" id="minnaSelectBook1">Quyển I</button><button class="text-btn" id="minnaSelectBook2">Quyển II</button></div><span id="minnaSelectedCount">1 bài · 20 câu</span></div>
          <label class="minna-lesson-search"><span>⌕</span><input id="minnaLessonSearch" type="search" placeholder="Tìm tên bài hoặc số bài…"></label>
          <div class="minna-lesson-picker">
            <fieldset><legend>Minna no Nihongo I · Bài 1–25</legend>${Array.from({length:25},(_,i)=>lessonCheckbox(i+1,selected.has(i+1))).join('')}</fieldset>
            <fieldset><legend>Minna no Nihongo II · Bài 26–50</legend>${Array.from({length:25},(_,i)=>lessonCheckbox(i+26,selected.has(i+26))).join('')}</fieldset>
          </div>
        </section>
        <section class="minna-setup-card">
          <div class="minna-section-heading"><span>02</span><div><h3>Cấu hình đề</h3><p>Độ khó và thời gian ảnh hưởng trực tiếp đến cách rút câu.</p></div></div>
          <label class="minna-config-field"><span>Số câu cho mỗi bài</span><select id="minnaQuizCount"><option value="20" selected>20 câu · đề đầy đủ</option><option value="10">10 câu · kiểm tra nhanh</option></select></label>
          <label class="minna-config-field"><span>Mức độ</span><select id="minnaQuizDifficulty"><option value="all">Tất cả mức độ</option><option value="basic">Ưu tiên cơ bản · 1–2</option><option value="standard">Ưu tiên trung bình · 3</option><option value="hard">Ưu tiên khó · 4–5</option></select></label>
          <label class="minna-config-field"><span>Chế độ làm bài</span><select id="minnaQuizMode"><option value="exam" selected>Thi thử JLPT · ẩn đáp án đến khi nộp</option><option value="practice">Luyện tập · phản hồi từng câu</option></select></label>
          <label class="minna-config-field"><span>Giới hạn thời gian</span><select id="minnaQuizMinutes"><option value="0">Không giới hạn</option><option value="20">20 phút / bài được chọn</option><option value="30">30 phút / bài được chọn</option><option value="45">45 phút / bài được chọn</option></select></label>
          <div class="minna-type-summary"><strong>${meta.question_type_count || 11} dạng câu hỏi trong ngân hàng</strong><div><span>Đọc Kanji</span><span>Chọn Kanji</span><span>Từ theo ngữ cảnh</span><span>Đồng nghĩa</span><span>Cách dùng</span><span>Ngữ pháp câu</span><span>Đọc hiểu câu</span><span>Chọn từ</span><span>Dịch tình huống</span><span>Chức năng ngữ pháp</span><span>Sắp xếp câu</span></div></div>
          <div class="minna-difficulty-note"><strong>Độ khó được phân tầng 1–5.</strong><p>Mức chọn là ưu tiên khi rút câu; hệ thống bổ sung câu ở mức khác nếu cần để đủ 20 câu mỗi bài. Đáp án nhiễu ưu tiên cùng dải JLPT.</p></div>
          <button class="primary-btn minna-create-test" id="minnaStartQuiz">Tạo đề kiểm tra <span>→</span></button>
          <div id="minnaSetupError" role="status" aria-live="polite"></div>
        </section>
      </div>
      <div class="minna-test-footnote">Cấu trúc tham khảo các nhóm câu hỏi JLPT; nội dung câu hỏi được biên soạn mới từ dữ liệu Minna có trong ứng dụng, không sao chép đề thi chính thức.</div>
      <div id="minnaQuizRun"></div>`;
    const checkboxQuery = () => [...panel.querySelectorAll('[name="minna-lesson"]')];
    const updateSelected = () => {
      const n = checkboxQuery().filter(input => input.checked).length;
      const per = Number($('#minnaQuizCount',panel)?.value || 20);
      $('#minnaSelectedCount',panel).textContent = `${n} bài · ${n*per} câu`;
    };
    $('#minnaBackToLesson',panel).onclick = () => window.KanjiMichiAssessment?.showKanjiHome();
    $('#minnaSelectAll',panel).onclick = () => { checkboxQuery().forEach(input=>input.checked=true); updateSelected(); };
    $('#minnaSelectNone',panel).onclick = () => { checkboxQuery().forEach(input=>input.checked=false); updateSelected(); };
    $('#minnaSelectBook1',panel).onclick = () => { checkboxQuery().forEach(input=>input.checked=Number(input.value)<=25); updateSelected(); };
    $('#minnaSelectBook2',panel).onclick = () => { checkboxQuery().forEach(input=>input.checked=Number(input.value)>=26); updateSelected(); };
    panel.querySelectorAll('[name="minna-lesson"]').forEach(input=>input.addEventListener('change',updateSelected));
    $('#minnaQuizCount',panel).addEventListener('change',updateSelected);
    $('#minnaLessonSearch',panel).addEventListener('input',event=>{
      const term=event.target.value.trim().toLocaleLowerCase('vi');
      panel.querySelectorAll('.minna-check-lesson').forEach(label=>{label.hidden=!!term&&!label.textContent.toLocaleLowerCase('vi').includes(term);});
    });
    $('#minnaStartQuiz',panel).onclick = startQuiz;
    if (resumable) {
      $('#minnaResumeQuiz',panel).onclick = () => resumeMinnaQuiz(bank);
      $('#minnaDiscardQuiz',panel).onclick = () => { if(confirm('Xóa bài đang làm dở?')) { delete appState().testSession; saveProgress(); renderTestSetup(bank); } };
    }
    updateSelected();
  }
  function shuffled(items) {
    const result=[...items];
    for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
    return result;
  }
  function difficultyMatches(question, filter) {
    if(filter==='basic') return question.difficulty<=2;
    if(filter==='standard') return question.difficulty===3;
    if(filter==='hard') return question.difficulty>=4;
    return true;
  }
  function startQuiz() {
    const bank=assessmentBank;
    const numbers = [...document.querySelectorAll('#minnaQuizPanel [name="minna-lesson"]:checked')].map(input => Number(input.value)).sort((a,b)=>a-b);
    const error=$('#minnaSetupError');
    if (!numbers.length) { error.textContent='Hãy chọn ít nhất một bài học.'; return; }
    const perLesson=Number($('#minnaQuizCount').value||20), difficulty=$('#minnaQuizDifficulty').value;
    const recent=new Set((appState().recentAssessmentQuestions||[]).slice(0,180));
    const chosen=[]; const shortages=[];
    numbers.forEach(number=>{
      const lesson=bank.lessons.find(row=>row.lesson===number);
      const full=lesson?.questions||[];
      const preferred=shuffled(full.filter(q=>difficultyMatches(q,difficulty)&&!recent.has(q.id)));
      const chosenIds=new Set(preferred.slice(0,perLesson).map(q=>q.id));
      const fallback=shuffled(full.filter(q=>!chosenIds.has(q.id)&&!preferred.slice(0,perLesson).some(p=>p.id===q.id)));
      const candidates=[...preferred.slice(0,perLesson),...fallback];
      const distinct=candidates.filter((q,i,arr)=>arr.findIndex(x=>x.id===q.id)===i);
      if(distinct.length<perLesson){shortages.push(`Bài ${number}: ${distinct.length}/${perLesson}`);}
      distinct.slice(0,perLesson).forEach(q=>chosen.push({...q,selected:null,flagged:false}));
    });
    if (shortages.length) { error.textContent=`Không đủ câu ở bộ lọc hiện tại (${shortages.join('; ')}). Hãy đổi mức độ hoặc giảm số câu.`; return; }
    const mode=$('#minnaQuizMode').value, minutes=Number($('#minnaQuizMinutes').value||0);
    if(difficulty!=='all')error.textContent=`Đã ưu tiên mức độ đã chọn; hệ thống có thể phối thêm mức khác để đủ ${perLesson} câu/bài.`;
    const questions=chosen.length>perLesson?shuffled(chosen):chosen;
    const session={
      id:`minna-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
      questionIds:questions.map(q=>q.id),lessons:numbers,perLesson,difficulty,mode,
      answers:{},flags:{},index:0,status:'in_progress',createdAt:Date.now(),startedAt:Date.now(),
      durationSeconds:minutes?minutes*60:null,deadlineAt:minutes?Date.now()+minutes*60000:null
    };
    appState().testSession=session;
    appState().testRunSnapshot=questions;
    saveProgress();
    quiz={session,questions,bank};
    renderQuizQuestion(0);
  }
  function resumeMinnaQuiz(bank=assessmentBank) {
    const session=appState().testSession;
    if(!session||session.status!=='in_progress') return;
    const savedSnapshot=appState().testRunSnapshot;
    const all=(bank.lessons||[]).flatMap(lesson=>lesson.questions||[]);
    const byId=new Map(all.map(question=>[question.id,question]));
    const snapshotById=new Map((Array.isArray(savedSnapshot)?savedSnapshot:[]).map(question=>[question.id,question]));
    let questions=(session.questionIds||[]).map(id=>snapshotById.get(id)||byId.get(id)).filter(Boolean).map(q=>({...q,selected:session.answers?.[q.id]??null,flagged:Boolean(session.flags?.[q.id])}));
    if(!questions.length){delete appState().testSession;saveProgress();openTest();return;}
    quiz={session,questions,bank};
    renderQuizQuestion(Math.min(session.index||0,questions.length-1));
  }
  function saveMinnaQuiz() {
    if(!quiz) return;
    const s=quiz.session;
    s.index=quiz.index;
    s.answers=Object.fromEntries(quiz.questions.filter(q=>q.selected!==null).map(q=>[q.id,q.selected]));
    s.flags=Object.fromEntries(quiz.questions.filter(q=>q.flagged).map(q=>[q.id,true]));
    s.updatedAt=Date.now();
    appState().testSession=s;
    saveProgress();
  }
  function questionTypeLabel(type) {
    return ({kanji_reading:'Đọc Kanji',orthography:'Chọn cách viết',contextual_expression:'Từ theo ngữ cảnh',paraphrase:'Từ gần nghĩa',usage:'Cách dùng',sentential_grammar:'Ngữ pháp câu',short_sentence_comprehension:'Đọc hiểu câu',vocabulary_selection:'Chọn từ vựng',translation_application:'Dịch tình huống',grammar_explanation:'Chức năng ngữ pháp',sentence_ordering:'Sắp xếp câu'})[type]||type;
  }
  function renderQuizQuestion(index) {
    if(!quiz) return;
    document.removeEventListener('keydown', handleMinnaQuizKeys);
    document.addEventListener('keydown', handleMinnaQuizKeys);
    const host=$('#minnaQuizRun');
    const s=quiz.session;
    quiz.index=Math.max(0,Math.min(index,quiz.questions.length-1));
    s.index=quiz.index;
    const q=quiz.questions[quiz.index];
    const answered=quiz.questions.filter(item=>item.selected!==null).length;
    const percent=Math.round(answered/quiz.questions.length*100);
    const remain=s.deadlineAt?Math.max(0,Math.ceil((s.deadlineAt-Date.now())/1000)):null;
    const timeText=remain===null?'Không giới hạn':`${String(Math.floor(remain/60)).padStart(2,'0')}:${String(remain%60).padStart(2,'0')}`;
    host.innerHTML=`
      <div class="minna-exam-shell">
        <div class="minna-exam-topbar"><button class="secondary-btn" id="minnaExitQuiz">← Lưu và thoát</button><div class="minna-exam-context"><strong>${s.mode==='exam'?'THI THỬ JLPT':'LUYỆN TẬP'}</strong><span>${s.lessons.length===1?`Bài ${s.lessons[0]}`:`${s.lessons.length} bài học`}</span></div><div class="minna-exam-timer ${remain!==null&&remain<300?'is-warning':''}"><span>THỜI GIAN</span><strong>${timeText}</strong></div></div>
        <div class="minna-exam-progress"><div><span>Tiến độ làm bài</span><strong>${quiz.index+1} / ${quiz.questions.length}</strong></div><div class="minna-progress-track"><span style="width:${(quiz.index+1)/quiz.questions.length*100}%"></span></div></div>
        <div class="minna-exam-layout">
          <main class="minna-exam-main">
            <div class="minna-question-kicker"><span>CÂU ${String(quiz.index+1).padStart(2,'0')}</span><span>BÀI ${q.lesson}</span><span>${questionTypeLabel(q.questionType)}</span><span class="minna-level-pill">${q.jlptLevel} · ĐỘ KHÓ ${q.difficulty}/5</span></div>
            <div class="minna-question-card"><p class="minna-question-prompt">${japaneseText(q.prompt, !['kanji_reading','orthography'].includes(q.questionType))}</p>${q.stimulus?`<div class="minna-question-stimulus" lang="ja">${japaneseText(q.stimulus, !['kanji_reading','orthography'].includes(q.questionType))}</div>`:''}
              <div class="minna-answer-grid">${q.options.map((option,i)=>`<button type="button" class="minna-answer-choice ${q.selected===i?'is-selected':''}" data-answer="${i}" aria-pressed="${q.selected===i}"><span>${String.fromCharCode(65+i)}</span><strong>${japaneseText(option, !['kanji_reading','orthography'].includes(q.questionType))}</strong></button>`).join('')}</div>
              ${s.mode==='practice'&&q.selected!==null?`<div class="minna-live-feedback ${q.options[q.selected]===q.answer?'is-correct':'is-wrong'}"><strong>${q.options[q.selected]===q.answer?'Chính xác':'Chưa đúng'}</strong><span>Đáp án: ${japaneseText(q.answer)}</span><p>${japaneseText(q.explanation||'')}</p></div>`:''}
            </div>
            <div class="minna-exam-actions"><button class="secondary-btn" id="minnaPrevQuestion" ${quiz.index===0?'disabled':''}>← Câu trước</button><button class="minna-flag-btn ${q.flagged?'is-flagged':''}" id="minnaFlagQuestion">${q.flagged?'★ Đã đánh dấu':'☆ Đánh dấu xem lại'}</button>${quiz.index===quiz.questions.length-1?'<button class="primary-btn" id="minnaSubmitQuiz">Nộp bài</button>':'<button class="primary-btn" id="minnaNextQuestion">Câu tiếp theo →</button>'}</div>
          </main>
          <aside class="minna-exam-sidebar"><div class="minna-answer-progress"><div><strong>${answered}</strong><span>đã trả lời</span></div><div><strong>${quiz.questions.length-answered}</strong><span>còn trống</span></div></div><div class="minna-question-nav-title"><strong>Danh sách câu hỏi</strong><small>Chọn số câu để di chuyển · 1–4: chọn đáp án · ←/→: chuyển câu · S: đánh dấu</small></div><div class="minna-question-nav">${quiz.questions.map((item,i)=>`<button type="button" class="${i===quiz.index?'is-current ':''}${item.selected!==null?'is-answered ':''}${item.flagged?'is-flagged':''}" data-jump="${i}" aria-label="Câu ${i+1}${item.selected!==null?', đã trả lời':''}${item.flagged?', đánh dấu xem lại':''}">${i+1}</button>`).join('')}</div><div class="minna-nav-legend"><span><i class="answered"></i>Đã trả lời</span><span><i class="flagged"></i>Đánh dấu</span></div><button class="secondary-btn minna-submit-wide" id="minnaSubmitQuizSide">Nộp bài kiểm tra</button></aside>
        </div>
      </div>`;
    host.querySelectorAll('[data-answer]').forEach(button=>button.onclick=()=>selectMinnaAnswer(Number(button.dataset.answer)));
    host.querySelectorAll('[data-jump]').forEach(button=>button.onclick=()=>{saveMinnaQuiz();renderQuizQuestion(Number(button.dataset.jump));});
    $('#minnaPrevQuestion').onclick=()=>{if(quiz.index>0){saveMinnaQuiz();renderQuizQuestion(quiz.index-1);}};
    $('#minnaNextQuestion')?.addEventListener('click',()=>{saveMinnaQuiz();renderQuizQuestion(quiz.index+1);});
    $('#minnaFlagQuestion').onclick=()=>{q.flagged=!q.flagged;saveMinnaQuiz();renderQuizQuestion(quiz.index);};
    $('#minnaSubmitQuiz')?.addEventListener('click',confirmMinnaSubmit);
    $('#minnaSubmitQuizSide').onclick=confirmMinnaSubmit;
    $('#minnaExitQuiz').onclick=()=>{saveMinnaQuiz();quiz=null;openTest();};
    if(quiz.timer) clearInterval(quiz.timer);
    quiz.timer=setInterval(()=>{
      if(!quiz?.session.deadlineAt) return;
      const left=quiz.session.deadlineAt-Date.now();
      const totalSeconds=Math.max(0,Math.floor(left/1000));
      const timer=$('.minna-exam-timer strong',host);
      if(timer)timer.textContent=`${String(Math.floor(totalSeconds/60)).padStart(2,'0')}:${String(totalSeconds%60).padStart(2,'0')}`;
      if(left<=0){clearInterval(quiz.timer);finishMinnaQuiz(true);}
    },1000);
    saveMinnaQuiz();
  }
  function handleMinnaQuizKeys(event) {
    if(!quiz) return;
    if(event.target?.matches('input,textarea,select,[contenteditable="true"]')) return;
    if(['1','2','3','4'].includes(event.key)){event.preventDefault();selectMinnaAnswer(Number(event.key)-1);return;}
    if(event.key==='ArrowLeft'&&quiz.index>0){event.preventDefault();saveMinnaQuiz();renderQuizQuestion(quiz.index-1);return;}
    if(event.key==='ArrowRight'&&quiz.index<quiz.questions.length-1){event.preventDefault();saveMinnaQuiz();renderQuizQuestion(quiz.index+1);return;}
    if(event.key.toLowerCase()==='s'){event.preventDefault();const q=quiz.questions[quiz.index];q.flagged=!q.flagged;saveMinnaQuiz();renderQuizQuestion(quiz.index);}
  }
  function selectMinnaAnswer(index) {
    const q=quiz?.questions[quiz.index]; if(!q)return;
    q.selected=index;
    saveMinnaQuiz();
    renderQuizQuestion(quiz.index);
  }
  function confirmMinnaSubmit() {
    const unanswered=quiz.questions.filter(q=>q.selected===null).length;
    const message=unanswered?`Còn ${unanswered} câu chưa trả lời. Bạn vẫn muốn nộp bài?`:'Bạn chắc chắn muốn nộp bài và xem kết quả?';
    if(confirm(message))finishMinnaQuiz(false);
  }
  function finishMinnaQuiz(autoSubmitted=false) {
    if(!quiz)return;
    document.removeEventListener('keydown', handleMinnaQuizKeys);
    if(quiz.timer)clearInterval(quiz.timer);
    const session=quiz.session, questions=quiz.questions;
    const answered=questions.filter(q=>q.selected!==null);
    const correct=answered.filter(q=>q.options[q.selected]===q.answer);
    const wrong=answered.filter(q=>q.options[q.selected]!==q.answer);
    const unanswered=questions.filter(q=>q.selected===null);
    const result={id:session.id,at:Date.now(),lessons:session.lessons,mode:session.mode,total:questions.length,correct:correct.length,wrong:wrong.length,unanswered:unanswered.length,accuracy:questions.length?correct.length/questions.length:0,autoSubmitted,byType:{},questions:questions.map(q=>({id:q.id,lesson:q.lesson,type:q.questionType,prompt:q.prompt,stimulus:q.stimulus,options:q.options,answer:q.answer,selected:q.selected,correct:q.selected!==null&&q.options[q.selected]===q.answer,explanation:q.explanation,difficulty:q.difficulty}))};
    questions.forEach(q=>{const key=q.questionType;result.byType[key]||={total:0,correct:0};result.byType[key].total++;if(q.selected!==null&&q.options[q.selected]===q.answer)result.byType[key].correct++;});
    const state=appState();state.testHistory||=[];state.testHistory.unshift(result);state.testHistory=state.testHistory.slice(0,50);
    state.recentAssessmentQuestions||=[];state.recentAssessmentQuestions=questions.map(q=>q.id).concat(state.recentAssessmentQuestions).filter((id,i,a)=>a.indexOf(id)===i).slice(0,180);
    state.lastQuiz={score:correct.length,total:questions.length,lessons:session.lessons,at:Date.now()};
    delete state.testSession;delete state.testRunSnapshot;saveProgress();
    quiz=null;
    renderMinnaResult(result);
  }
  function renderMinnaResult(result) {
    document.removeEventListener('keydown', handleMinnaQuizKeys);
    if(quiz?.timer)clearInterval(quiz.timer);
    const host=$('#minnaQuizRun');
    const pct=Math.round(result.accuracy*100);
    const scoreLabel=pct>=90?'Xuất sắc':pct>=75?'Tốt':pct>=60?'Đạt':'Cần ôn tập';
    host.innerHTML=`
      <section class="minna-result-shell">
        <div class="minna-result-hero"><span class="eyebrow">${result.autoSubmitted?'HẾT GIỜ · ĐÃ TỰ ĐỘNG NỘP':'ĐÃ HOÀN THÀNH BÀI KIỂM TRA'}</span><div class="minna-result-score"><strong>${result.correct}</strong><span>/ ${result.total}</span></div><h2>${scoreLabel}</h2><p>${pct}% chính xác · ${result.lessons.length===1?`Bài ${result.lessons[0]}`:`${result.lessons.length} bài đã chọn`}</p><div class="minna-result-metrics"><div><strong>${result.correct}</strong><span>Đúng</span></div><div><strong>${result.wrong}</strong><span>Sai</span></div><div><strong>${result.unanswered}</strong><span>Bỏ trống</span></div></div></div>
        <div class="minna-result-body"><section><h3>Hiệu suất theo dạng câu</h3><div class="minna-result-type-grid">${Object.entries(result.byType).map(([key,value])=>`<article><span>${questionTypeLabel(key)}</span><strong>${value.correct}/${value.total}</strong><div><i style="width:${value.total?value.correct/value.total*100:0}%"></i></div></article>`).join('')}</div></section>
        <section class="minna-result-review"><div class="minna-section-heading"><span>↺</span><div><h3>Đối chiếu đáp án</h3><p>Xem lại từng câu, đáp án đã chọn và lời giải.</p></div></div><div class="minna-review-filter"><button class="active" data-review-filter="all">Tất cả (${result.total})</button><button data-review-filter="wrong">Sai (${result.wrong})</button><button data-review-filter="unanswered">Bỏ trống (${result.unanswered})</button><button data-review-filter="correct">Đúng (${result.correct})</button></div><div class="minna-review-list">${result.questions.map((q,i)=>`<article class="minna-review-item ${q.correct?'is-correct':q.selected===null?'is-unanswered':'is-wrong'}" data-review-state="${q.correct?'correct':q.selected===null?'unanswered':'wrong'}"><header><strong>Câu ${i+1} · Bài ${q.lesson}</strong><span>${questionTypeLabel(q.type)} · ${q.difficulty}/5</span><b>${q.correct?'ĐÚNG':q.selected===null?'TRỐNG':'SAI'}</b></header><p>${japaneseText(q.prompt)}</p>${q.stimulus?`<div lang="ja">${japaneseText(q.stimulus)}</div>`:''}<p class="minna-review-answer">Bạn chọn: <strong>${q.selected===null?'Chưa trả lời':japaneseText(q.options[q.selected])}</strong></p><p class="minna-review-correct">Đáp án đúng: <strong>${japaneseText(q.answer)}</strong></p><small>${japaneseText(q.explanation||'')}</small></article>`).join('')}</div></section>
        <div class="minna-result-actions"><button class="primary-btn" id="minnaRetryWrong" ${result.wrong+result.unanswered===0?'disabled':''}>Luyện lại câu sai / bỏ trống</button><button class="secondary-btn" id="minnaNewQuiz">Tạo đề mới</button><button class="secondary-btn" id="minnaReviewHistory">Lịch sử kiểm tra</button></div></div>
      </section>`;
    host.querySelectorAll('[data-review-filter]').forEach(button=>button.onclick=()=>{host.querySelectorAll('[data-review-filter]').forEach(b=>b.classList.toggle('active',b===button));const filter=button.dataset.reviewFilter;host.querySelectorAll('[data-review-state]').forEach(card=>card.hidden=filter!=='all'&&card.dataset.reviewState!==filter);});
    $('#minnaNewQuiz').onclick=()=>openTest();
    $('#minnaReviewHistory').onclick=renderMinnaHistory;
    $('#minnaRetryWrong').onclick=()=>{
      const wrong=result.questions.filter(q=>!q.correct);
      if(!wrong.length)return;
      const subset=wrong.map((q,i)=>({...q,id:`${q.id}-retry-${Date.now()}-${i}`,selected:null,flagged:false}));
      const session={id:`minna-retry-${Date.now()}`,questionIds:subset.map(q=>q.id),lessons:result.lessons,perLesson:subset.length,difficulty:'all',mode:'practice',answers:{},flags:{},index:0,status:'in_progress',createdAt:Date.now(),startedAt:Date.now(),durationSeconds:null,deadlineAt:null};
      appState().testSession=session;appState().testRunSnapshot=subset;saveProgress();quiz={session,questions:subset,bank:assessmentBank};renderQuizQuestion(0);
    };
    $('#quizTrackSwitch')?.classList.remove('hidden');
  }
  function renderMinnaHistory() {
    const host=$('#minnaQuizRun'), history=appState().testHistory||[];
    host.innerHTML=`<div class="minna-history-head"><div><span class="eyebrow">MINNA · TIẾN ĐỘ</span><h2>Lịch sử kiểm tra</h2><p>${history.length} bài gần nhất được lưu trên thiết bị này.</p></div><button class="secondary-btn" id="minnaHistoryBack">← Cài đặt đề</button></div>${history.length?`<div class="minna-history-list">${history.map(item=>`<article><div><strong>${item.correct}/${item.total}</strong><span>${Math.round(item.accuracy*100)}% · ${item.lessons.length===1?`Bài ${item.lessons[0]}`:`${item.lessons.length} bài`}</span></div><small>${new Date(item.at).toLocaleString('vi-VN')} · ${item.mode==='exam'?'Thi thử':'Luyện tập'}</small><button class="secondary-btn" data-history-result="${escapeHTML(item.id)}">Xem lại</button></article>`).join('')}</div>`:'<p class="muted">Chưa có bài kiểm tra nào được lưu.</p>'}`;
    $('#minnaHistoryBack').onclick=()=>openTest();
    host.querySelectorAll('[data-history-result]').forEach(button=>button.onclick=()=>{const item=history.find(x=>x.id===button.dataset.historyResult);if(item)renderMinnaResult(item);});
  }
  window.addEventListener('pagehide', () => {
    try {
      if (localStorage.getItem('kanjiMichi.activeView') === 'minna' || (localStorage.getItem('kanjiMichi.activeView') === 'quiz' && sessionStorage.getItem('minnaLearning.activePanel') === 'test')) sessionStorage.setItem('minnaLearning.scrollY', String(window.scrollY));
    } catch {}
  });
  async function init() {
    window.MinnaAudio?.onStateChange((id,state)=>document.querySelectorAll('[data-audio-id]').forEach(button=>{button.classList.toggle('speaking',button.dataset.audioId===id&&state==='speaking');if(button.dataset.audioId===id&&state==='no-voice')button.title='Thiết bị chưa có giọng Nhật; đang thử giọng mặc định.';if(button.dataset.audioId===id&&state==='unsupported')button.title='Trình duyệt không hỗ trợ phát âm.';}));
    $('#sidebarClose')?.addEventListener('click', () => $('#sidebar')?.classList.remove('open'));
    $('#mobileMenu')?.setAttribute('aria-expanded', 'false');
    $('#mobileMenu')?.addEventListener('click', () => {
      const button = $('#mobileMenu');
      const sidebar = $('#sidebar');
      const shell = document.querySelector('.app-shell');
      if (window.matchMedia('(min-width: 681px)').matches) {
        shell?.classList.toggle('sidebar-hidden');
        button?.setAttribute('aria-expanded', String(!shell?.classList.contains('sidebar-hidden')));
      } else {
        button?.setAttribute('aria-expanded', String(sidebar?.classList.contains('open')));
      }
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape') { $('#sidebar')?.classList.remove('open'); document.querySelector('.app-shell')?.classList.remove('sidebar-hidden'); $('#mobileMenu')?.setAttribute('aria-expanded', 'false'); } });
    try { const savedFurigana = localStorage.getItem(FURIGANA_KEY); showFurigana = savedFurigana === null ? true : savedFurigana === 'true'; } catch { showFurigana = true; }
    try {
      const [response, sourceResponse, rulesResponse, assessmentResponse] = await Promise.all([fetch(DATA_URL), fetch(TEXTBOOK_URL), fetch(VERB_RULES_URL), fetch(ASSESSMENT_BANK_URL)]);
      if (!response.ok) throw new Error('Không tải được dữ liệu Minna no Nihongo. Hãy chạy website qua máy chủ cục bộ.');
      data = await response.json();
      if (sourceResponse.ok) textbook = await sourceResponse.json();
      if (assessmentResponse.ok) assessmentBank = await assessmentResponse.json();
      if (rulesResponse.ok) {
        const guide = await rulesResponse.json();
        verbGuideData = guide;
        verbRulesText = (guide.sections || []).map(section => `${section.title}\n${(section.paragraphs || []).join('\n')}`).join('\n\n');
      }
      const progress = appState();
      lessonNumber = data.lessons.some(item => item.lesson === progress.currentLesson) ? progress.currentLesson : 1;
      try { activeContentTab = sessionStorage.getItem('minnaLearning.activeTab') || 'vocabulary'; } catch { activeContentTab = 'vocabulary'; }
      render();
      let resumeView = false;
      let activeView = '';
      try { activeView = localStorage.getItem('kanjiMichi.activeView') || sessionStorage.getItem('kanjiMichi.activeView') || ''; resumeView = activeView === 'minna'; } catch {}
      if (activeView === 'quiz' && sessionStorage.getItem('minnaLearning.activePanel') === 'test' && window.KanjiMichiAssessment) {
        openTest();
        const savedScroll = Number(sessionStorage.getItem('minnaLearning.scrollY'));
        requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({top: Number.isFinite(savedScroll) ? savedScroll : 0, behavior: 'auto'})));
      }
      if (resumeView) {
        window.KanjiMichiApp?.showView('minna');
        const savedScroll = Number(sessionStorage.getItem('minnaLearning.scrollY'));
        requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({top: Number.isFinite(savedScroll) ? savedScroll : 0, behavior: 'auto'})));
      }
      window.dispatchEvent(new Event('minna:ready'));
    } catch (error) {
      const root = $('#minnaView');
      if (root) root.innerHTML = `<div class="minna-load-error"><h1>Chưa thể mở bộ học</h1><p>${escapeHTML(error.message)}</p></div>`;
      window.dispatchEvent(new CustomEvent('minna:error', {detail:error.message}));
    }
  }
  window.addEventListener('furigana:ready', () => { if (data) { if (quiz && !$('#minnaQuizRun')?.hidden) renderQuizQuestion(quiz.index); else renderLessonContent(); } });
  window.addEventListener('storage', event => { if (event.key === FURIGANA_KEY) { showFurigana = event.newValue === 'true'; renderLessonContent(); } });
  window.MinnaLearning = { render, setFurigana, selectLesson, openTest, get ready() { return Boolean(data && textbook && assessmentBank); }, get data() { return data; }, get assessmentBank() { return assessmentBank; } };
  init();
})();

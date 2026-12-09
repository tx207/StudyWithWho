/* Assessment layer for KanjiMichi's existing local-first learning records. */
(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const STORE_VERSION = 1;
  const SKILLS = ['recognition', 'reading', 'orthography', 'writing', 'application', 'vocabulary', 'strokeOrder'];
  const LABELS = { recognition:'Nhận diện', reading:'Đọc', orthography:'Chính tả Kanji', writing:'Tự viết', application:'Ứng dụng', strokeOrder:'Thứ tự nét' };
  const TYPES = {
    kanji_meaning:{skill:'recognition',label:'Kanji → nghĩa'}, meaning_kanji:{skill:'recognition',label:'Nghĩa → Kanji'},
    kanji_reading:{skill:'reading',label:'Kanji → cách đọc'}, reading_vocab:{skill:'reading',label:'Cách đọc → từ vựng'},
    hiragana_kanji:{skill:'orthography',label:'Hiragana → Kanji'}, fill_blank:{skill:'application',label:'Điền vào chỗ trống'},
    vocab_context:{skill:'application',label:'Từ vựng trong ngữ cảnh'}, handwriting_meaning:{skill:'writing',label:'Viết từ nghĩa'},
    handwriting_reading:{skill:'writing',label:'Viết từ cách đọc'}, handwriting_audio:{skill:'writing',label:'Viết từ âm thanh'}, handwriting_copy:{skill:'writing',label:'Viết lại Kanji'}, stroke_order:{skill:'strokeOrder',label:'Thứ tự nét'}
  };
  const MODULES = [
    {id:'quick',title:'Kiểm tra nhanh',description:'8 câu từ Kanji mới học; trộn nhận diện, đọc và viết.',count:8},
    {id:'daily',title:'Ôn tập hôm nay',description:'Kanji đến hạn theo SRS, ưu tiên chữ thường sai.',count:10},
    {id:'weekly',title:'Kiểm tra tuần',description:'20 câu theo tỷ lệ kỹ năng đã cấu hình.',count:20},
    {id:'writing',title:'Bài kiểm tra viết',description:'Tự nhớ và viết Kanji, không xem mẫu trước.',count:8},
    {id:'unit',title:'Kiểm tra theo Unit',description:'Mỗi Unit tạo đề 20 câu từ chữ đã học; trộn nhận diện, đọc và chính tả.',count:20},
    {id:'jlpt',title:'Thi thử JLPT',description:'Đề theo cấp độ JLPT được gắn trong từ điển; có thời gian và phân tích kỹ năng.',count:20},
    {id:'history',title:'Lịch sử kiểm tra',description:'Xem điểm và mở lại bài đang làm.'}
  ];
  let current = null, tick = null;

  function app(){ return window.KanjiMichiApp; }
  function state(){ const s=app().state; s.assessment ||= {version:STORE_VERSION,sessions:[],progress:{},recentQuestions:[]}; return s.assessment; }
  function persist(){ app().save(); }
  function esc(value){ return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function meta(card){ return window.kanjiDictionary?.[card.kanji]||{}; }
  function unique(a){ return [...new Set(a.filter(Boolean))]; }
  function rnd(a){ return [...a].sort(()=>Math.random()-.5); }
  function normalize(s){ return String(s||'').normalize('NFKC').trim().toLocaleLowerCase(); }
  function fourChoices(answer,distractors){const seen=new Set([normalize(answer)]),pool=[];for(const raw of distractors||[]){const value=String(raw??'').trim(),key=normalize(value);if(!value||seen.has(key))continue;seen.add(key);pool.push(value);}return rnd([answer,...rnd(pool).slice(0,3)]);}
  function mastery(skill,p){ const x=p?.[skill]; if(!x?.attempts)return 'New'; if(x.accuracy>=.85&&x.attempts>=5)return 'Proficient'; if(x.accuracy>=.65)return 'Reviewing'; return 'Learning'; }
  function overall(card){ const p=state().progress[card.kanji]; if(!p)return 'New'; const w=p.skills?.writing, r=p.skills?.recognition; if(!w?.attempts&&!r?.attempts)return 'New'; const mature=w?.attempts>=3&&w.accuracy>=.8&&r?.attempts>=3&&r.accuracy>=.8&&w.lastAt-w.firstAt>=7*86400000&&r.lastAt-r.firstAt>=7*86400000; if(mature)return 'Mastered'; if(w?.attempts>=5&&w.accuracy>=.85&&r?.attempts>=5&&r.accuracy>=.85)return 'Proficient'; if([w,r].some(x=>x?.attempts>=2&&x.accuracy>=.65))return 'Reviewing'; return 'Learning'; }
  function parseReadings(card){ return unique([...meta(card).kun_readings||[],...meta(card).on_readings||[]].map(x=>x.replace(/[.·-]/g,''))).filter(x=>x.length>0); }
  let orthographyOwners=null;
  function orthographyReadings(card){
    if(!orthographyOwners){orthographyOwners=new Map();for(const item of app().cards){for(const reading of parseReadings(item)){if(!/^[\u3040-\u309f]+$/.test(reading))continue;const owners=orthographyOwners.get(reading)||new Set();owners.add(item.kanji);orthographyOwners.set(reading,owners);}}}
    return parseReadings(card).filter(reading=>/^[\u3040-\u309f]+$/.test(reading)&&orthographyOwners.get(reading)?.size===1);
  }
  function supported(card, module){
    const m=meta(card), meanings=unique([...(card.meaning_vi?[card.meaning_vi]:[]),...(m.meanings_en||[])]), readings=parseReadings(card), result=[];
    if(meanings.length) result.push('kanji_meaning','meaning_kanji','handwriting_meaning');
    if(readings.length) result.push('kanji_reading','handwriting_reading');if(orthographyReadings(card).length)result.push('hiragana_kanji');
    if(!result.length)result.push('handwriting_copy');
    // The repository has no vocabulary examples/audio. Do not manufacture those prompts.
    if(module==='jlpt'||module==='unit') return result.filter(x=>['kanji_meaning','meaning_kanji','kanji_reading','hiragana_kanji'].includes(x));
    return result;
  }
  function skillFor(type){return TYPES[type]?.skill||'recognition';}
  function jlpt(card){ const legacy=meta(card).jlpt; return ({4:'N5',3:'N4',2:'N3',1:'N2'})[legacy]||null; }
  function eligible(module, config={}){
    const seen=new Set();const cards=app().cards.filter(c=>{const key=module==='unit'?`${c.kanji}:${c.source_unit}`:c.kanji;if(seen.has(key))return false;seen.add(key);return true;});
    return cards.filter(c=>supported(c,module).length && (!config.level||jlpt(c)===config.level) && (!config.units?.length||config.units.includes(Number(c.source_unit))) && (!config.knowledge||config.knowledge==='all'||(config.knowledge==='known'?app().state.cards?.[c.id]?.status==='known':app().state.cards?.[c.id]?.status!=='known')));
  }
  function stat(card){return state().progress[card.kanji]||{};}
  function weight(card,seen){
    const p=stat(card), srs=app().state.cards?.[card.id]||{}, attempts=p.totalAttempts||0;
    const miss=p.totalIncorrect||0, age=Date.now()-(srs.lastReviewed||0), repeat=Math.max(0,5-(Date.now()-(seen[card.kanji]||0))/86400000);
    const due=srs.dueAt&&srs.dueAt<=Date.now()?5:0, unmastered=overall(card)==='Mastered'?0:3;
    return 1+miss*2+due+unmastered+Math.min(3,age/86400000/14)+repeat-Math.min(2,attempts*.15);
  }
  function weighted(cards,limit,seen){
    const pool=[...cards],out=[];
    while(pool.length&&out.length<limit){const total=pool.reduce((n,c)=>n+weight(c,seen),0);let r=Math.random()*total;let i=pool.findIndex(c=>(r-=weight(c,seen))<=0);if(i<0)i=0;out.push(pool.splice(i,1)[0]);}
    return out;
  }
  function recentByType(char,type){const keys=state().recentQuestions;return keys.filter(x=>x===`${char}:${type}`).length;}
  function chooseType(card,module,skillHint){
    let types=supported(card,module); if(skillHint)types=types.filter(t=>skillFor(t)===skillHint); if(!types.length)types=supported(card,module);
    types=types.sort((a,b)=>recentByType(card.kanji,a)-recentByType(card.kanji,b)); return types[0];
  }
  function makeQuestion(card,type){
    const m=meta(card), meanings=unique([...(card.meaning_vi?[card.meaning_vi]:[]),...(m.meanings_en||[])]), readings=parseReadings(card), candidates=app().cards.filter(c=>c.kanji!==card.kanji&&meta(c).meanings_en?.length);
    const base={id:crypto.randomUUID?.()||`${Date.now()}-${Math.random()}`,type,targetKanji:card.kanji,answer:card.kanji,acceptedAnswers:[card.kanji],jlptLevel:jlpt(card),difficulty:Math.min(5,Math.max(1,Math.ceil((m.stroke_count||6)/5))),skillTags:[skillFor(type)],targetCard:card};
    if(type==='kanji_meaning'){
      const answer=meanings[0]; const opts=fourChoices(answer,rnd(candidates).flatMap(c=>meta(c).meanings_en||[]));
      return opts.length===4?{...base,prompt:`Chọn nghĩa phù hợp nhất với Kanji 「${card.kanji}」.`,display:card.kanji,answer,acceptedAnswers:meanings,options:opts}:null;
    }
    if(type==='meaning_kanji'){
      const answer=meanings[0], opts=fourChoices(card.kanji,rnd(candidates).map(c=>c.kanji));
      return opts.length===4?{...base,prompt:`Chọn Kanji tương ứng với nghĩa “${answer}”.`,display:answer,answer:card.kanji,options:opts}:null;
    }
    if(type==='kanji_reading'){
      const answer=readings[0], opts=fourChoices(answer,rnd(candidates).flatMap(c=>parseReadings(c)).filter(x=>!readings.includes(x)));
      return opts.length===4?{...base,prompt:`Trong từ điển, cách đọc nào phù hợp với Kanji 「${card.kanji}」?`,display:card.kanji,answer,acceptedAnswers:readings,options:opts}:null;
    }
    if(type==='hiragana_kanji'){
      const answer=orthographyReadings(card).find(x=>/^[\u3040-\u309f]+$/.test(x))||orthographyReadings(card)[0];
      const opts=fourChoices(card.kanji,rnd(candidates).map(c=>c.kanji));
      return answer&&opts.length===4?{...base,prompt:`Chọn Kanji có cách đọc 「${answer}」.`,display:answer,answer:card.kanji,options:opts}:null;
    }
    const reading=readings[0],meaning=meanings[0];
    if(type==='handwriting_reading')return {...base,prompt:`Vi\u1ebft Kanji c\u00f3 c\u00e1ch \u0111\u1ecdc ${reading}`,display:`C\u00e1ch \u0111\u1ecdc: ${reading}`,answer:card.kanji,acceptedAnswers:[card.kanji],writingPromptType:'reading'};
    if(type==='handwriting_copy')return {...base,prompt:'Quan sát Kanji rồi viết lại vào ô bên dưới.',display:card.kanji,answer:card.kanji,acceptedAnswers:[card.kanji],writingPromptType:'copy'};
    return {...base,prompt:`Vi\u1ebft Kanji c\u00f3 ngh\u0129a ${meaning}`,display:`Ngh\u0129a: ${meaning}`,answer:card.kanji,acceptedAnswers:[card.kanji],writingPromptType:'meaning'};
  }
  function weightedSample(cards,n,ratios){
    const counts=Object.entries(ratios).map(([skill,ratio])=>({skill,count:Math.floor(n*ratio),remainder:n*ratio-Math.floor(n*ratio)}));let remaining=n-counts.reduce((sum,x)=>sum+x.count,0);counts.sort((a,b)=>b.remainder-a.remainder);for(let i=0;i<remaining;i++)counts[i%counts.length].count++;let slots=[];
    counts.forEach(({skill,count})=>{for(let i=0;i<count;i++)slots.push(skill)});const used=new Set(),chosen=[];
    slots.forEach(skill=>{const seen=state().recentQuestions.reduce((o,k,i)=>{const [ch]=k.split(':');o[ch]=Date.now()-i*60000;return o},{});const pool=weighted(cards.filter(c=>!used.has(c.kanji)),1,seen);const card=pool[0];if(card){used.add(card.kanji);chosen.push({card,skill})}});
    while(chosen.length<n){const pool=weighted(cards.filter(c=>!chosen.some(q=>q.card.kanji===c.kanji)),1,{});if(!pool.length)break;chosen.push({card:pool[0],skill:'recognition'})}return chosen;
  }
  function buildChoicePlan(cards,count,seen){
    const typeOrder=['kanji_meaning','meaning_kanji','kanji_reading','hiragana_kanji'];
    const pairs=cards.flatMap(card=>supported(card,'jlpt').map(type=>({card,type,key:`${card.kanji}:${type}`})));
    const selected=[],used=new Set();let rounds=0;
    while(selected.length<count&&rounds<20){
      const usedThisRound=new Set();
      for(const type of typeOrder){
        if(selected.length>=count)break;
        let pool=pairs.filter(pair=>pair.type===type&&!used.has(pair.key)&&!usedThisRound.has(pair.card.kanji));
        if(!pool.length)pool=pairs.filter(pair=>pair.type===type&&!used.has(pair.key));
        if(!pool.length)continue;
        const fresh=pool.filter(pair=>recentByType(pair.card.kanji,type)===0);
        if(fresh.length)pool=fresh;
        const chosen=weighted(pool.map(pair=>pair.card),1,seen)[0];
        if(!chosen)continue;
        const pair=pool.find(item=>item.card.kanji===chosen.kanji);
        if(!pair)continue;
        used.add(pair.key);usedThisRound.add(pair.card.kanji);selected.push(pair);
      }
      rounds++;
    }
    return selected.map(pair=>({card:pair.card,type:pair.type}));
  }
  function createQuestions(module,config){
    const cards=eligible(module,config); if(!cards.length)return [];
    const seen=Object.fromEntries(state().recentQuestions.map((key,i)=>[key.split(':')[0],Date.now()-i*60000]));
    const defaultCount=module==='weekly'||module==='jlpt'||module==='unit'?20:module==='daily'?10:8;
    const count=Math.max(1,Number(config.count||defaultCount));
    let plan=[];
    if(module==='jlpt'){
      plan=buildChoicePlan(cards,count,seen);
    }else if(module==='unit'){
      const units=config.units?.length?config.units:unique(cards.map(card=>Number(card.source_unit)));
      plan=units.flatMap(unit=>buildChoicePlan(cards.filter(card=>Number(card.source_unit)===Number(unit)),count,seen));
    }else if(module==='daily'){
      const due=cards.filter(c=>{const s=app().state.cards?.[c.id];return s&&(s.dueAt??0)<=Date.now()});
      plan=weighted(due,Math.min(count,due.length),seen).map(card=>({card,skillHint:Math.random()<.35?'writing':null}));
    }else if(module==='quick'){
      const learned=cards.filter(c=>app().state.cards?.[c.id]?.lastReviewed).sort((a,b)=>(app().state.cards[b.id].lastReviewed||0)-(app().state.cards[a.id].lastReviewed||0));
      const pool=config.knowledge==='known'?learned:cards;plan=weighted(pool,Math.min(count,pool.length),seen).map((card,i)=>({card,skillHint:i%4===3?'writing':null}));
    }else if(module==='weekly') plan=weightedSample(cards,Math.min(count,cards.length),{recognition:.25,reading:.15,orthography:.10,writing:.30,application:.20});
    else if(module==='writing') plan=weighted(cards,Math.min(count,cards.length),seen).map(card=>({card,skillHint:'writing'}));
    else plan=weighted(cards,Math.min(count,cards.length),seen).map((card,i)=>({card,skillHint:i%4===3?'writing':null}));
    return plan.map(({card,skillHint,skill,type})=>type?makeQuestion(card,type):makeQuestion(card,chooseType(card,module,skillHint||(skill==='application'?'recognition':skill)))).filter(q=>q&&(!q.options||q.options.length===4));
  }
  function showKanjiHome(){
    app().showView('quiz');
    $('#quizTrackSwitch')?.classList.remove('hidden');
    $('#quizTrackKanji')?.classList.add('active');$('#quizTrackKanji')?.setAttribute('aria-pressed','true');
    $('#quizTrackMinna')?.classList.remove('active');$('#quizTrackMinna')?.setAttribute('aria-pressed','false');
    $('#minnaQuizPanel')?.classList.add('hidden');$('#minnaQuizPanel')?.setAttribute('hidden','');
    $('#assessmentRunner').classList.add('hidden');$('#assessmentResult').classList.add('hidden');$('#assessmentHome').classList.remove('hidden');
    try{sessionStorage.removeItem('minnaLearning.activePanel')}catch{}
    renderHome();
  }
  function showMinnaHome(){
    app().showView('quiz');
    try{sessionStorage.setItem('minnaLearning.activePanel','test')}catch{}
    $('#quizTrackKanji')?.classList.remove('active');$('#quizTrackKanji')?.setAttribute('aria-pressed','false');
    $('#quizTrackMinna')?.classList.add('active');$('#quizTrackMinna')?.setAttribute('aria-pressed','true');
    $('#assessmentHome').classList.add('hidden');$('#assessmentRunner').classList.add('hidden');$('#assessmentResult').classList.add('hidden');
    const panel=$('#minnaQuizPanel');panel.classList.remove('hidden');panel.removeAttribute('hidden');
    if(window.MinnaLearning?.ready){window.MinnaLearning.openTest();return;}
    panel.innerHTML='<p class="muted">Đang tải dữ liệu Minna no Nihongo…</p>';
    window.addEventListener('minna:error',event=>{if(!panel.classList.contains('hidden'))panel.innerHTML=`<p class="minna-quiz-error">${esc(event.detail||'Không tải được dữ liệu Minna.')}</p>`},{once:true});
  }
  window.KanjiMichiAssessment={showKanjiHome,showMinnaHome};
  function renderHome(){
    $('#assessmentHome').classList.remove('hidden');$('#assessmentRunner').classList.add('hidden');$('#assessmentResult').classList.add('hidden');$('#minnaQuizPanel')?.classList.add('hidden');$('#quizTrackSwitch')?.classList.remove('hidden');$('#quizTrackKanji')?.classList.add('active');$('#quizTrackKanji')?.setAttribute('aria-pressed','true');$('#quizTrackMinna')?.classList.remove('active');$('#quizTrackMinna')?.setAttribute('aria-pressed','false');
    const root=$('#assessmentHome'); root.innerHTML=`<div class="assessment-home-wrap"><div class="assessment-home-header"><div><div class="assessment-home-eyebrow">ĐÁNH GIÁ NĂNG LỰC</div><h1 class="assessment-home-title">Kiểm tra Kanji</h1><p class="assessment-home-desc">Chọn dạng bài. Tiến độ được lưu cùng hồ sơ học trên thiết bị này.</p></div><div class="assessment-home-actions"><button class="secondary-btn" id="resumeSession">${state().sessions.some(s=>s.status==='in_progress')?'Tiếp tục bài đang làm':'Chưa có bài dở'}</button></div></div><div class="assessment-module-grid">${MODULES.map(m=>`<button class="assessment-module" data-module="${m.id}"><div class="assessment-module-wrap"><span class="assessment-icon">${{quick:'⚡',daily:'↻',weekly:'▦',writing:'✎',unit:'▦',jlpt:'N5',history:'◷'}[m.id]}</span><div><strong>${m.title}</strong><span>${m.description}</span>${m.id==='jlpt'?'<small>Chọn N5–N2 · Có giới hạn thời gian</small>':m.id==='unit'?'<small>20 câu mỗi Unit · Không trộn bài</small>':''}</div></div></button>`).join('')}</div><div class="assessment-note"><strong>Phạm vi dữ liệu:</strong> Bộ Kanji dùng chữ, nghĩa và âm đọc từ từ điển tích hợp. Thi thử theo Unit/JLPT hiện tập trung vào 4 dạng đặc thù Kanji: Kanji → nghĩa, nghĩa → Kanji, đọc Kanji và Hiragana → Kanji. Không tự tạo câu ngữ cảnh hoặc âm thanh khi nguồn chưa có.</div><div id="assessmentConfig" class="assessment-config hidden"></div><div id="assessmentHistoryPreview"></div></div>`;
    $$('[data-module]').forEach(b=>b.onclick=()=>b.dataset.module==='history'?renderHistory():showConfig(b.dataset.module));
    $('#resumeSession').onclick=resume;
    const saved=state().sessions.filter(s=>s.status==='in_progress').at(-1); $('#resumeSession').disabled=!saved;
    renderHistoryPreview();
  }
  function renderHistoryPreview(){const host=$('#assessmentHistoryPreview'),done=state().sessions.filter(s=>s.status==='completed').slice(-3).reverse();host.innerHTML=done.length?`<h2>Gần đây</h2><div class="assessment-history-list">${done.map(s=>`<div><strong>${esc(moduleName(s.module))}</strong><span>${new Date(s.finishedAt).toLocaleString('vi-VN')} · ${s.score}/${s.questions.length} · ${Math.round(s.score/s.questions.length*100)}%</span></div>`).join('')}</div>`:'';}
  function moduleName(id){return MODULES.find(m=>m.id===id)?.title||id;}
  function showConfig(module){
    const cfg=$('#assessmentConfig'), defaults=MODULES.find(m=>m.id===module), defaultUnit=Number(app().selectedUnit||1);
    const unitPicker=`<fieldset class="assessment-unit-picker"><legend>Chọn bài Kanji</legend><div class="assessment-unit-actions"><button type="button" data-unit-select="book1">Quyển I · Unit 1–20</button><button type="button" data-unit-select="book2">Quyển II · Unit 24–50</button><button type="button" data-unit-select="all">Tất cả</button><button type="button" data-unit-select="none">Bỏ chọn</button></div><div class="assessment-unit-grid">${(app().course?.units||[]).filter(u=>u.type!=='review').map(u=>`<label><input type="checkbox" name="assessment-unit" value="${u.unit}" ${module==='unit'?(Number(u.unit)===defaultUnit?'checked':''):'checked'}><span>Unit ${u.unit}</span></label>`).join('')}</div><div class="assessment-knowledge-filter"><strong>Phạm vi chữ</strong><label><input type="radio" name="assessment-knowledge" value="all" checked> Tất cả, gồm cả chữ chưa thuộc</label><label><input type="radio" name="assessment-knowledge" value="known"> Chỉ chữ đã thuộc</label><label><input type="radio" name="assessment-knowledge" value="unlearned"> Chỉ chữ chưa thuộc</label></div></fieldset>`;
    if(module==='jlpt'||module==='unit'){
      const levelOptions=module==='jlpt'?['N5','N4','N3','N2','N1'].map(x=>`<option value="${x}" ${eligible('jlpt',{level:x}).length?'':'disabled'}>${x}${eligible('jlpt',{level:x}).length?'':' \u00b7 ch\u01b0a c\u00f3 d\u1eef li\u1ec7u'}</option>`).join(''):'';
      cfg.classList.remove('hidden');cfg.innerHTML=`<h2>${module==='unit'?'Cấu hình kiểm tra theo Unit':'Cấu hình thi thử JLPT'}</h2>${module==='jlpt'?`<label><span>Cấp độ</span><select id="cfgLevel">${levelOptions}</select></label>`:''}<label><span>Số câu</span><select id="cfgCount"><option>20</option><option>10</option></select></label><label><span>Thời gian</span><select id="cfgMinutes"><option value="20">20 phút</option><option value="30">30 phút</option><option value="45">45 phút</option></select></label><label><span>Chế độ</span><select id="cfgMode"><option value="exam" selected>Thi thử · ẩn đáp án đến khi nộp</option><option value="practice">Luyện tập · phản hồi từng câu</option></select></label><p>${module==='unit'?'Mặc định 20 câu/Unit (có thể chọn 10 để luyện nhanh), không ghép chữ từ Unit khác.':'Đề Kanji theo cấp độ JLPT được gắn trong từ điển, gồm đọc Kanji, chọn nghĩa, chọn Kanji theo nghĩa và chọn cách viết.'} Không tự tạo câu ngữ cảnh/audio khi nguồn chưa có.</p>${unitPicker}<button class="primary-btn" id="launchConfigured">Bắt đầu ${defaults.title}</button>`;
    }else if(module==='quick'||module==='daily'||module==='weekly'||module==='writing'){
      cfg.classList.remove('hidden');cfg.innerHTML=`<h2>${defaults.title}</h2><p>${defaults.description}</p>${module==='daily'?`<p>${dueCount()} Kanji đến hạn hoặc cần ôn trong SRS.</p>`:''}${module==='weekly'?'<p>Phân bổ mục tiêu: 25% nhận diện · 15% đọc · 10% chính tả · 30% viết · 20% ứng dụng. Phần không có dữ liệu thực sẽ được thay bằng câu nhận diện/đọc và ghi rõ trong kết quả.</p>':''}${unitPicker}<label><span>Số câu</span><select id="cfgCount">${[defaults.count,10,15,20].filter((v,i,a)=>a.indexOf(v)===i).map(x=>`<option ${x===defaults.count?'selected':''}>${x}</option>`).join('')}</select></label><label><span>Chế độ</span><select id="cfgMode"><option value="practice" selected>Luyện tập · phản hồi từng câu</option><option value="exam">Thi thử · ẩn đáp án đến khi nộp</option></select></label><button class="primary-btn" id="launchConfigured">Bắt đầu</button>`;
    }
    cfg.querySelectorAll('[data-unit-select]').forEach(button=>button.onclick=()=>cfg.querySelectorAll('[name="assessment-unit"]').forEach(input=>{const unit=Number(input.value),action=button.dataset.unitSelect;input.checked=action==='all'||(action==='book1'&&unit>=1&&unit<=20)||(action==='book2'&&unit>=24&&unit<=50)}));
    $('#launchConfigured').onclick=()=>{const units=[...cfg.querySelectorAll('[name="assessment-unit"]:checked')].map(input=>Number(input.value));if(!units.length){toast('Chọn ít nhất một Unit để tạo đề.');return;}const knowledge=cfg.querySelector('[name="assessment-knowledge"]:checked')?.value||'all';start(module,{count:+($('#cfgCount')?.value||defaults.count),level:$('#cfgLevel')?.value,minutes:+($('#cfgMinutes')?.value||0),mode:$('#cfgMode')?.value||'practice',units,knowledge});};
    cfg.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  function dueCount(){return app().cards.filter(c=>{const s=app().state.cards?.[c.id];return s&&(s.dueAt??0)<=Date.now()}).length;}
  function start(module,config={}){
    let questions=createQuestions(module,config);
    if(!questions.length){toast('Chưa có đủ câu Kanji hợp lệ trong phạm vi đã chọn. Hãy mở rộng Unit hoặc giảm số câu.');return;}
    const expectedCount=module==='unit'?(config.count||20)*(config.units?.length||1):(config.count||20);if((module==='jlpt'||module==='unit')&&questions.length<expectedCount){toast(`Ngân hàng hiện chỉ tạo được ${questions.length}/${expectedCount} câu trong phạm vi đã chọn. Hãy chọn thêm Unit hoặc mở rộng cấp độ.`);if(module==='unit')return;}
    const session={id:crypto.randomUUID?.()||`${Date.now()}`,module,config,mode:config.mode||(['jlpt','unit'].includes(module)?'exam':'practice'),questions:questions.map(q=>({...q,targetCard:undefined})),unsupportedQuestionCounts:module==='weekly'?{application:Math.round((config.count||20)*.2)}:{},answers:[],flagged:[],index:0,status:'in_progress',startedAt:Date.now(),timeLimitSeconds:config.minutes?config.minutes*60:null};
    current={session,questions};state().sessions.push(session);state().sessions=state().sessions.slice(-100);persist();renderQuestion();
  }
  function resume(){
    const session=state().sessions.filter(s=>s.status==='in_progress').at(-1);if(!session)return;
    current={session,questions:session.questions.map(q=>({...q,targetCard:app().cards.find(c=>c.kanji===q.targetKanji)}))};
    if(session.mode==null)session.mode=['jlpt','unit'].includes(session.module)?'exam':'practice';
    renderQuestion();
  }
  function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2500);}
  function updateKanjiQuestionNav(){
    const s=current?.session;if(!s)return;const host=$('#assessmentQuestionNav');if(!host)return;
    host.innerHTML=s.questions.map((q,i)=>{const a=s.answers[i];return `<button type="button" data-kanji-jump="${i}" class="${i===s.index?'is-current ':''}${a?'is-answered ':''}${s.flagged?.includes(i)?'is-flagged':''}" aria-label="Câu ${i+1}">${i+1}</button>`;}).join('');
    host.querySelectorAll('[data-kanji-jump]').forEach(button=>button.onclick=()=>goToQuestion(Number(button.dataset.kanjiJump)));
  }
  function renderQuestion(){
    const s=current?.session;if(!s)return;app().showView('quiz');
    $('#quizTrackSwitch')?.classList.add('hidden');
    $('#assessmentHome').classList.add('hidden');$('#assessmentRunner').classList.remove('hidden');$('#assessmentResult').classList.add('hidden');
    if(tick)clearInterval(tick);tick=setInterval(updateTimer,1000);updateTimer();if(s.status==='completed')return;
    const q=current.questions[s.index];if(!q){finish();return;}const skill=skillFor(q.type),stored=s.answers[s.index];
    $('#assessmentProgress').textContent=`${moduleName(s.module)} · Câu ${s.index+1}/${s.questions.length} · ${s.mode==='exam'?'THI THỬ':'LUYỆN TẬP'}`;
    $('#assessmentProgressBar').style.width=`${((s.index+1)/s.questions.length)*100}%`;
    $('#assessmentType').textContent=`${TYPES[q.type]?.label||q.type} · ${LABELS[skill]} · ${q.jlptLevel||'KANJI'}`;
    $('#assessmentPrompt').textContent=q.prompt;
    $('#assessmentQuestion').innerHTML=`${!q.type.startsWith('handwriting')?`<div class="assessment-stimulus-box">${esc(q.display||q.targetKanji)}</div>`:''}${q.options?`<div class="assessment-options">${q.options.map((x,i)=>`<button class="assessment-option ${stored?.answer?.value===x?'is-selected':''}" data-option="${i}" aria-pressed="${stored?.answer?.value===x}"><span class="assessment-option-letter">${String.fromCharCode(65+i)}</span>${esc(x)}</button>`).join('')}</div>`:''}${q.type.startsWith('handwriting')?`<div class="assessment-writing-card"><div class="writing-grid"><canvas id="assessmentCanvas" width="320" height="320" aria-label="Ô viết Kanji trong bài kiểm tra"></canvas></div><div class="assessment-writing-actions"><button class="secondary-btn" data-assessment-action="undo">Hoàn tác</button><button class="secondary-btn" data-assessment-action="clear">Xóa nét</button><button class="secondary-btn" data-assessment-action="retry">Thử nhận diện lại</button></div><p class="assessment-writing-hint" id="assessmentRecognitionHint">Viết câu trả lời rồi kiểm tra nhận diện. Có thể xác nhận thủ công nếu engine không chắc.</p><button class="primary-btn" id="checkAssessmentWriting">Kiểm tra chữ viết</button></div>`:''}<div id="assessmentFeedback" class="assessment-feedback">${stored&&s.mode==='practice'?`<p class="${stored.answer.correct?'assessment-correct':'assessment-wrong'}">${stored.answer.correct?'Chính xác':'Chưa đúng'}${!stored.answer.correct?` · Đáp án: ${esc(q.answer)}`:''}</p>`:''}</div>`;
    $$('.assessment-option').forEach(b=>{b.disabled=Boolean(stored&&s.mode==='practice');b.onclick=()=>answer(q,q.options[+b.dataset.option]);});
    if(q.type.startsWith('handwriting')&&!stored)initAssessmentCanvas();
    if(q.type.startsWith('handwriting')&&stored)$('#assessmentFeedback').insertAdjacentHTML('afterbegin',`<p class="${stored.answer.correct?'assessment-correct':'assessment-wrong'}">${stored.answer.correct?'Đã ghi nhận câu trả lời đúng.':'Đã ghi nhận câu trả lời chưa đúng.'}</p>`);
    $$('[data-assessment-action]').forEach(b=>b.onclick=()=>canvasAction(b.dataset.assessmentAction));
    $('#checkAssessmentWriting')?.addEventListener('click',checkWriting);
    $('#assessmentPrev').disabled=s.index===0;
    $('#assessmentPrev').onclick=()=>goToQuestion(s.index-1);
    $('#assessmentNext').textContent=s.index===s.questions.length-1?'Câu cuối':'Câu tiếp theo →';
    $('#assessmentNext').onclick=()=>goToQuestion(s.index+1);
    $('#assessmentNext').disabled=s.index===s.questions.length-1;
    $('#assessmentFlag').textContent=s.flagged?.includes(s.index)?'★ Đã đánh dấu':'☆ Đánh dấu xem lại';
    $('#assessmentFlag').classList.toggle('is-flagged',Boolean(s.flagged?.includes(s.index)));
    $('#assessmentFlag').onclick=()=>{s.flagged||=[];s.flagged.includes(s.index)?s.flagged=s.flagged.filter(i=>i!==s.index):s.flagged.push(s.index);persist();renderQuestion();};
    $('#assessmentSubmit').onclick=()=>submitAssessment(false);
    $('#assessmentExit').onclick=()=>{s.savedAt=Date.now();persist();if(tick)clearInterval(tick);tick=null;renderHome();$('#assessmentRunner').classList.add('hidden');$('#assessmentHome').classList.remove('hidden');};
    updateKanjiQuestionNav();persist();
  }
  function goToQuestion(index){
    const s=current?.session;if(!s)return;
    if(index<0||index>=s.questions.length)return;
    s.index=index;persist();renderQuestion();
  }
  function updateTimer(){const s=current?.session;if(!s)return;const elapsed=Math.floor((Date.now()-s.startedAt)/1000);const remaining=s.timeLimitSeconds?Math.max(0,s.timeLimitSeconds-elapsed):null;$('#assessmentTimer').textContent=remaining===null?`Đã làm ${Math.floor(elapsed/60)}:${String(elapsed%60).padStart(2,'0')}`:`Còn ${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;if(remaining===0)finish(true);}
  function accepts(q,value){return !!(q.acceptedAnswers?.some(x=>normalize(x)===normalize(value))||normalize(q.answer)===normalize(value));}
  function answer(q,value){
    const s=current.session,correct=accepts(q,value);recordAnswer(q,{value,correct,scoreable:true});
    $$('.assessment-option').forEach((button,i)=>{button.classList.toggle('is-selected',q.options[i]===value);button.setAttribute('aria-pressed',String(q.options[i]===value));if(s.mode==='practice')button.disabled=true;});
    if(s.mode==='practice')$('#assessmentFeedback').innerHTML=`<p class="${correct?'assessment-correct':'assessment-wrong'}">${correct?'Chính xác':'Chưa đúng'}${!correct?` · Đáp án: ${esc(q.answer)}`:''}</p>`;
    else $('#assessmentFeedback').textContent='Đã lưu lựa chọn. Đáp án sẽ hiển thị sau khi nộp bài.';
    updateKanjiQuestionNav();$('#assessmentNext').disabled=s.index===s.questions.length-1;
  }
  function initAssessmentCanvas(){if(!window.KanjiCanvas)return;const c=$('#assessmentCanvas');if(!c)return;c.dataset.strokeNumbers='false';try{window.KanjiCanvas.init('assessmentCanvas')}catch{} }
  function canvasAction(which){const engine=window.KanjiCanvas,id='assessmentCanvas';if(!engine?.[`recordedPattern_${id}`])return;if(which==='clear')engine.erase(id);if(which==='undo'&&engine[`recordedPattern_${id}`].length){engine[`recordedPattern_${id}`].pop();engine.redraw(id)}if(which==='retry')checkWriting();}
  function checkWriting(){
    const q=current.questions[current.session.index], patterns=window.KanjiCanvas?.recordedPattern_assessmentCanvas||[];if(!patterns.length){$('#assessmentRecognitionHint').textContent='Ô viết đang trống. Hãy viết Kanji trước.';return;}
    let found=[];try{const raw=window.KanjiCanvas.recognize('assessmentCanvas');found=typeof raw==='string'?raw.trim().split(/\s+/).filter(Boolean):[]}catch{}
    const target=q.targetKanji,best=found[0]||'',recognized=found.includes(target),ambiguous=found.length>1&&!recognized;
    $('#assessmentRecognitionHint').textContent=found.length?`Gợi ý nhận diện: ${found.slice(0,5).join('、')}. Engine không có confidence; chọn cách chấm phù hợp.`:'Chưa nhận diện được. Có thể thử lại hoặc xác nhận thủ công.';
    const box=$('#assessmentFeedback');box.innerHTML=`<div class="assessment-manual"><strong>${recognized?'Kanji mục tiêu nằm trong gợi ý.':ambiguous?'Kết quả chưa đủ chắc chắn.':'Không có kết quả nhận diện.'}</strong><p>Không chấm thứ tự nét từ kết quả nhận diện. Thứ tự nét: chưa được engine hỗ trợ.</p><button class="primary-btn" data-write-grade="correct">Tôi đã viết đúng</button><button class="secondary-btn" data-write-grade="incorrect">Tôi viết chưa đúng</button><button class="secondary-btn" data-write-grade="retry">Thử lại, chưa chấm</button></div>`;
    box.querySelectorAll('[data-write-grade]').forEach(b=>b.onclick=()=>{const grade=b.dataset.writeGrade;if(grade==='retry'){canvasAction('clear');box.textContent='Đã xóa nét; hãy thử lại.';return;}const correct=grade==='correct';recordAnswer(q,{value:best||'manual',correct,scoreable:true,manual:true,strokeData:patterns.map(st=>st.map(p=>Array.isArray(p)?[...p]:({...p}))),recognitionCandidates:found});$('#assessmentNext').disabled=current.session.index===current.session.questions.length-1;box.insertAdjacentHTML('afterbegin',`<p class="${correct?'assessment-correct':'assessment-wrong'}">${correct?'Đã ghi nhận tự xác nhận.':'Đã ghi nhận câu chưa đúng.'} ${esc(target)}.</p>`);b.parentElement.remove();updateKanjiQuestionNav();});
  }
  function recordAnswer(q,answer){
    const s=current.session;s.answers[s.index]={questionId:q.id,targetKanji:q.targetKanji,type:q.type,skill:skillFor(q.type),answer,answeredAt:Date.now(),explanation:answer.correct?null:`Đáp án mục tiêu: ${q.answer}`};persist();
  }
  function advance(){const s=current.session;if(s.index<s.questions.length-1)goToQuestion(s.index+1);else submitAssessment(false);}
  function submitAssessment(auto=false){
    const s=current?.session;if(!s)return;
    const unanswered=s.questions.filter((q,i)=>!s.answers[i]).length;
    if(!auto&&!confirm(unanswered?`Còn ${unanswered} câu chưa trả lời. Vẫn nộp bài?`:'Xác nhận nộp bài và xem kết quả?'))return;
    finish(auto);
  }
  function finish(auto=false){
    if(tick)clearInterval(tick);tick=null;const s=current?.session;if(!s)return;
    s.answers=s.questions.map((q,i)=>s.answers[i]||{questionId:q.id,targetKanji:q.targetKanji,type:q.type,skill:skillFor(q.type),answer:{value:null,correct:false,scoreable:!q.type.startsWith('handwriting'),unanswered:true},answeredAt:null,explanation:`Đáp án đúng: ${q.answer}`});
    s.finishedAt=Date.now();s.durationSeconds=Math.round((s.finishedAt-s.startedAt)/1000);s.status='completed';s.autoSubmitted=Boolean(auto);
    const scoreable=s.answers.filter(a=>a.answer.scoreable),correct=scoreable.filter(a=>a.answer.correct).length;s.score=correct;s.unscored=s.questions.length-scoreable.length;s.unanswered=s.answers.filter(a=>a.answer.unanswered).length;s.bySkill={};
    SKILLS.forEach(skill=>{const xs=scoreable.filter(a=>a.skill===skill);s.bySkill[skill]={correct:xs.filter(a=>a.answer.correct).length,total:xs.length,accuracy:xs.length?xs.filter(a=>a.answer.correct).length/xs.length:null};});
    const recent=state().recentQuestions;for(const a of s.answers){const key=`${a.targetKanji}:${a.type}`;recent.unshift(key);}state().recentQuestions=recent.slice(0,120);
    updateProgress(s);persist();current.session=s;renderResult(s);
  }
  function updateProgress(s){
    for(const a of s.answers){if(!a.answer.scoreable)continue;const target=a.targetKanji,skill=a.skill,progress=state().progress[target]||(state().progress[target]={skills:{},reviewHistory:[]});const x=progress.skills[skill]||(progress.skills[skill]={attempts:0,correct:0,accuracy:0,firstAt:Date.now(),lastAt:0});x.attempts++;if(a.answer.correct)x.correct++;x.accuracy=x.correct/x.attempts;x.lastAt=a.answeredAt||s.finishedAt;if(x.attempts===1)x.firstAt=a.answeredAt||s.finishedAt;progress.totalAttempts=(progress.totalAttempts||0)+1;if(!a.answer.correct)progress.totalIncorrect=(progress.totalIncorrect||0)+1;progress.reviewHistory.push({sessionId:s.id,at:a.answeredAt||s.finishedAt,skill,correct:a.answer.correct});progress.reviewHistory=progress.reviewHistory.slice(-50);progress.mastery=overall(app().cards.find(c=>c.kanji===target)||{kanji:target});progress.skillMastery=Object.fromEntries(SKILLS.map(k=>[k,mastery(k,progress.skills)]));
      app().state.cards ||= {};const record=app().state.cards[target] ||= {sourceUnit:app().cards.find(c=>c.kanji===target)?.source_unit};if(record){record.lastReviewed=Date.now();record.status=a.answer.correct?(x.attempts>=3&&x.accuracy>=.8?'known':(record.status==='known'?'known':'review')):'review';record.interval=a.answer.correct?Math.max(1,(record.interval||0)*2):1;record.dueAt=Date.now()+(record.interval||1)*86400000;}
    }
  }
  function renderResult(s){
    $('#assessmentHome').classList.add('hidden');$('#assessmentRunner').classList.add('hidden');$('#assessmentResult').classList.remove('hidden');
    const scored=s.answers.filter(a=>a.answer.scoreable),correct=scored.filter(a=>a.answer.correct).length,misses=s.answers.filter(a=>a.answer.scoreable&&!a.answer.correct);
    const pct=scored.length?Math.round(correct/scored.length*100):0;
    $('#assessmentResult').innerHTML=`<div class="assessment-result-wrap"><div class="assessment-result-header"><span class="assessment-result-eyebrow">${s.autoSubmitted?'HẾT GIỜ · ĐÃ TỰ ĐỘNG NỘP':'HOÀN THÀNH'}</span><h1 class="assessment-result-title">${moduleName(s.module)}</h1><p class="assessment-result-subtitle">${pct}% chính xác · ${Math.floor(s.durationSeconds/60)} phút ${s.durationSeconds%60} giây</p></div><div class="assessment-score-card"><div class="assessment-score-big">${correct}<span>/ ${scored.length}</span></div><div class="assessment-score-meta">${misses.length} câu sai hoặc bỏ trống · ${s.unscored} câu viết chưa được chấm</div></div><div class="assessment-skill-grid">${SKILLS.filter(k=>s.bySkill[k]?.total).map(k=>`<div class="assessment-skill-item"><strong>${LABELS[k]}</strong><span>${s.bySkill[k].correct}/${s.bySkill[k].total}<small>· ${Math.round(s.bySkill[k].accuracy*100)}%</small></span></div>`).join('')}</div><div class="assessment-mastery"><h2>Mastery của Kanji</h2><p>Chỉ đánh dấu đã vững sau nhiều lần nhận diện và tự viết; một bài kiểm tra đơn lẻ không đủ xác nhận thuộc lâu dài.</p><div class="assessment-review-list">${unique(s.answers.map(a=>a.targetKanji)).map(ch=>{const p=state().progress[ch];return `<span>${ch} · Chung: ${esc(overall({kanji:ch}))}</span>${SKILLS.filter(k=>p?.skillMastery?.[k]).map(k=>`<span>${ch} · ${LABELS[k]}: ${esc(p.skillMastery[k])}</span>`).join('')}`}).join('')}</div></div><div class="assessment-detailed-review"><h2>Đối chiếu toàn bộ đề</h2>${s.questions.map((q,i)=>{const a=s.answers[i];const ok=a?.answer?.correct;const blank=a?.answer?.unanswered;return `<article class="assessment-review-article ${ok?'is-correct':blank?'is-unanswered':'is-wrong'}"><div class="assessment-review-header"><strong>Câu ${i+1} · ${esc(q.targetKanji)} · ${esc(TYPES[q.type]?.label||q.type)}</strong><span class="${ok?'is-correct':blank?'is-unanswered':'is-wrong'}">${ok?'Đúng':blank?'Bỏ trống':'Sai'}</span></div><p class="assessment-review-prompt">${esc(q.prompt)}</p>${a?.answer?.value!==null?`<p class="assessment-review-answer">Bạn chọn: <strong>${esc(a.answer.value)}</strong></p>`:''}<p class="assessment-review-correct">Đáp án đúng: <strong>${esc(q.answer)}</strong></p></article>`}).join('')}</div></div><div class="assessment-result-actions"><button class="primary-btn" id="practiceWeak">Luyện Kanji yếu</button><button class="secondary-btn" id="retryIncorrect">Làm lại câu sai</button><button class="secondary-btn" id="assessmentHomeButton">Về danh sách bài</button></div></div>`;
    $('#practiceWeak').onclick=()=>{const weak=unique(misses.map(a=>a.targetKanji));if(weak.length)app().openUnit(app().cards.find(c=>weak.includes(c.kanji))?.source_unit||1);else toast('Bài này không có câu sai.')};
    $('#retryIncorrect').onclick=()=>{if(!misses.length)return;const ids=new Set(misses.map(a=>a.questionId));const questions=current.questions.filter(q=>ids.has(q.id));const session={...s,id:`${Date.now()}`,module:s.module,questions:questions.map(q=>({...q,targetCard:undefined})),answers:[],flagged:[],index:0,status:'in_progress',mode:'practice',startedAt:Date.now(),finishedAt:null,autoSubmitted:false};current={session,questions};state().sessions.push(session);persist();renderQuestion();};
    $('#assessmentHomeButton').onclick=()=>{renderHome();$('#assessmentResult').classList.add('hidden');$('#assessmentHome').classList.remove('hidden')};
  }
  function renderHistory(){
    const root=$('#assessmentHome'), sessions=state().sessions.filter(s=>s.status==='completed').slice().reverse();root.classList.remove('hidden');$('#assessmentRunner').classList.add('hidden');$('#assessmentResult').classList.add('hidden');
    root.innerHTML=`<div class="assessment-home-wrap"><div class="assessment-home-header"><div><div class="assessment-home-eyebrow">TIẾN ĐỘ</div><h1 class="assessment-home-title">Lịch sử kiểm tra</h1></div><div class="assessment-home-actions"><button class="secondary-btn" id="backAssessments">← Các bài kiểm tra</button></div></div>${sessions.length?`<div class="assessment-history-list">${sessions.map(s=>`<div><strong>${esc(moduleName(s.module))}</strong><span>${new Date(s.finishedAt).toLocaleString('vi-VN')} · ${s.score??0}/${s.answers.length} · ${s.durationSeconds??0}s</span><small>${Object.entries(s.bySkill||{}).filter(([,v])=>v.total).map(([k,v])=>`${LABELS[k]} ${v.correct}/${v.total}`).join(' · ')}</small><button class="secondary-btn" data-open-assessment="${esc(s.id)}">Xem lại</button></div>`).join('')}</div>`:'<p class="muted">Chưa có bài đã hoàn thành.</p>'}`;$('#backAssessments').onclick=renderHome;root.querySelectorAll('[data-open-assessment]').forEach(button=>button.onclick=()=>{const session=state().sessions.find(item=>item.id===button.dataset.openAssessment);if(!session)return;current={session,questions:session.questions.map(q=>({...q,targetCard:app().cards.find(c=>c.kanji===q.targetKanji)}))};renderResult(session);});
  }
  function intercept(event){
    const button=event.target.closest('#beginQuiz,#retryQuiz');if(!button)return;event.preventDefault();event.stopImmediatePropagation();
    if(button.id==='retryQuiz'){renderHome();$('#assessmentResult').classList.add('hidden');$('#assessmentHome').classList.remove('hidden');return;}
    renderHome();$('#assessmentRunner').classList.add('hidden');$('#assessmentHome').classList.remove('hidden');
  }
  function handleAssessmentKeys(event){
    const runner=$('#assessmentRunner');if(!runner||runner.classList.contains('hidden'))return;
    if(event.target?.matches('input,textarea,select,[contenteditable="true"]'))return;
    const s=current?.session;if(!s||s.status!=='in_progress')return;
    if(['1','2','3','4'].includes(event.key)){
      const option=$$('.assessment-option')[Number(event.key)-1];if(option&&!option.disabled){event.preventDefault();option.click();}
    }else if(event.key==='ArrowLeft'){event.preventDefault();goToQuestion(s.index-1);}
    else if(event.key==='ArrowRight'){event.preventDefault();goToQuestion(s.index+1);}
    else if(event.key.toLowerCase()==='f'){event.preventDefault();$('#assessmentFlag')?.click();}
  }
  function init(){
    if(!app()?.course)return;state();document.addEventListener('keydown',handleAssessmentKeys);
    document.addEventListener('click',intercept,true);
    $('#quizView').innerHTML=`<div id="quizTrackSwitch" class="quiz-track-switch" role="group" aria-label="Chọn loại bài kiểm tra"><button type="button" id="quizTrackKanji" class="active" aria-pressed="true">Kiểm tra Kanji</button><button type="button" id="quizTrackMinna" aria-pressed="false">Kiểm tra Minna no Nihongo</button></div><section id="assessmentHome"></section><section id="minnaQuizPanel" class="minna-test-panel hidden" hidden></section><section id="assessmentRunner" class="assessment-runner hidden"><div class="assessment-runner-wrap"><div class="assessment-runner-head"><button class="secondary-btn" id="assessmentExit">Lưu và thoát</button><div class="assessment-timer-wrap"><span>THỜI GIAN</span><span id="assessmentTimer"></span></div></div><div class="assessment-progress-wrap"><div class="assessment-progress-label"><span id="assessmentProgress"></span></div><div class="assessment-progress-bar"><span id="assessmentProgressBar"></span></div></div><div class="assessment-question-kicker"><span class="assessment-kicker-label" id="assessmentType"></span></div><h2 id="assessmentPrompt"></h2><div id="assessmentQuestion"></div><div id="assessmentQuestionNav" class="assessment-question-nav"></div><div class="assessment-nav-actions"><button class="secondary-btn" id="assessmentPrev">← Câu trước</button><button class="secondary-btn" id="assessmentFlag">☆ Đánh dấu xem lại</button><button class="primary-btn" id="assessmentNext">Câu tiếp theo →</button><button class="primary-btn" id="assessmentSubmit">Nộp bài</button></div></div></section><section id="assessmentResult" class="assessment-result hidden"></section>`;
    $("#quizTrackKanji").onclick=showKanjiHome;$("#quizTrackMinna").onclick=showMinnaHome;
    renderHome();
    try{if(localStorage.getItem('kanjiMichi.activeView')==='quiz'&&sessionStorage.getItem('minnaLearning.activePanel')==='test')showMinnaHome()}catch{}
  }
  if(window.__KANJI_ASSESSMENT_TEST__)window.__KANJI_ASSESSMENT_TEST_API__={createQuestions,eligible,makeQuestion,accepts,overall,supported};
  // app.js finishes loading course data asynchronously; initialize once it becomes available.
  const wait=setInterval(()=>{if(app()?.course){clearInterval(wait);init();}},50);
})();

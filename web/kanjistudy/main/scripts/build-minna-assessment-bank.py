#!/usr/bin/env python3
"""Build a 20-item-per-lesson JLPT-style bank from the repository's Minna datasets.
All stems, answers, and explanations are derived from the supplied workbook data;
new question wording and distractors are original.
"""
import json, re, random, hashlib, itertools, unicodedata
from collections import Counter
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
TEXTBOOK = json.loads((ROOT/'data/minna-textbook.json').read_text(encoding='utf-8'))['lessons']
SUPPLEMENT = json.loads((ROOT/'data/minna-no-nihongo-50-lessons.json').read_text(encoding='utf-8'))['lessons']
SEED = 20261201
random.seed(SEED)

KANJI_RE = re.compile(r'[一-龯々]')
KANA_RE = re.compile(r'[ぁ-ゖァ-ヺー]')
PARTICLES = ['は','が','を','に','で','へ','と','も','の','から','まで','より']

def unique(items):
    out=[]; seen=set()
    for x in items:
        if x is None: continue
        x=str(x).strip()
        if not x or x in seen: continue
        seen.add(x); out.append(x)
    return out

def shuffle_options(answer, distractors, seed_key, limit=4):
    def key(value): return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',str(value)).strip()).casefold()
    seen={key(answer)}; pool=[]
    for raw in distractors:
        value=str(raw or '').strip(); normalized=key(value)
        if value and normalized not in seen: seen.add(normalized); pool.append(value)
    random.Random(seed_key).shuffle(pool)
    opts=unique([answer]+pool[:limit-1])
    if len(opts)<limit: return None
    random.Random(seed_key+'-order').shuffle(opts)
    return opts

def valid_reading_form_pair(word):
    # Some source rows pair a polite inflection with a dictionary-form Kanji
    # (e.g. はこびます／運ぶ) or contain a truncated reading (よりま／寄ります).
    # Such pairs must not be used as reading/orthography exam items.
    polite=('ます','ません','ました','ましょう')
    reading=word.get('reading','')
    display=word.get('display','')
    reading_suffix=next((suffix for suffix in polite if reading.endswith(suffix)),None)
    display_suffix=next((suffix for suffix in polite if display.endswith(suffix)),None)
    return reading_suffix==display_suffix

def parse_vocab(row):
    raw=str(row.get('japanese') or '').strip()
    # Remove only bracketed usage frames such as [時間に～]; keep optional honorifics like [お].
    core=re.sub(r'\s*[\[［][^\]］]*(?:～|〜)[^\]］]*[\]］]', '', raw).strip()
    parens=re.findall(r'[（(]([^）)]+)[）)]', core)
    base=re.split(r'[（(]', core, maxsplit=1)[0].strip()
    reading=''; display=base
    if parens:
        candidate=parens[-1].strip()
        if KANA_RE.search(base) and not KANJI_RE.search(base) and KANJI_RE.search(candidate):
            reading,display=base,candidate
        elif KANJI_RE.search(base) and KANA_RE.search(candidate):
            reading,display=candidate,base
    if not reading and row.get('reading'): reading=str(row['reading']).strip()
    if not reading and KANA_RE.search(base) and not KANJI_RE.search(base): reading=base
    # Optional inflection/class markers such as [な] are not part of the dictionary reading.
    reading=re.sub(r'\[[^\]]+\]', '', reading).strip()
    meaning=str(row.get('meaning_vi') or '').strip()
    return {'raw':raw,'display':display,'reading':reading,'meaning':meaning,'row':row,
            'has_kanji':bool(KANJI_RE.search(display))}

def q(qid, lesson, module, subtype, difficulty, prompt, stimulus, options, answer, explanation, source_refs):
    if not options or len(unique(options)) != 4 or answer not in options:
        return None
    return {'id':qid,'lesson':lesson,'module':module,'questionType':subtype,
            'jlptLevel':'N5' if lesson<=25 else 'N4',
            'difficulty':difficulty,'status':'published','prompt':prompt,
            'stimulus':stimulus,'options':options,'answer':answer,
            'explanation':explanation,'sourceRefs':source_refs}

def ranked_options(answer, ranked_distractors, seed_key, limit=4):
    """Keep the strongest distractors, then shuffle their display positions."""
    opts=unique([answer]+list(ranked_distractors))[:limit]
    if len(opts)<limit: return None
    random.Random(seed_key+'-order').shuffle(opts)
    return opts

def make_bank():
    out=[]
    # Pre-index corpus for plausible same-level grammar and vocabulary distractors.
    all_vocab=[]; all_grammar=[]; all_examples=[]; all_practice=[]
    def level_of(lesson_no): return 'N5' if lesson_no<=25 else 'N4'
    def lesson_progress(lesson_no):
        start=1 if lesson_no<=25 else 26
        return (lesson_no-start)/24
    def word_difficulty(word, lesson_no, kind='vocabulary'):
        # A transparent heuristic: JLPT band + progression through the textbook
        # + lexical/orthographic complexity, not the question's position in a list.
        band=1 if lesson_no<=25 else 2
        progress=int(lesson_progress(lesson_no))
        row=word.get('row',{})
        order=int(row.get('source_order') or 1)
        order_bonus=1 if order>=16 else 0
        display=word.get('display','')
        reading=word.get('reading','')
        kanji_count=len(KANJI_RE.findall(display))
        if kind in ('kanji_reading','orthography'):
            complexity=1 if kanji_count>=2 or len(display)>=4 or len(reading)>=5 else 0
        else:
            complexity=1 if len(display)>=5 or len(reading)>=6 else 0
        return min(5, max(1, band+progress+order_bonus+complexity))
    def grammar_difficulty(grammar, lesson_no):
        band=1 if lesson_no<=25 else 2
        progress=int(lesson_progress(lesson_no))
        order=int(grammar.get('source_order') or 1)
        complexity=(1 if len(grammar.get('title',''))>=14 else 0)+(1 if len(grammar.get('pattern',''))>=18 else 0)
        return min(5,max(1,band+progress+(1 if order>=3 else 0)+complexity))
    def ranked_reading_distractors(target, current_lesson):
        answer=target['reading']
        pool=[(lesson_no,item) for lesson_no,item in all_vocab
              if item['display']!=target['display'] and item['reading']
              and re.fullmatch(r'[ぁ-ゖァ-ヺー]+',item['reading'])
              and level_of(lesson_no)==level_of(current_lesson)
              and item['reading']!=answer]
        def score(pair):
            lesson_no,item=pair; candidate=item['reading']
            prefix=0
            for left,right in zip(answer,candidate):
                if left!=right: break
                prefix+=1
            suffix=0
            for left,right in zip(answer[::-1],candidate[::-1]):
                if left!=right: break
                suffix+=1
            return (-max(prefix,suffix), abs(len(answer)-len(candidate)), 0 if lesson_no==current_lesson else 1)
        return [item['reading'] for _,item in sorted(pool,key=score)]
    def ranked_orthography_distractors(target, current_lesson):
        pool=[(lesson_no,item) for lesson_no,item in all_vocab
              if item['has_kanji'] and item['display']!=target['display']
              and level_of(lesson_no)==level_of(current_lesson)]
        def score(pair):
            lesson_no,item=pair
            reading_gap=abs(len(target.get('reading',''))-len(item.get('reading','')))
            ending=0 if target['display'][-1:]==item['display'][-1:] else 1
            return (0 if lesson_no==current_lesson else 1,abs(len(target['display'])-len(item['display'])),reading_gap,ending)
        return [item['display'] for _,item in sorted(pool,key=score)]
    def ranked_meaning_distractors(target, current_lesson):
        answer=target['meaning']
        target_tokens=set(re.findall(r'[\wÀ-ỹ]+',answer.casefold()))
        pool=[(lesson_no,item) for lesson_no,item in all_vocab
              if item['meaning'] and item['meaning']!=answer and item['display']!=target['display']
              and level_of(lesson_no)==level_of(current_lesson)]
        def score(pair):
            lesson_no,item=pair; tokens=set(re.findall(r'[\wÀ-ỹ]+',item['meaning'].casefold()))
            overlap=len(target_tokens & tokens)/max(1,len(target_tokens | tokens))
            return (0 if lesson_no==current_lesson else 1, abs(len(answer)-len(item['meaning'])), -overlap)
        return [item['meaning'] for _,item in sorted(pool,key=score)]
    def contextual_difficulty(lesson_no, base=3):
        return min(5,base+(1 if lesson_no>25 else 0)+(1 if lesson_no>=38 else 0))
    def vocab_distractors(target, current_lesson, field, limit_pool=None):
        # Prefer same-lesson concepts; expand only to the same JLPT band.
        local=[x[field] for x in words if x is not target and x.get(field) and x[field]!=target.get(field)] if field in target else []
        if len(unique(local))>=3: return local
        same_level=[x[field] for lesson_no,x in all_vocab if x is not target and x.get(field) and x[field]!=target.get(field) and level_of(lesson_no)==level_of(current_lesson)]
        return unique(local+same_level)
    def word_boundary_match(sentence, target):
        if not target or target not in sentence: return False
        # Avoid matching kana inside a longer kana word (e.g. そこ inside あそこ).
        if re.fullmatch(r'[ぁ-ゖァ-ヺー]+', target):
            for match in re.finditer(re.escape(target), sentence):
                left=sentence[match.start()-1] if match.start()>0 else ''
                right=sentence[match.end()] if match.end()<len(sentence) else ''
                right_is_particle=any(sentence[match.end():].startswith(particle) for particle in PARTICLES)
                left_ok=not left or not KANA_RE.fullmatch(left)
                right_ok=not right or not KANA_RE.fullmatch(right) or right_is_particle
                if left_ok and right_ok:
                    return True
            return False
        return True
    assert not word_boundary_match('あそこに行く', 'そこ')
    assert word_boundary_match('そこへ行く', 'そこ')
    for L in TEXTBOOK:
        for x in L.get('vocabulary',[]): all_vocab.append((L['lesson'],parse_vocab(x)))
        for x in L.get('grammar',[]): all_grammar.append((L['lesson'],x))
    for L in SUPPLEMENT:
        for practice in L.get('practice',[]):
            all_practice.append((L['lesson'],practice))
    for L in TEXTBOOK:
        for g in L.get('grammar',[]):
            if g.get('example_ja') and g.get('meaning_vi'):
                all_examples.append((L['lesson'],g['example_ja'],g['meaning_vi'],g.get('title',''),g.get('source_order')))
    for L in SUPPLEMENT:
        for e in L.get('examples',[]):
            ja=''.join(seg.get('text','') for seg in e.get('segments',[]))
            if ja and e.get('meaning_vi'): all_examples.append((L['lesson'],ja,e['meaning_vi'],'Ví dụ bổ trợ',e.get('id')))

    seen_prompt_stimuli=set()
    for textbook_lesson, supp in zip(TEXTBOOK,SUPPLEMENT):
        n=textbook_lesson['lesson']; words=[parse_vocab(x) for x in textbook_lesson.get('vocabulary',[]) if x.get('meaning_vi')]
        grams=textbook_lesson.get('grammar',[])
        supp_examples=[]
        for e in supp.get('examples',[]):
            ja=''.join(seg.get('text','') for seg in e.get('segments',[]))
            if ja and e.get('meaning_vi'): supp_examples.append({'ja':ja,'meaning':e['meaning_vi'],'segments':[s.get('text','') for s in e.get('segments',[]) if s.get('text')],'source':e.get('id')})
        examples=[{'ja':g['example_ja'],'meaning':g.get('meaning_vi',''),'title':g.get('title',''),'source':f"L{n:02d}-G{g.get('source_order','')}"} for g in grams if g.get('example_ja') and g.get('meaning_vi')]
        examples.extend(supp_examples)
        examples=examples[:]
        used=[]
        used_vocab_targets=set()
        def add(item):
            if not item or item['id'] in {z['id'] for z in used}: return
            key=(re.sub(r'\s+',' ',item['prompt']).strip(),re.sub(r'\s+',' ',item.get('stimulus') or '').strip())
            if key in seen_prompt_stimuli: return
            seen_prompt_stimuli.add(key); used.append(item)
        # Vocabulary distractor pools stay at lesson level first; cross-lesson only if needed.
        vocab_meanings=unique([w['meaning'] for w in words])
        vocab_display=unique([w['display'] for w in words])
        reading_words=[w for w in words if w['has_kanji'] and valid_reading_form_pair(w) and re.fullmatch(r'[ぁ-ゖァ-ヺー]+',w['reading'] or '')]
        orthography_words=[w for w in words if w['has_kanji'] and valid_reading_form_pair(w) and w['reading'] and w['display']!=w['reading']]
        notes_words=[w for w in words if re.search(r'[\[［][^\]］]*(?:～|〜)[^\]］]*[\]］]',w['raw'])]
        # 1–4. JLPT-style kanji reading: select reading of a written word.
        for i,w in enumerate(reading_words[:4]):
            distract=ranked_reading_distractors(w,n)
            ans=w['reading']; opts=ranked_options(ans,distract,f'L{n}-R{i}')
            if opts:
                add(q(f'MN-L{n:02d}-R{i+1:02d}',n,'vocabulary','kanji_reading',word_difficulty(w,n,'kanji_reading'),
                      f'Chọn cách đọc đúng của từ 「{w["display"]}」.',w['display'],opts,ans,
                      f'{w["display"]} đọc là {ans}.', [w['row'].get('source_order'),w['row'].get('lesson_title_source')]))
                used_vocab_targets.add(w['display'])
        # 5–7. JLPT-style orthography: choose the kanji form for a kana expression.
        for i,w in enumerate([x for x in orthography_words if x['display'] not in used_vocab_targets][:3]):
            distract=ranked_orthography_distractors(w,n)
            opts=ranked_options(w['display'],distract,f'L{n}-O{i}')
            if opts:
                add(q(f'MN-L{n:02d}-O{i+1:02d}',n,'vocabulary','orthography',word_difficulty(w,n,'orthography'),
                      f'「{w["reading"]}」を漢字で書くと、どれですか。',w['reading'],opts,w['display'],
                      f'「{w["reading"]}」の表記は「{w["display"]}」です。',[w['row'].get('source_order')]))
                used_vocab_targets.add(w['display'])
        # 8–10. Contextually-defined expressions: use a source usage note when available.
        for i,w in enumerate([x for x in notes_words if x['display'] not in used_vocab_targets][:2]):
            note=re.search(r'[\[［]([^\]］]+)[\]］]',w['raw'])
            context=note.group(1)
            distract=[x['meaning'] for x in words if x['meaning']!=w['meaning']]
            distract += [x['meaning'] for _,x in all_vocab if x['meaning']!=w['meaning'] and _!=n]
            opts=shuffle_options(w['meaning'],distract,f'L{n}-C{i}')
            if opts:
                add(q(f'MN-L{n:02d}-C{i+1:02d}',n,'vocabulary','contextual_expression',contextual_difficulty(n),
                      f'Trong ngữ cảnh 「{context}」, cách hiểu phù hợp nhất của 「{w["display"]}」 là gì?',w['display'],opts,w['meaning'],
                      f'Từ/cụm từ trong bài được ghi với nghĩa: {w["meaning"]}.',[w['row'].get('source_order')]))
                used_vocab_targets.add(w['display'])
        # Fill contextual-expression slots only when the target appears in a real source example.
        context_count=sum(1 for x in used if x['questionType']=='contextual_expression')
        if context_count<2:
            for wi,w in enumerate(words):
                if context_count>=2: break
                if w['display'] in used_vocab_targets: continue
                ex=next((ex for ex in examples if word_boundary_match(ex['ja'], w['display'])),None)
                if not ex: continue
                qid=f'MN-L{n:02d}-CX{wi+1:02d}'
                if qid in {z['id'] for z in used}: continue
                distract=ranked_meaning_distractors(w,n)
                opts=shuffle_options(w['meaning'],distract,f'L{n}-CX{wi}')
                item=q(qid,n,'vocabulary','contextual_expression',contextual_difficulty(n),
                    f'Trong câu 「{ex["ja"]}」, từ 「{w["display"]}」 được dùng với nghĩa nào?',ex['ja'],opts,w['meaning'],
                    f'「{w["display"]}」 có nghĩa là {w["meaning"]}; câu được trích từ dữ liệu Bài {n}.',[w['row'].get('source_order'),ex.get('source')])
                if item and item['id'] not in {z['id'] for z in used}:
                    add(item); context_count+=1; used_vocab_targets.add(w['display'])
        # 11–12. Paraphrase / nearest meaning using two different vocabulary entries.
        for i,w in enumerate([x for x in words if x['display'] not in used_vocab_targets][:2]):
            distract=ranked_meaning_distractors(w,n)
            opts=ranked_options(w['meaning'],distract,f'L{n}-P{i}')
            if opts:
                add(q(f'MN-L{n:02d}-P{i+1:02d}',n,'vocabulary','paraphrase',word_difficulty(w,n),
                      f'「{w["display"]}」に最も近い意味を選びなさい。',w['display'],opts,w['meaning'],
                      f'この語の意味は「{w["meaning"]}」です。',[w['row'].get('source_order')]))
                used_vocab_targets.add(w['display'])
        # 13–14. Usage / collocation from bracketed source notes, or context-based item.
        usage_pool=notes_words
        for i,w in enumerate(usage_pool[:2]):
            note=re.search(r'[\[［]([^\]］]+)[\]］]',w['raw'])
            usage=note.group(1).replace('～','…') if note else (w['row'].get('part_of_speech') or 'Cách dùng theo mục từ trong bài')
            opts=shuffle_options(usage,[re.search(r'[\[［]([^\]］]+)[\]］]',x['raw']).group(1).replace('～','…') for lesson_no,x in all_vocab if x is not w and level_of(lesson_no)==level_of(n) and re.search(r'[\[［][^\]］]*(?:～|〜)[^\]］]*[\]］]',x['raw'])],f'L{n}-U{i}')
            if opts:
                add(q(f'MN-L{n:02d}-U{i+1:02d}',n,'vocabulary','usage',contextual_difficulty(n),
                      f'Mục từ 「{w["display"]}」 được ghi chú sử dụng với cụm nào?',w['display'],opts,usage,
                      f'Mục từ 「{w["display"]}」 được ghi với ngữ cảnh/kết hợp 「{usage}」.',[w['row'].get('source_order')]))
                used_vocab_targets.add(w['display'])
        # 15–18. JLPT sentential grammar: identify/select correct pattern from examples.
        for i,g in enumerate(grams[:3]):
            distract=[x.get('title','') for lesson_no,x in all_grammar if x.get('title') and x.get('title')!=g.get('title') and lesson_no==n]
            distract += [x.get('title','') for lesson_no,x in all_grammar if x.get('title') and x.get('title')!=g.get('title') and abs(lesson_no-n)<=4]
            opts=shuffle_options(g.get('title',''),distract,f'L{n}-G{i}')
            if opts:
                add(q(f'MN-L{n:02d}-G{i+1:02d}',n,'grammar','sentential_grammar',grammar_difficulty(g,n),
                      f'Câu 「{g["example_ja"]}」 thể hiện mẫu ngữ pháp nào?',g['example_ja'],opts,g['title'],
                      f'{g["explanation"]} Mẫu: {g["pattern"]}',[g.get('source_order')]))
        # JLPT-style sentence composition (文の組み立て): reorder four source-backed chunks.
        ordering_example=next((e for e in supp.get('examples',[]) if len([seg for seg in e.get('segments',[]) if seg.get('text')])>=4),None)
        if ordering_example:
            raw_parts=[seg.get('text','').strip() for seg in ordering_example.get('segments',[]) if seg.get('text','').strip()]
            if len(raw_parts)>4:
                groups=[]; start=0
                for group_index in range(4):
                    remaining=len(raw_parts)-start; slots=4-group_index
                    take=(remaining+slots-1)//slots
                    groups.append(''.join(raw_parts[start:start+take])); start+=take
                chunks=groups
            else:
                chunks=raw_parts
            correct_order=' ｜ '.join(chunks)
            permutations=[list(p) for p in itertools.permutations(chunks) if list(p)!=chunks]
            random.Random(f'L{n}-ORDER').shuffle(permutations)
            distractors=[' ｜ '.join(p) for p in permutations[:12]]
            opts=shuffle_options(correct_order,distractors,f'L{n}-ORDER')
            if opts:
                correct_sentence=''.join(raw_parts)
                add(q(f'MN-L{n:02d}-SO01',n,'grammar','sentence_ordering',contextual_difficulty(n,4),
                    'Sắp xếp bốn cụm từ sau thành một câu tiếng Nhật đúng. Chọn thứ tự phù hợp nhất.',
                    ' ／ '.join(chunks),opts,correct_order,
                    f'Thứ tự đúng tạo thành câu: {correct_sentence} · Nghĩa: {ordering_example.get("meaning_vi", "")}',
                    [ordering_example.get('id')]))
        # JLPT-style practical translation: choose a Japanese sentence matching a Vietnamese cue.
        practice_translation=next((p for p in supp.get('practice',[]) if p.get('type')=='translation' and p.get('answer_japanese')),None)
        if practice_translation:
            answer=practice_translation['answer_japanese'].strip()
            lesson_level=level_of(n)
            distract=[p.get('answer_japanese','').strip() for lesson_no,p in all_practice if lesson_no!=n and level_of(lesson_no)==lesson_level and p.get('type')=='translation' and p.get('answer_japanese')]
            opts=shuffle_options(answer,distract,f'L{n}-TA')
            cue=re.sub(r'\s*\(vận dụng mẫu.*?\)\.?$', '', practice_translation.get('question_vi','')).strip()
            cue=re.sub(r'^Dịch sang tiếng Nhật:\s*', '', cue, flags=re.I).strip()
            if opts:
                add(q(f'MN-L{n:02d}-TA01',n,'reading','translation_application',contextual_difficulty(n,3),
                    f'Chọn câu tiếng Nhật diễn đạt đúng ý sau: {cue}',cue,opts,answer,
                    f'Câu mẫu trong phần luyện tập Bài {n}: {answer}.',[practice_translation.get('id')]))
        # 20. Grammar concept: identify the correct explanation of a lesson pattern.
        practice_grammar=next((p for p in supp.get('practice',[]) if p.get('type')=='explain_pattern' and p.get('answer_vi')),None)
        if practice_grammar:
            answer=practice_grammar['answer_vi'].strip()
            lesson_level=level_of(n)
            distract=[p.get('answer_vi','').strip() for lesson_no,p in all_practice if lesson_no!=n and level_of(lesson_no)==lesson_level and p.get('type')=='explain_pattern' and p.get('answer_vi')]
            opts=shuffle_options(answer,distract,f'L{n}-GE')
            pattern=re.sub(r'^Giải thích cách dùng mẫu\s*','',practice_grammar.get('question_vi','')).strip().rstrip('.')
            if opts:
                add(q(f'MN-L{n:02d}-GE01',n,'grammar','grammar_explanation',contextual_difficulty(n,3),
                    f'Mẫu ngữ pháp 「{pattern}」 diễn đạt/chức năng nào?',pattern,opts,answer,
                    f'Giải thích theo phần luyện tập Bài {n}: {answer}.',[practice_grammar.get('id')]))
        # 21. Sentence comprehension: translate one source-backed example, without duplicating the practice sentence.
        practice_answer=practice_translation.get('answer_japanese') if practice_translation else None
        comprehension_examples=[ex for ex in examples if ex.get('ja') and ex.get('ja')!=practice_answer]
        for i,ex in enumerate(comprehension_examples[:1]):
            distract=[x[2] for x in all_examples if x[2] and x[2]!=ex['meaning'] and x[0]!=n]
            distract += [x['meaning'] for x in words if x['meaning']!=ex['meaning']]
            opts=shuffle_options(ex['meaning'],distract,f'L{n}-S{i}')
            if opts:
                add(q(f'MN-L{n:02d}-S{i+1:02d}',n,'reading','short_sentence_comprehension',contextual_difficulty(n,3),
                      f'Câu 「{ex["ja"]}」 có nghĩa phù hợp nhất là gì?',ex['ja'],opts,ex['meaning'],
                      f'Bản dịch theo dữ liệu bài học: {ex["meaning"]}.',[ex.get('source')]))
        # Fill any shortfall using more distinct source-backed vocabulary/grammar tasks.
        # Prefer question types that have not yet been used much.
        serial=1
        while len(used)<20:
            candidate=None
            # More unique reverse-vocabulary prompts from unused terms.
            w=words[(serial-1)%len(words)]
            if w['display'] in used_vocab_targets:
                serial+=1
                if serial>200: break
                continue
            template_no=((serial-1)//len(words))%3
            prompts=[
                f'Ý nghĩa tiếng Việt chính xác nhất của 「{w["display"]}」 là gì?',
                f'Chọn bản dịch đúng cho mục từ 「{w["display"]}」 trong bài {n}.',
                f'「{w["display"]}」 tương ứng với cách diễn đạt nào sau đây?'
            ]
            distract=ranked_meaning_distractors(w,n)
            opts=ranked_options(w['meaning'],distract,f'L{n}-F{serial}')
            qid=f'MN-L{n:02d}-V{serial:02d}'
            candidate=q(qid,n,'vocabulary','vocabulary_selection',word_difficulty(w,n),
                prompts[template_no],w['display'],opts,w['meaning'],
                f'「{w["display"]}」 có nghĩa là {w["meaning"]}.',[w['row'].get('source_order')])
            add(candidate)
            if candidate: used_vocab_targets.add(w['display'])
            serial+=1
            if serial>200: break
        # Exact 20 and stable ordering; every lesson gets a unique static bank.
        if len(used)<20:
            raise RuntimeError(f'Lesson {n} only produced {len(used)} questions')
        out.extend(used[:20])
    return out

questions=make_bank()
lessons=[]
for n in range(1,51):
    qs=[x for x in questions if x['lesson']==n]
    lessons.append({'lesson':n,'total':len(qs),'questions':qs})
assert len(questions)==1000
assert all(len(x['questions'])==20 for x in lessons)
assert len({x['id'] for x in questions})==1000
for l in lessons:
    assert len({x['prompt'] for x in l['questions']})==20, (l['lesson'], [x['prompt'] for x in l['questions']])

question_type_counts=Counter(x['questionType'] for x in questions)
payload={'metadata':{'title':'Minna no Nihongo JLPT-style assessment bank','version':'1.2.0','lesson_count':50,'questions_per_lesson':20,'total_questions':1000,'question_type_count':len(question_type_counts),'question_types':dict(question_type_counts),'levels':{'1-25':'N5','26-50':'N4'},'question_style':'Original questions modeled on publicly described JLPT item categories; not copied from official JLPT papers.','source_datasets':['minna-textbook.json','minna-no-nihongo-50-lessons.json'],'generated_at':'2026-12-01'},'lessons':lessons}
(ROOT/'data/minna-assessment-bank.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding='utf-8')
print('generated',len(questions),'questions',len(lessons),'lessons')
from collections import Counter
print(Counter(q['questionType'] for q in questions))

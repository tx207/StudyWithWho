import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const course = JSON.parse(readFileSync(new URL('../data/minna_kanji_eigoban_536_units.json', import.meta.url), 'utf8'));
const dictionary = JSON.parse(readFileSync(new URL('../data/kanji_dictionary.json', import.meta.url), 'utf8'));
const cards = course.units.flatMap(unit => unit.kanji.map((kanji, position) => ({ id: kanji, kanji, position, source_unit: unit.unit })));
const state = { cards: {}, assessment: { sessions: [], progress: {}, recentQuestions: [] } };
let id = 0;
const sandbox = {
  console, Date, Math, Object, Array, String, Number, JSON, Set, Map, Intl,
  crypto: { randomUUID: () => `kanji-q-${++id}` },
  setInterval: () => 1, clearInterval() {},
  document: { querySelector: () => null, querySelectorAll: () => [] },
  KanjiMichiApp: { get state() { return state; }, get cards() { return cards; }, course, save() {}, showView() {} },
  kanjiDictionary: dictionary,
  __KANJI_ASSESSMENT_TEST__: true
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../assessment.js', import.meta.url), 'utf8'), sandbox);
const api = sandbox.__KANJI_ASSESSMENT_TEST_API__;
assert.ok(api);

const norm = value => String(value ?? '').normalize('NFKC').trim().toLocaleLowerCase();
const activeUnits = course.units.filter(unit => unit.type !== 'review');
for (const unit of activeUnits) {
  const questions = api.createQuestions('unit', { count: 20, units: [unit.unit] });
  assert.equal(questions.length, 20, `Kanji Unit ${unit.unit} should generate 20 questions`);
  assert.equal(new Set(questions.map(q => `${q.targetCard.source_unit}:${q.targetKanji}:${q.type}`)).size, 20, `Kanji Unit ${unit.unit} repeats a character/type pair`);
  assert.ok(questions.every(q => q.targetCard.source_unit === unit.unit), `Kanji Unit ${unit.unit} pulled a character from another Unit`);
  const invalid = questions.filter(q => !(q.options?.length === 4 && new Set(q.options.map(norm)).size === 4 && q.options.includes(q.answer)));
  assert.equal(invalid.length, 0, `Kanji Unit ${unit.unit} contains invalid options: ${JSON.stringify(invalid.map(q => ({kanji:q.targetKanji,type:q.type,answer:q.answer,options:q.options})))}`);
  assert.ok(new Set(questions.map(q => q.type)).size >= 3, `Kanji Unit ${unit.unit} needs multiple question formats`);
}

const combined = api.createQuestions('unit', { count: 20, units: [1, 2] });
assert.equal(combined.length, 40, 'Selecting two Units should create twenty questions per Unit');
assert.equal(combined.filter(q => q.targetCard.source_unit === 1).length, 20);
assert.equal(combined.filter(q => q.targetCard.source_unit === 2).length, 20);

const n5 = api.createQuestions('jlpt', { count: 20, level: 'N5' });
assert.equal(n5.length, 20, 'JLPT N5 mock should generate twenty questions from tagged cards');
assert.ok(n5.every(q => q.jlptLevel === 'N5'));
console.log(`Kanji Unit bank passed: ${activeUnits.length} Units × 20 questions, no within-Unit repeated character/type pairs, and multi-Unit allocation.`);

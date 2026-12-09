import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const cards = Array.from({ length: 30 }, (_, i) => ({ id: String.fromCodePoint(0x4e00 + i), kanji: String.fromCodePoint(0x4e00 + i), source_unit: Math.floor(i / 5) + 1, position: i % 5 }));
const dictionary = Object.fromEntries(cards.map((card, i) => [card.kanji, {
  on_readings: [String.fromCodePoint(0x30aa, 0x30f3) + i], kun_readings: [String.fromCodePoint(0x3042 + i)], meanings_en: [`meaning-${i}`, `gloss-${i}`],
  stroke_count: i + 1, jlpt: 4
}]));
const ambiguous = { ...cards[0], id: 'ambiguous', kanji: String.fromCodePoint(0x540c) };
cards.push(ambiguous);
dictionary[ambiguous.kanji] = { ...dictionary[cards[0].kanji], meanings_en: ['same'] };
const state = { cards: Object.fromEntries(cards.slice(0, 12).map(card => [card.id, { status: 'review', dueAt: Date.now() - 100, lastReviewed: Date.now() - 86400000 }])), assessment: { sessions: [], progress: {}, recentQuestions: [] } };
const sandbox = {
  console, Date, Math, Object, Array, String, Number, JSON, Set, Map, Intl,
  crypto: { randomUUID: () => `id-${Math.random()}` },
  setInterval: () => 1, clearInterval() {},
  document: { querySelector: () => null, querySelectorAll: () => [] },
  KanjiMichiApp: { get state() { return state; }, get cards() { return cards; }, save() {}, showView() {} },
  kanjiDictionary: dictionary, __KANJI_ASSESSMENT_TEST__: true
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../assessment.js', import.meta.url), 'utf8'), sandbox);
const api = sandbox.__KANJI_ASSESSMENT_TEST_API__;
assert.ok(api, 'Assessment test API should load');

const quick = api.createQuestions('quick', { count: 8 });
assert.equal(quick.length, 8, 'Quick Test should create eight questions');
assert.equal(new Set(quick.map(q => q.targetKanji)).size, 8, 'Quick Test should avoid duplicate Kanji placements');
assert.ok(quick.every(q => q.type && q.targetKanji && q.answer && q.acceptedAnswers?.length && q.jlptLevel && q.difficulty && q.skillTags.length), 'Question records need required assessment metadata');
assert.ok(quick.some(q => q.type.startsWith('handwriting_')), 'Quick Test should include self-writing');

const daily = api.createQuestions('daily', { count: 6 });
assert.equal(daily.length, 6, 'Daily Review should select due SRS cards');
assert.equal(new Set(daily.map(q => q.targetKanji)).size, 6, 'Daily Review should avoid duplicate Kanji placements');
assert.ok(daily.every(q => Number(q.targetKanji.codePointAt(0)) < 0x4e00 + 12), 'Daily Review should only use due cards');

const weekly = api.createQuestions('weekly', {});
assert.equal(weekly.length, 20, 'Weekly Test should create twenty questions');
assert.equal(new Set(weekly.map(q => q.targetKanji)).size, 20, 'Weekly Test should avoid duplicate Kanji');
assert.equal(weekly.filter(q => q.skillTags.includes('writing')).length, 6, 'Weekly Test writing allocation should be 30%');
assert.equal(weekly.filter(q => q.skillTags.includes('orthography')).length, 2, 'Weekly Test orthography allocation should be 10%');
assert.equal(weekly.filter(q => q.skillTags.includes('application')).length, 0, 'Application questions require unavailable vocabulary/context sources');
assert.equal(weekly.filter(q => q.skillTags.includes('recognition')).length, 9, 'Unavailable application slots should be reassigned to recognition');

const jlpt = api.createQuestions('jlpt', { count: 20, level: 'N5' });
assert.equal(jlpt.length, 20, 'JLPT mock should filter using the legacy N5 mapping');
assert.ok(jlpt.every(q => !q.type.startsWith('handwriting_') && q.jlptLevel === 'N5'), 'JLPT mock should use the selected level without free-writing prompts');

const multi = api.makeQuestion(cards[0], 'kanji_meaning');
assert.ok(api.accepts(multi, 'gloss-0'), 'All accepted meaning answers should score as correct');
assert.ok(!api.supported(cards[0], 'quick').includes('hiragana_kanji'), 'Ambiguous readings must not create context-free orthography questions');

console.log('Assessment generation checks passed: quick, daily SRS, weekly allocation, JLPT filtering, accepted answers, ambiguity guard.');

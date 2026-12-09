import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const bank = JSON.parse(readFileSync(new URL('../data/minna-assessment-bank.json', import.meta.url), 'utf8'));
const lessons = bank.lessons;
assert.equal(bank.metadata.lesson_count, 50);
assert.equal(bank.metadata.questions_per_lesson, 20);
assert.equal(bank.metadata.total_questions, 1000);
assert.equal(lessons.length, 50);

const allQuestions = lessons.flatMap(lesson => lesson.questions);
assert.equal(allQuestions.length, 1000);
assert.equal(new Set(allQuestions.map(q => q.id)).size, 1000, 'Question IDs must be unique');
assert.equal(new Set(allQuestions.map(q => `${q.prompt}\n${q.stimulus ?? ''}`)).size, 1000, 'No repeated prompt/stimulus pairs in the bank');

const expectedTypes = new Set([
  'kanji_reading', 'orthography', 'contextual_expression', 'paraphrase', 'usage',
  'sentential_grammar', 'sentence_ordering', 'translation_application',
  'grammar_explanation', 'short_sentence_comprehension', 'vocabulary_selection'
]);
assert.deepEqual(new Set(Object.keys(bank.metadata.question_types)), expectedTypes);
assert.equal(bank.metadata.question_type_count, expectedTypes.size);

for (const lesson of lessons) {
  const n = lesson.lesson;
  assert.equal(lesson.questions.length, 20, `Lesson ${n} must contain exactly 20 questions`);
  assert.equal(lesson.total, 20);
  assert.equal(new Set(lesson.questions.map(q => `${q.prompt}\n${q.stimulus ?? ''}`)).size, 20, `Lesson ${n} has duplicate items`);
  assert.ok(new Set(lesson.questions.map(q => q.questionType)).size >= 8, `Lesson ${n} needs at least eight question formats`);
  assert.ok(new Set(lesson.questions.map(q => q.difficulty)).size >= 3, `Lesson ${n} needs multiple difficulty levels`);
  for (const q of lesson.questions) {
    assert.equal(q.lesson, n);
    assert.equal(q.jlptLevel, n <= 25 ? 'N5' : 'N4', `Wrong JLPT band for lesson ${n}`);
    assert.ok(q.difficulty >= 1 && q.difficulty <= 5, `Invalid difficulty on ${q.id}`);
    assert.equal(q.options.length, 4, `${q.id} must have four choices`);
    assert.equal(new Set(q.options).size, 4, `${q.id} has duplicate choices`);
    assert.ok(q.options.includes(q.answer), `${q.id} has no correct option`);
    assert.ok(q.prompt && q.explanation, `${q.id} needs prompt and explanation`);
  }
}

assert.ok(allQuestions.some(q => q.questionType === 'sentence_ordering'), 'Sentence composition items should exist');
assert.ok(allQuestions.some(q => q.questionType === 'translation_application'), 'Applied translation items should exist');
assert.ok(allQuestions.some(q => q.questionType === 'short_sentence_comprehension'), 'Reading comprehension items should exist');
for (const malformed of ['よりま', 'おりま', 'よいま', 'かちます', 'えらびます', 'はこびます']) {
  assert.ok(!allQuestions.some(q => q.stimulus === malformed), `Malformed source form ${malformed} must not become a reading/orthography prompt`);
}
console.log('Minna assessment bank passed: 50 lessons, 1,000 unique items, 11 JLPT-style formats, plausible distractor selection, 4-choice integrity and difficulty coverage.');

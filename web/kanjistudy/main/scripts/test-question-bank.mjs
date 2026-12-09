// scripts/test-question-bank.mjs
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const bankPath = join(__dirname, '..', 'data', 'question-bank.json');

const bank = JSON.parse(readFileSync(bankPath, 'utf-8'));
const { passages, audios, questions, metadata } = bank;

const errors = [];

// --- Build lookup sets ---
const passageIds = new Set(passages.map(p => p.id));
const audioIds = new Set(audios.map(a => a.id));

// Special interaction types that use different field schemas
const MULTI_ANSWER_INTERACTIONS = new Set(['multi_blank', 'error_spot', 'tile_order']);

// --- Check required fields on every question ---
// Fields required for all questions
const alwaysRequired = ['id', 'module', 'questionType', 'jlptLevel', 'status', 'explanation'];
// Fields required only for standard single-answer questions
const standardRequired = ['options', 'answer'];

for (const q of questions) {
  for (const field of alwaysRequired) {
    if (q[field] === undefined || q[field] === null) {
      errors.push(`Question ${q.id ?? '(no id)'}: missing required field "${field}"`);
    }
  }
  // Special interaction types carry answers inside `blanks`, `correctOrder`, or `correction`
  const isSpecial = MULTI_ANSWER_INTERACTIONS.has(q.interaction);
  if (!isSpecial) {
    for (const field of standardRequired) {
      if (q[field] === undefined || q[field] === null) {
        errors.push(`Question ${q.id ?? '(no id)'}: missing required field "${field}"`);
      }
    }
  } else {
    // Validate interaction-specific fields
    if (q.interaction === 'multi_blank' && (!q.blanks || !Array.isArray(q.blanks) || q.blanks.length === 0)) {
      errors.push(`Question ${q.id}: multi_blank question missing "blanks" array`);
    }
    if (q.interaction === 'error_spot' && q.errorSegmentIndex === undefined) {
      errors.push(`Question ${q.id}: error_spot question missing "errorSegmentIndex"`);
    }
    if (q.interaction === 'tile_order' && (!q.correctOrder || !Array.isArray(q.correctOrder))) {
      errors.push(`Question ${q.id}: tile_order question missing "correctOrder" array`);
    }
  }
}

// --- Check no duplicate IDs ---
const seenIds = new Map();
for (const q of questions) {
  if (!q.id) continue;
  if (seenIds.has(q.id)) {
    errors.push(`Duplicate question id: "${q.id}" (first at index ${seenIds.get(q.id)})`);
  } else {
    seenIds.set(q.id, questions.indexOf(q));
  }
}

// --- Check passageId references ---
for (const q of questions) {
  if (q.passageId !== undefined) {
    if (!passageIds.has(q.passageId)) {
      errors.push(`Question ${q.id}: passageId "${q.passageId}" not found in passages array`);
    }
  }
}

// --- Check audioId references ---
for (const q of questions) {
  if (q.audioId !== undefined) {
    if (!audioIds.has(q.audioId)) {
      errors.push(`Question ${q.id}: audioId "${q.audioId}" not found in audios array`);
    }
  }
}

// --- Check reading questions have evidenceSentenceIds ---
for (const q of questions) {
  if (q.module === 'reading') {
    if (!q.evidenceSentenceIds || !Array.isArray(q.evidenceSentenceIds) || q.evidenceSentenceIds.length === 0) {
      errors.push(`Reading question ${q.id}: missing or empty "evidenceSentenceIds"`);
    }
  }
}

// --- Summary ---
console.log('=== Question Bank Test Summary ===');
console.log(`  Questions  : ${questions.length}`);
console.log(`  Passages   : ${passages.length}`);
console.log(`  Audios     : ${audios.length}`);
console.log(`  Version    : ${metadata.version}`);
console.log(`  Last updated: ${metadata.lastUpdated}`);
console.log('');

// Module breakdown
const byModule = {};
for (const q of questions) {
  byModule[q.module] = (byModule[q.module] ?? 0) + 1;
}
console.log('  By module:');
for (const [mod, count] of Object.entries(byModule)) {
  console.log(`    ${mod}: ${count}`);
}

// Level breakdown
const byLevel = {};
for (const q of questions) {
  byLevel[q.jlptLevel] = (byLevel[q.jlptLevel] ?? 0) + 1;
}
console.log('  By JLPT level:');
for (const [lvl, count] of Object.entries(byLevel)) {
  console.log(`    ${lvl}: ${count}`);
}

console.log('');

if (errors.length > 0) {
  console.error(`❌ ${errors.length} error(s) found:`);
  for (const e of errors) {
    console.error(`  • ${e}`);
  }
  process.exit(1);
} else {
  console.log('✅ All checks passed — question bank is valid.');
}

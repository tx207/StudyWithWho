// scripts/build-question-bank.mjs
import { pathToFileURL, fileURLToPath } from 'url';
import { writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const scratchDir = 'C:/Users/tx207/.gemini/antigravity/brain/6dc93c82-6c6c-4a27-a665-ad57fbe4a061/scratch';

const { vocabQuestions } = await import(pathToFileURL(`${scratchDir}/part1-vocab.mjs`).href);
const { grammarPassages, grammarQuestions } = await import(pathToFileURL(`${scratchDir}/part2-grammar.mjs`).href);
const { particlePassages, particleQuestions } = await import(pathToFileURL(`${scratchDir}/part3-particles.mjs`).href);
const { readingPassages, readingQuestions } = await import(pathToFileURL(`${scratchDir}/part4-reading.mjs`).href);
const { listeningAudios, listeningQuestions } = await import(pathToFileURL(`${scratchDir}/part5-listening.mjs`).href);

const passages = [...grammarPassages, ...particlePassages, ...readingPassages];
const audios = [...listeningAudios];
const questions = [...vocabQuestions, ...grammarQuestions, ...particleQuestions, ...readingQuestions, ...listeningQuestions];

const bank = {
  metadata: {
    version: '1.0.0',
    totalPassages: passages.length,
    totalAudios: audios.length,
    totalQuestions: questions.length,
    lastUpdated: new Date().toISOString(),
    modules: ['vocabulary', 'grammar', 'particle', 'reading', 'listening'],
    levels: ['N5', 'N4', 'N3', 'N2', 'N1']
  },
  passages,
  audios,
  questions
};

const outDir = join(__dirname, '..', 'data');
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'question-bank.json');
writeFileSync(outPath, JSON.stringify(bank, null, 2), 'utf-8');
console.log(`✅ question-bank.json written: ${questions.length} questions, ${passages.length} passages, ${audios.length} audios`);

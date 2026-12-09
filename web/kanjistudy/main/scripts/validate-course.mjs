import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'data', 'minna_kanji_eigoban_536_units.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const errors = [];
const units = data.units || [];
if (units.length !== 50) errors.push(`Số unit: cần 50, nhận ${units.length} (lệch ${units.length - 50})`);
for (let i = 0; i < units.length; i++) {
  const u = units[i];
  if (u.unit !== i + 1) errors.push(`Sai thứ tự/vắng unit tại vị trí ${i + 1}: unit ${u.unit}`);
  if (!Array.isArray(u.kanji)) errors.push(`Unit ${u.unit}: kanji không phải mảng`);
  else {
    const seen = new Set();
    for (const k of u.kanji) {
      if (typeof k !== 'string' || !k.trim()) errors.push(`Unit ${u.unit}: mục Kanji rỗng/không hợp lệ`);
      else if (k !== k.trim()) errors.push(`Unit ${u.unit}: khoảng trắng thừa ở mục ${JSON.stringify(k)}`);
      else if (seen.has(k)) errors.push(`Unit ${u.unit}: trùng mục ${k}`);
      seen.add(k);
    }
  }
}
const count = list => list.reduce((n, u) => n + (u.kanji?.length || 0), 0);
const v1 = count(units.filter(u => u.unit >= 1 && u.unit <= 20));
const review = units.filter(u => u.unit >= 21 && u.unit <= 23);
const v2 = count(units.filter(u => u.unit >= 24 && u.unit <= 50));
const all = units.flatMap(u => u.kanji || []);
const unique = new Set(all);
const placements = char => units.filter(u => u.kanji?.includes(char)).map(u => u.unit);
if (v1 !== 220) errors.push(`Quyển I: cần 220, nhận ${v1} (lệch ${v1 - 220})`);
if (review.length !== 3 || review.some(u => u.type !== 'review' || u.kanji.length !== 0)) errors.push('Unit 21–23 phải type=review và có 0 Kanji mới');
if (v2 !== 316) errors.push(`Unit 24–50: cần 316, nhận ${v2} (lệch ${v2 - 316})`);
if (all.length !== 536) errors.push(`Tổng quan hệ Unit–Kanji: cần 536, nhận ${all.length} (lệch ${all.length - 536})`);
if (unique.size !== 535) errors.push(`Kanji duy nhất: cần 535, nhận ${unique.size} (lệch ${unique.size - 535})`);
if (JSON.stringify(placements('有')) !== JSON.stringify([14, 38])) errors.push(`有 phải nằm ở Unit 14 và 38; nhận ${placements('有').join(', ') || 'không có'}`);
console.log(JSON.stringify({ file, units: units.length, volumeI: v1, reviewUnits: review.map(u => ({ unit: u.unit, type: u.type, newKanji: u.kanji?.length })), volumeII: v2, placements: all.length, uniqueKanji: unique.size, youPlacements: placements('有'), errors }, null, 2));
if (errors.length) process.exitCode = 1;

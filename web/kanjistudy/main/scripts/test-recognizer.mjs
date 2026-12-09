import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const listeners = [];
const context2d = new Proxy({}, { get: (obj, key) => obj[key] || (() => {}) , set: (obj,key,value) => (obj[key]=value,true) });
const canvas = { id:'engine-test', width:256, height:256, dataset:{strokeNumbers:'false'}, getContext:()=>context2d, getBoundingClientRect:()=>({left:0,top:0}), addEventListener(){} };
const document = { addEventListener:(...args)=>listeners.push(args), getElementById:id=>id==='engine-test'?canvas:null, createElement:()=>({select(){}}), body:{appendChild(){},removeChild(){}} };
const sandbox = { document, console, setTimeout, clearTimeout, Math, Array, Object, Number, String, JSON };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../vendor/kanjicanvas/kanji-canvas.min.js', import.meta.url),'utf8'),sandbox);
vm.runInContext(readFileSync(new URL('../vendor/kanjicanvas/ref-patterns.js', import.meta.url),'utf8'),sandbox);
const engine=sandbox.KanjiCanvas;
assert.ok(engine.refPatterns.length>1000,`Expected broad pattern set, got ${engine.refPatterns.length}`);
engine.init('engine-test');
const samples=['一','二','三','十','日','月','木','山'];
const outcomes=[];
for(const char of samples){
  const row=engine.refPatterns.find(pattern=>pattern[0]===char);
  if(!row) continue;
  engine['recordedPattern_engine-test'] = row[2].map(stroke=>stroke.map(point=>[...point]));
  const result=engine.recognize('engine-test').trim().split(/\s+/).filter(Boolean);
  outcomes.push({char,top:result[0]||'',top5:result.slice(0,5),foundInTop5:result.slice(0,5).includes(char)});
  assert.ok(result.length>0,`No prediction for reference vector ${char}`);
}
assert.ok(outcomes.length>=4,`Expected test vectors for simple kanji, got ${outcomes.length}`);
const top1=outcomes.filter(x=>x.top===x.char).length,top5=outcomes.filter(x=>x.foundInTop5).length;
assert.equal(top5,outcomes.length,'All reference vectors should appear in the engine top five');
console.log(JSON.stringify({patternCount:engine.refPatterns.length,referenceVectorChecks:outcomes.length,top1:`${top1}/${outcomes.length}`,top5:`${top5}/${outcomes.length}`,outcomes},null,2));

import test from 'node:test';
import assert from 'node:assert/strict';
import {checkedTime} from '../scripts/snapshot-time.mjs';
function reference(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value))return NaN;
 const t=Date.parse(value);if(!Number.isFinite(t))return NaN;
 const canonical=new Date(t).toISOString();
 if(value.length===24)return canonical===value?t:NaN;
 const fraction=value.length===20?'':value.slice(20,-1);
 return canonical===value.slice(0,19)+'.'+fraction.padEnd(3,'0')+'Z'?t:NaN;
}
test('fixed-width parser matches baseline for every Gregorian year and four precisions',()=>{
 let count=0;
 for(let y=0;y<=9999;y++)for(const date of ['01-01T00:00:00','02-29T12:34:56','12-31T23:59:59'])for(const fraction of ['','.1','.01','.123']){
  const value=String(y).padStart(4,'0')+'-'+date+fraction+'Z';assert.equal(checkedTime(value),reference(value),value);count++;
 }
 assert.equal(count,120000);
});
test('mutated timestamp fields and non-ASCII digits never bypass the previous strict parser',()=>{
 const valid='2026-12-11T12:34:56.123Z';let count=0;
 for(let pos=0;pos<valid.length;pos++)for(const ch of ['','0','9','-','.',':','Z','T','\n','\r',' ','\0','１','١','😀']){
  const value=valid.slice(0,pos)+ch+valid.slice(pos+1);assert.equal(checkedTime(value),reference(value),JSON.stringify(value));count++;
 }
 assert.equal(count,360);
 for(const value of [undefined,null,0,NaN,{},[],[valid],new String(valid)])assert.equal(checkedTime(value),reference(value));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {checkedTime} from '../scripts/snapshot-time.mjs';
// Reference is the previously shipped strict round-trip algorithm.
function reference(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value))return NaN;
 const t=Date.parse(value);if(!Number.isFinite(t))return NaN;
 const canonical=value.replace(/(?:\.(\d{1,3}))?Z$/,(_,fraction)=>'.'+(fraction||'').padEnd(3,'0')+'Z');
 return new Date(t).toISOString()===canonical?t:NaN;
}
test('canonical fast path matches the previous strict parser across calendar and fraction boundaries',()=>{
 let count=0;
 for(const year of ['0000','0001','0099','1900','2000','2024','2026','9999'])for(const month of ['00','01','02','04','12','13'])for(const day of ['00','01','28','29','30','31','32'])for(const clock of ['00:00:00','23:59:59','24:00:00','00:60:00','00:00:60'])for(const f of ['','.0','.1','.01','.123','.999','.0000']){const value=`${year}-${month}-${day}T${clock}${f}Z`;assert.equal(checkedTime(value),reference(value),value);count++}
 assert.equal(count,11760);
 for(const value of [null,0,[],{},['2026-12-11T00:00:00Z'],'2026-12-11','2026-12-11T00:00:00+00:00','2026-12-11T00:00:00Z\n'])assert.equal(checkedTime(value),reference(value));
});

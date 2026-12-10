import test from 'node:test';
import assert from 'node:assert/strict';
import {sortFeed} from '../public/core.mjs';
test('optimized sorting preserves live priority, upcoming order and duplicate winner',()=>{const r=(id,state,date)=>({id,state,date});const rows=[r('a','vod','2026-12-10T12:00:00Z'),r('a','live','2026-12-10T11:00:00Z'),r('b','upcoming','2026-12-10T14:00:00Z'),r('c','upcoming','2026-12-10T13:00:00Z'),r('d','video','2026-12-10T12:00:00Z'),r('d','video','2026-12-10T10:00:00Z')];assert.deepEqual(sortFeed(rows),[rows[1],rows[3],rows[2],rows[4]])});

import test from 'node:test';
import assert from 'node:assert/strict';
import {filterDirectory,discoveryStatus} from '../public/channel-view.mjs';
test('Directory search and favorites',()=>{const rows=[{name:'HAKON',creator:'hakon',platform:'twitch'},{name:'Example',creator:'example',platform:'youtube'}];assert.equal(filterDirectory(rows,'hakon',false,[]).length,1);assert.equal(filterDirectory(rows,'twitch',true,['hakon']).length,1);assert.equal(filterDirectory(rows,'',true,[]).length,0)});
test('Discovery health',()=>{const now=Date.parse('2026-12-10T00:00:00Z');assert.match(discoveryStatus(null,now),/Noch keine/);assert.match(discoveryStatus({checkedAt:new Date(now).toISOString(),status:'ok',found:1},now),/1 bestätigte/);assert.match(discoveryStatus({checkedAt:new Date(now).toISOString()},now+3600000),/überfällig/)});

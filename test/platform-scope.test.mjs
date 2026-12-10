import test from 'node:test';
import assert from 'node:assert/strict';
import {validChannels,reconcile} from '../public/feed-state.mjs';
import {safeLink} from '../public/core.mjs';
const channel={id:'example',name:'Example',creator:'example',language:'de',enabled:true,evidence:'https://example.invalid/',verifiedAt:'2026-12-10'};
test('registry accepts only YouTube and Twitch',()=>{const y={...channel,platform:'youtube',id:'UC'+'a'.repeat(22),url:'https://www.youtube.com/channel/UC'+'a'.repeat(22)},t={...channel,platform:'twitch',url:'https://www.twitch.tv/example'};assert.equal(validChannels([y,t]).length,2);assert.throws(()=>validChannels([{...channel,platform:'kick',url:'https://kick.com/example'}]))});
test('legacy platform URLs cannot enter the feed',()=>{assert.equal(safeLink({platform:'kick',url:'https://kick.com/example'}),false);assert.equal(safeLink({platform:'youtube',url:'https://www.youtube.com/watch?v=abcdefghijk'}),true);assert.equal(safeLink({platform:'twitch',url:'https://www.twitch.tv/example'}),true)});
test('legacy archive entries are removed while supported IDs survive',()=>{const now='2026-12-10T00:00:00Z';const archive=['kick-stream-1','youtube-abcdefghijk','twitch-stream-42'].map(id=>({id,lastSeen:now}));assert.deepEqual(reconcile({archive},[],now).archive.map(x=>x.id),['youtube-abcdefghijk','twitch-stream-42'])});

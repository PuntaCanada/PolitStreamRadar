import {writeFile} from 'node:fs/promises';
import {buildEdgeFixtures} from './edge-proof-fixtures.mjs';
const fixtures=buildEdgeFixtures();
await writeFile(new URL('../edge-proof.review.json',import.meta.url),JSON.stringify(fixtures),{flag:'wx'});
console.log('Local synthetic KV upload candidate only: '+fixtures.length+' keys. No cloud requests.');

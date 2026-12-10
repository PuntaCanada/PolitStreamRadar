import test from 'node:test';
import {favoriteList,toggleFavorite,groupStreams,dailyQuota,feedTopic} from '../public/features.mjs';
async function phase3checks(){
 const a={id:"a",creator:"same",platform:"youtube"},b={id:"b",creator:"same",platform:"twitch"};
 const checks=[
 ["Favorites malformed",favoriteList("{").length===0],
 ["Favorites unique",favoriteList('["same","same","<script>"]').join()==="same"],
 ["Favorite toggles",toggleFavorite(toggleFavorite([],"same"),"same").length===0],
 ["Never guess multistream",groupStreams([a,b],[]).length===2],
 ["Explicit multistream",groupStreams([a,b],[["a","b"]]).length===1],
 ["Reject cross creator",groupStreams([a,{...b,creator:"other"}],[["a","b"]]).length===2],
 ["Daily quota",dailyQuota(11,10)===3312],
 ["Official topic",feedTopic("UCcoQ3WG2J_Xjwwyt-sJqh-w").endsWith("UCcoQ3WG2J_Xjwwyt-sJqh-w")]
 ];
 for(const [name,ok] of checks)if(!ok)throw Error(name);
 return checks.map(x=>x[0]);
}
test('Phase 3: favorites, explicit grouping and quota',async()=>phase3checks());

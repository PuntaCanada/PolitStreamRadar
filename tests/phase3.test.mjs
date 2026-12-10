import test from 'node:test';
import {kick,collectKick,favoriteList,toggleFavorite,groupStreams,dailyQuota,feedTopic} from '../public/features.mjs';
async function phase3checks(){
 const c={id:"example",name:"Example",platform:"kick"},v={id:"12345678-abcd-1234-abcd-123456789abc",channel:{slug:"example"},broadcaster_user:{id:42},title:"Live",started_at:"2026-12-10T00:00:00Z"};
 const row=kick(v,{...c,broadcasterId:42});
 const requests=[];
 const r=await collectKick(async(path,params)=>{requests.push([path,params]);return path.endsWith("/channels")?{data:[{slug:"example",broadcaster_user_id:42,stream:{is_live:true}}]}:requests.length===2?{data:[],pagination:{next_cursor:"next"}}:{data:[v],pagination:{}}},[c]);
 const missing=await collectKick(async path=>path.endsWith("/channels")?{data:[{slug:"example",broadcaster_user_id:42,stream:{is_live:true}}]}:{data:[],pagination:{}},[c]);
 const offline=await collectKick(async()=>({data:[{slug:"example",broadcaster_user_id:42,stream:{is_live:false}}]}),[c]);
 const a={id:"a",creator:"same",platform:"youtube"},b={id:"b",creator:"same",platform:"twitch"};
 const checks=[
 ["Kick UUID",row.id==="kick-stream-"+v.id],
 ["Reject wrong broadcaster",kick(v,{...c,broadcasterId:43})===null],
 ["Reject wrong slug",kick(v,{...c,id:"other",broadcasterId:42})===null],
 ["Paginated v2 match",r[0].status==="ok"&&r[0].rows[0].id===row.id&&requests[2][1][0][1]==="next"],
 ["Missing live remains unknown",missing[0].status==="error"&&missing[0].rows.length===0],
 ["Confirmed offline",offline[0].status==="ok"&&offline[0].rows.length===0],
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
test('Phase 3: Kick fixtures, favorites, explicit grouping and quota',async()=>phase3checks());

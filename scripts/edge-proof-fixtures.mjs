// Offline generator. Only synthetic strings, no requests or cloud writes.
import {EDGE_MAX_BYTES,EDGE_PREFIX,EDGE_STAMP,EDGE_SMALL,EDGE_CORRUPT,edgeItem} from './edge-proof.mjs';
export function buildEdgeFixtures(){
 const small=JSON.parse(EDGE_SMALL),stamp=Date.parse(EDGE_STAMP);
 function max(unique){
  const data={...small,items:Array.from({length:300},(_,i)=>edgeItem(i)),archive:Array.from({length:26000},(_,i)=>({id:'youtube-'+String(i+300).padStart(11,'0'),lastSeen:unique?new Date(stamp-i*1000).toISOString():EDGE_STAMP})),padding:''};
  const raw=JSON.stringify(data),remaining=EDGE_MAX_BYTES-raw.length;
  if(remaining<0||/[^\x00-\x7f]/.test(raw))throw Error('Invalid synthetic fixture size');
  data.padding='x'.repeat(remaining);const body=JSON.stringify(data);if(body.length!==EDGE_MAX_BYTES)throw Error('Unexpected size');return body;
 }
 const repeated=max(false),unique=max(true),oversize=unique.slice(0,-2)+'x"}';
 if(oversize.length!==EDGE_MAX_BYTES+1)throw Error('Unexpected oversize fixture');
 return Object.entries({small:EDGE_SMALL,'max-repeat':repeated,'max-unique':unique,oversize,corrupt:EDGE_CORRUPT}).map(([id,value])=>({key:EDGE_PREFIX+id,value,expiration_ttl:3600}));
}

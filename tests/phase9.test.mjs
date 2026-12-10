import test from 'node:test';
import {subscriptionAction} from '../scripts/operations.mjs';
import {discoveryChannel} from '../scripts/discovery.mjs';
function phase9Checks(){
 const n=Date.parse("2026-12-10T00:00:00Z"),c={id:"x",platform:"youtube",enabled:true};
 const cases=[["5 minute discovery gate",discoveryChannel([c],n)===c&&discoveryChannel([c],n+300000)===null&&discoveryChannel([c],n+600000)===null&&discoveryChannel([c],n+900000)===null&&discoveryChannel([c],n+1200000)===c],["Expired pending subscription removed",subscriptionAction([{channel_id:"a",expires_at:0,pending_mode:"subscribe",pending_until:n-1,retry_after:n-1}],[],n)?.mode==="unsubscribe"],["Backoff respected",subscriptionAction([{channel_id:"a",expires_at:0,pending_mode:"subscribe",pending_until:n-1,retry_after:n+1}],[],n)===null]];
 for(const [name,ok] of cases)if(!ok)throw Error(name);return cases.map(x=>x[0])
}
test('Five minute cron and expired subscription removal',()=>phase9Checks());

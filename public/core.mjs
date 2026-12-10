import {durationSeconds,twitchDuration} from './media.mjs';
export function youtube(v) {
 if(!/^[\w-]{11}$/.test(v.id||"")||v.status?.privacyStatus!=="public"||!v.snippet?.title||!v.snippet?.channelId)return null;
 const s=v.snippet,d=v.liveStreamingDetails||{},state=d.actualEndTime?"vod":d.actualStartTime?(s.liveBroadcastContent==="live"?"live":"unknown"):d.scheduledStartTime&&s.liveBroadcastContent==="upcoming"?"upcoming":"video",date=d.actualStartTime||(state==="upcoming"?d.scheduledStartTime:s.publishedAt);
 if(!Number.isFinite(Date.parse(date)))return null;
 return {id:"youtube-"+v.id,platform:"youtube",channelId:s.channelId,channel:s.channelTitle||s.channelId,title:s.title,state,date,duration:state==="video"||state==="vod"?durationSeconds(v.contentDetails?.duration):null,url:"https://www.youtube.com/watch?v="+v.id};
}

export function twitch(v,c,live=false){
 const id=live?v.id:(v.stream_id||v.id),date=live?v.started_at:v.published_at||v.created_at;
 if(!/^\d+$/.test(String(id))||!/^[a-zA-Z0-9_]+$/.test(c.login)||!v.title||!Number.isFinite(Date.parse(date))||!live&&!/^\d+$/.test(String(v.id)))return null;
 return {id:"twitch-"+(live||v.stream_id?"stream-":"video-")+id,platform:"twitch",channelId:String(c.id),channel:c.name||c.login,title:v.title,state:live?"live":v.type==="archive"?"vod":"video",date,duration:live?null:twitchDuration(v.duration),url:live?"https://www.twitch.tv/"+c.login:"https://www.twitch.tv/videos/"+v.id};
}

export function safeLink(x){
 return typeof x.url==="string"&&x.url===x.url.trim()&&(x.platform==="youtube"&&/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(x.url)||x.platform==="twitch"&&/^https:\/\/www\.twitch\.tv\/(?:[a-zA-Z0-9_]+|videos\/\d+)$/.test(x.url));
}

// Preserve the same duplicate winner rules for sorted and unsorted output.
export function dedupeFeed(rows){
 const m=new Map();
 for(const x of rows){if(!x)continue;const old=m.get(x.id);if(!old||x.state==='live'||old.state!=='live'&&Date.parse(x.date)>Date.parse(old.date))m.set(x.id,x)}
 return [...m.values()];
}
export function sortFeed(rows){
 const rank={live:0,upcoming:1,video:2,vod:2,unknown:2};
 return dedupeFeed(rows).map(row=>({row,date:Date.parse(row.date)})).sort((a,b)=>rank[a.row.state]-rank[b.row.state]||(a.row.state==='upcoming'?a.date-b.date:b.date-a.date)||a.row.id.localeCompare(b.row.id)).map(x=>x.row);
}

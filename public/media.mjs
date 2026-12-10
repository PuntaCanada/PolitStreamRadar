export function xmlText(s){
 return s.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi,m=>{
  const t=m.slice(1,-1),names={amp:"&",lt:"<",gt:">",quot:'"',apos:"'"};
  if(Object.hasOwn(names,t))return names[t];
  if(t[0]!=="#")return m;
  const n=t[1]?.toLowerCase()==="x"?parseInt(t.slice(2),16):Number(t.slice(1));
  return Number.isInteger(n)&&n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):"�";
 });
}

export function atomEntries(xml,c){
 if(typeof xml!=="string"||xml.length>250000||/<!DOCTYPE|<!ENTITY/i.test(xml)||!/<feed(?:\s|>)/.test(xml)||!/<\/feed>\s*$/.test(xml)||!xml.includes('xmlns="http://www.w3.org/2005/Atom"')||!xml.includes('xmlns:yt="http://www.youtube.com/xml/schemas/2015"'))throw Error("Invalid Atom feed");
 const read=(str,tag)=>{const m=str.match(new RegExp("<"+tag+"(?:\\s[^>]*)?>([^<]*)<\\/"+tag+">"));return m?xmlText(m[1]).trim():""};
 const header=xml.split(/<entry(?:\s|>)/)[0];
 if(read(header,"yt:channelId")!==c.id)throw Error("Unexpected feed channel");
 const out=[],seen=new Set();
 for(const match of xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/g)){
  const entry=match[1],id=read(entry,"yt:videoId"),channelId=read(entry,"yt:channelId"),title=read(entry,"title"),date=read(entry,"published");
  if(channelId!==c.id||!/^[\w-]{11}$/.test(id)||!title||!Number.isFinite(Date.parse(date)))throw Error("Invalid feed entry");
  if(seen.has(id))continue;seen.add(id);
  out.push({id:"youtube-"+id,platform:"youtube",channelId:c.id,channel:c.name,title:title.slice(0,300),state:"unknown",date,url:"https://www.youtube.com/watch?v="+id});
  if(out.length>=15)break;
 }
 return out;
}

export function durationSeconds(value){
 if(typeof value!=="string")return null;
 const m=value.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
 if(!m||!m.slice(1).some(x=>x!==undefined))return null;
 const n=Number(m[1]||0)*86400+Number(m[2]||0)*3600+Number(m[3]||0)*60+Number(m[4]||0);
 return Number.isSafeInteger(n)&&n>=0&&n<=31536000?n:null;
}

export function twitchDuration(value){if(typeof value!=="string")return null;const m=value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);if(!m||!m.slice(1).some(x=>x!==undefined))return null;return durationSeconds("PT"+(m[1]||0)+"H"+(m[2]||0)+"M"+(m[3]||0)+"S")}

export function durationLabel(n){if(!Number.isSafeInteger(n)||n<=0)return "";const h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return (h?h+":":"")+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")}

export function thumbnail(row){
 if(row.platform==="youtube"&&/^youtube-[\w-]{11}$/.test(row.id)&&row.url==="https://www.youtube.com/watch?v="+row.id.slice(8))return "https://i.ytimg.com/vi/"+row.id.slice(8)+"/mqdefault.jpg";
 return null;
}

export function budgetedFetch(fetcher,limit=44){
 let count=0;
 return async (...args)=>{if(count>=limit)throw Error("Subrequest budget exhausted");count++;return fetcher(...args)};
}

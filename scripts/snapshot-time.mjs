// Internally generated snapshot/check timestamps must be real ISO UTC strings.
export function checkedTime(value){
 if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value))return NaN;
 const t=Date.parse(value);if(!Number.isFinite(t))return NaN;
 const canonical=new Date(t).toISOString();
 if(value.length===24)return canonical===value?t:NaN;
 const fraction=value.length===20?'':value.slice(20,-1);
 return canonical===value.slice(0,19)+'.'+fraction.padEnd(3,'0')+'Z'?t:NaN;
}
export function contentTime(value){
 if(typeof value!=='string')return NaN;
 const m=value.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/);
 if(!m)return NaN;
 const y=Number(m[1]),month=Number(m[2]),day=Number(m[3]),leap=y%4===0&&(y%100!==0||y%400===0);
 if(month<1||month>12||day<1||day>[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1]||Number(m[4])>23||Number(m[5])>59||Number(m[6])>59)return NaN;
 return Date.parse(value);
}
export function requireClock(now){if(!Number.isSafeInteger(now)||now<0||now>8640000000000000)throw Error('invalid_clock')}

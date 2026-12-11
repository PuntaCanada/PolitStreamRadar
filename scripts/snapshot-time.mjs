// Internally generated snapshot/check timestamps must be real ISO UTC strings.
// Fixed-width decimal fields, with no Date object or canonical string allocation.
function decimal(value,start,length){
 let n=0;
 for(let i=start;i<start+length;i++){const d=value.charCodeAt(i)-48;if(!(d>=0&&d<=9))return NaN;n=n*10+d;}
 return n;
}
const monthDays=[31,28,31,30,31,30,31,31,30,31,30,31];
export function checkedTime(value){
 if(typeof value!=='string')return NaN;
 const len=value.length;
 if((len!==20&&(len<22||len>24))||value[4]!=='-'||value[7]!=='-'||value[10]!=='T'||value[13]!==':'||value[16]!==':'||value[len-1]!=='Z'||len!==20&&value[19]!=='.')return NaN;
 const y=decimal(value,0,4),m=decimal(value,5,2),d=decimal(value,8,2),h=decimal(value,11,2),min=decimal(value,14,2),sec=decimal(value,17,2);
 const leap=y%4===0&&(y%100!==0||y%400===0);
 const ms=len===20?0:decimal(value,20,len-21)*(len===22?100:len===23?10:1);
 if(!(y>=0&&m>=1&&m<=12&&d>=1&&d<=monthDays[m-1]+(m===2&&leap?1:0)&&h>=0&&h<=23&&min>=0&&min<=59&&sec>=0&&sec<=59&&ms>=0))return NaN;
 // Date.UTC maps years 0..99 to 1900..1999; shift by one Gregorian cycle.
 return y<100?Date.UTC(y+400,m-1,d,h,min,sec,ms)-12622780800000:Date.UTC(y,m-1,d,h,min,sec,ms);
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

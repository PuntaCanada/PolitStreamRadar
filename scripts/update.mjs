import {readFile,writeFile,rename} from 'node:fs/promises';
import {collect} from './collect.mjs';
const config=JSON.parse(await readFile(new URL('../config/channels.json',import.meta.url),'utf8'));
const out=new URL('../public/data/feed.json',import.meta.url),old=JSON.parse(await readFile(out,'utf8'));
const data=await collect(config,old,process.env,fetch);
const tmp=new URL('../public/data/feed.tmp',import.meta.url);await writeFile(tmp,JSON.stringify(data,null,2)+'\n');await rename(tmp,out);
if(data.sources.some(s=>s.status==='error'))process.exitCode=1;

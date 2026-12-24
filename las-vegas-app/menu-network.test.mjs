import assert from 'node:assert/strict';
import {menu} from './api.js';
const original=globalThis.fetch,calls=[],pending=[];
let published=true;
globalThis.fetch=(url)=>{calls.push(url);return new Promise(resolve=>pending.push(()=>resolve({ok:true,json:async()=>url.includes('/restaurants?')?(published?[{id:'4b474d4e-d709-4f53-a7c4-ad95feec63b9',slug:'las-vegas'}]:[]):[]})))};
try{
 const first=menu();assert.equal(calls.length,6,'All independent reads must start before any response');pending.splice(0).forEach(r=>r());assert.equal((await first).restaurant.slug,'las-vegas');
 published=false;const second=menu();assert.equal(calls.length,12,'Fresh reads must not reuse cached prices');pending.splice(0).forEach(r=>r());await assert.rejects(second,e=>e.unavailable===true);
 console.log('Parallel menu reads and mandatory fresh publication check passed');
}finally{globalThis.fetch=original}

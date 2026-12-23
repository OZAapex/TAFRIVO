// Shared, dependency-free order and local opening-hour rules. Expo Metro supports .mjs.
export const MAX_SALADS = 8;
export const MAX_QUANTITY = 99;
export const PAGER_LIMITS = {lines:12, perLine:20, totalQuantity:40, totalILS:3000};
const WEEK = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const TIME_RE=/^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export function cartKey(itemId,bread='',saladIds=[]) {
  const ids=[...new Set(saladIds)].sort();
  return ids.length?itemId+'|'+bread+'|'+ids.join(','):bread?itemId+'|'+bread:itemId;
}
export function parseCartKey(value) {
  const [id,bread='',selected='']=String(value).split('|');
  return {id,bread:bread==='wrap'||bread==='baguette'?bread:'',saladIds:selected.split(',').filter(Boolean)};
}
export function cartRows(cart,items,saladOptions) {
  return Object.entries(cart||{}).flatMap(([key,quantity])=>{
    const {id,bread,saladIds}=parseCartKey(key);
    const item=(items||[]).find(x=>x.id===id);
    const qty=Number(quantity);
    if(!item||!Number.isInteger(qty)||qty<=0||qty>MAX_QUANTITY)return [];
    const salads=saladIds.map(k=>(saladOptions||[]).find(x=>x.id===k)).filter(Boolean);
    return [{key,item,option:bread,saladIds,salads,q:qty}];
  });
}
export function selectionsValid(row,item,saladOptions) {
  return !!item&&Number(item.price_ils)===Number(row.item.price_ils)
    &&!!item.bread_choices_enabled===!!row.item.bread_choices_enabled
    &&!!item.salad_choices_enabled===!!row.item.salad_choices_enabled
    &&variantValid(row,item,saladOptions);
}
function variantValid(row,item,saladOptions) {
  if(!item||!item.is_available||!Number.isFinite(Number(item.price_ils))||Number(item.price_ils)<0)return false;
  if(item.bread_choices_enabled&&!['wrap','baguette'].includes(row.option))return false;
  if(!item.bread_choices_enabled&&row.option)return false;
  if(!item.salad_choices_enabled&&row.saladIds.length)return false;
  if(row.saladIds.length>MAX_SALADS||new Set(row.saladIds).size!==row.saladIds.length)return false;
  return row.saladIds.every(id=>(saladOptions||[]).some(s=>s.id===id&&s.is_available));
}
export function mergeCartVariant(cart,oldKey,updatedKey) {
  const next={...cart},qty=Number(next[oldKey]||0);
  if(!qty||oldKey===updatedKey)return next;
  const combined=Number(next[updatedKey]||0)+qty;
  if(combined>MAX_QUANTITY)return next; // never discard quantities silently
  delete next[oldKey];
  next[updatedKey]=combined;
  return next;
}
export function reconcileCart(cart,previousMenu,freshMenu) {
  const previousRows=cartRows(cart,previousMenu?.items,previousMenu?.salads);
  const freshRows=cartRows(cart,freshMenu?.items,freshMenu?.salads);
  const kept=freshRows.filter(row=>variantValid(row,row.item,freshMenu?.salads));
  const next=Object.fromEntries(kept.map(row=>[row.key,row.q]));
  const changed=Object.keys(cart||{}).length!==kept.length || previousRows.some(row=>!selectionsValid(row,freshMenu?.items?.find(item=>item.id===row.item.id),freshMenu?.salads));
  return {cart:next,changed};
}
export function fitsPager(rows) {
  return rows.length>0 && rows.length<=PAGER_LIMITS.lines && rows.every(row=>Number.isInteger(row.q)&&row.q>0&&row.q<=PAGER_LIMITS.perLine)
    && rows.reduce((sum,row)=>sum+row.q,0)<=PAGER_LIMITS.totalQuantity
    && rows.reduce((sum,row)=>sum+row.q*Number(row.item.price_ils),0)<=PAGER_LIMITS.totalILS;
}
export function validWeek(week) {
  return Array.isArray(week)&&week.length===7&&week.every(day=>
    day&&typeof day==='object'&&typeof day.closed==='boolean'&&
    (day.closed||(TIME_RE.test(day.open)&&TIME_RE.test(day.close)&&day.open!==day.close))
  );
}
function minute(v){return Number(v.slice(0,2))*60+Number(v.slice(3,5));}
export function israelDayAndMinute(date=new Date()) {
  const parts=new Intl.DateTimeFormat('en-US',{
    timeZone:'Asia/Jerusalem',weekday:'short',hour:'2-digit',
    minute:'2-digit',hourCycle:'h23'
  }).formatToParts(date);
  const value=type=>parts.find(x=>x.type===type)?.value;
  return {day:WEEK.indexOf(value('weekday')),minute:Number(value('hour'))*60+Number(value('minute'))};
}
export function openingStatus(schedule,date=new Date()) {
  if(!validWeek(schedule))return {configured:false,open:true};
  const {day,minute:now}=israelDayAndMinute(date);
  if(day<0)return {configured:true,open:false};
  const today=schedule[day],prev=schedule[(day+6)%7];
  if(!prev.closed&&minute(prev.close)<minute(prev.open)&&now<minute(prev.close)){
    return {configured:true,open:true,closes:prev.close,overnight:true,day};
  }
  if(!today.closed&&now>=minute(today.open)&&(
    minute(today.close)<minute(today.open)||now<minute(today.close)
  )){
    return {configured:true,open:true,closes:today.close,day};
  }
  for(let delta=0;delta<=7;delta++){
    const i=(day+delta)%7,d=schedule[i];
    if(d.closed||(delta===0&&now>=minute(d.open)))continue;
    return {configured:true,open:false,next:{day:i,open:d.open}};
  }
  return {configured:true,open:false};
}

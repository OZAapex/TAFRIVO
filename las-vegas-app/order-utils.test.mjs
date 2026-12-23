import assert from 'node:assert/strict';
import {cartKey,parseCartKey,cartRows,selectionsValid,mergeCartVariant,openingStatus,validWeek,reconcileCart,fitsPager} from './order-utils.mjs';

const saladA={id:'a',name_ar:'حمص',is_available:true};
const saladB={id:'b',name_ar:'مخلل',is_available:true};
const dish={id:'dish',name_ar:'برجر',price_ils:42,is_available:true,bread_choices_enabled:false,salad_choices_enabled:true};
const wraps={...dish,id:'wrap',bread_choices_enabled:true};
assert.equal(cartKey('dish','',['b','a','a']),'dish||a,b');
assert.deepEqual(parseCartKey('dish||a,b'),{id:'dish',bread:'',saladIds:['a','b']});
assert.equal(cartKey('wrap','baguette',['a']),'wrap|baguette|a');
assert.equal(cartKey('wrap','wrap',[]),'wrap|wrap');
const cart={['dish||a,b']:2,['dish||b']:1};
const rows=cartRows(cart,[dish],[saladA,saladB]);
assert.equal(rows.length,2);
assert.equal(rows[0].salads.length,2);
assert.equal(rows[0].q,2);
assert.ok(selectionsValid(rows[0],dish,[saladA,saladB]));
assert.equal(selectionsValid(rows[0],{...dish,price_ils:45},[saladA,saladB]),false,'changed price must block');
assert.equal(selectionsValid(rows[0],dish,[saladA]),false,'unavailable topping blocks stale order');
assert.equal(selectionsValid(rows[0],{...dish,salad_choices_enabled:false},[saladA,saladB]),false);
assert.deepEqual(mergeCartVariant(cart,'dish||a,b','dish||b'),{'dish||b':3},'cart edit merges quantities');
assert.deepEqual(mergeCartVariant(cart,'dish||a,b','dish||a,b'),cart,'no-op edit preserves cart');
const schedules=[{closed:true},...Array.from({length:6},()=>({closed:false,open:'10:00',close:'00:30'}))];
assert.ok(validWeek(schedules));
assert.equal(openingStatus(null).open,true,'not configured means no blocking');
for(const [date,expected,desc] of [
 ['2026-12-13T12:00:00+02:00',false,'Sunday closed'],
 ['2026-12-14T09:59:00+02:00',false,'before opening'],
 ['2026-12-14T10:00:00+02:00',true,'at opening'],
 ['2026-12-14T23:59:00+02:00',true,'late night'],
 ['2026-12-15T00:15:00+02:00',true,'overnight'],
 ['2026-12-15T00:30:00+02:00',false,'close exactly'],
 ['2026-12-13T00:15:00+02:00',true,'Saturday continues to Sunday'],
 ['2026-12-13T00:30:00+02:00',false,'Saturday finally ends'],
 ['2026-07-06T09:59:00+03:00',false,'summer clock before opening'],
 ['2026-07-06T10:00:00+03:00',true,'summer clock opening'],
]){
  assert.equal(openingStatus(schedules,new Date(date)).open,expected,desc);
}
console.log('LAS VEGAS native business rules: all tests passed');

// Release regressions: menu changes require user review; stale sides are removed,
// but updated prices keep quantities. Never lose quantity during a merge.
const oldMenu={items:[dish,wraps],salads:[saladA,saladB]};
assert.deepEqual(reconcileCart(cart,oldMenu,oldMenu),{cart,changed:false});
assert.deepEqual(reconcileCart(cart,oldMenu,{...oldMenu,items:[{...dish,price_ils:45},wraps]}),{cart,changed:true});
assert.deepEqual(reconcileCart(cart,oldMenu,{...oldMenu,salads:[saladB]}),{cart:{'dish||b':1},changed:true});
assert.deepEqual(reconcileCart(cart,oldMenu,{...oldMenu,items:[wraps]}),{cart:{},changed:true});
assert.deepEqual(reconcileCart(cart,oldMenu,{...oldMenu,items:[{...dish,is_available:false},wraps]}),{cart:{},changed:true});
assert.deepEqual(mergeCartVariant({a:90,b:10},'a','b'),{a:90,b:10});
assert.ok(fitsPager(rows));
assert.equal(fitsPager([{...rows[0],q:21}]),false);
assert.equal(fitsPager(Array.from({length:13},()=>rows[0])),false);
assert.equal(fitsPager(Array.from({length:3},()=>({...rows[0],q:15}))),false);
assert.equal(fitsPager([{...rows[0],q:20,item:{...dish,price_ils:151}}]),false);
assert.equal(fitsPager([{...rows[0],q:20,item:{...dish,price_ils:150}}]),true);
console.log('Release regression tests passed');

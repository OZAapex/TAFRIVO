import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const window = {};
const document = {documentElement:{lang:'ar'}};
const source=fs.readFileSync('hours.js','utf8');
vm.runInNewContext(source,{window,document,Intl,Date});
const h=window.TAFRIVO_HOURS;
assert.ok(h,'Shared restaurant hours utility must be available');

const schedule=[{closed:true},...Array.from({length:6},()=>({closed:false,open:'10:00',close:'00:30'}))];
assert.equal(h.isValid(schedule),true,'Valid LAS VEGAS schedule');
const scenarios=[
 ['2026-12-13T12:00:00+02:00',false,'Sunday holiday'],
 ['2026-12-14T09:59:00+02:00',false,'Monday before opening'],
 ['2026-12-14T10:00:00+02:00',true,'Monday opening minute'],
 ['2026-12-14T23:59:00+02:00',true,'Monday late service'],
 ['2026-12-15T00:15:00+02:00',true,'Tuesday early morning carries Monday shift'],
 ['2026-12-15T00:30:00+02:00',false,'Tuesday 00:30 closing instant'],
 ['2026-12-13T00:15:00+02:00',true,'Saturday shift carries into Sunday 00:15'],
 ['2026-12-13T00:30:00+02:00',false,'Sunday starts holiday at 00:30'],
 ['2026-07-06T09:59:00+03:00',false,'Summer DST before opening'],
 ['2026-07-06T10:00:00+03:00',true,'Summer DST opening']
];
for(const [date,want,label] of scenarios){
 assert.equal(h.evaluate(schedule,new Date(date)).open,want,label);
}
assert.equal(h.evaluate(null).configured,false,'Unconfigured restaurant keeps normal ordering');
assert.equal(h.editor({opening_hours:schedule}).includes('hours_open_6'),true,'Owners must edit Saturday');
assert.equal(h.banner(schedule,new Date('2026-12-13T12:00:00+02:00')).includes('مغلق الآن'),true,'Customer sees Sunday closed');
const form={
 has(key){return key==='hours_enabled'||key==='hours_closed_0';},
 get(key){return key.startsWith('hours_open_')?'10:00':'00:30';}
};
assert.equal(h.fromForm(form).length,7,'Owner form parses seven days');
assert.equal(h.fromForm({has:()=>false,get:()=>null}),null,'Unconfigured schedule remains nullable');

const app=fs.readFileSync('app.js','utf8');
const html=fs.readFileSync('index.html','utf8');
assert.ok(html.includes('hours.js?v='),'Load hours before app');
assert.ok(html.indexOf('hours.js?v=')<html.indexOf('app.js?v='),'Hours must load before app');
assert.ok(app.includes("opening_hours:window.TAFRIVO_HOURS?.fromForm(F)"),'Owner saves hours');
assert.ok(app.includes("TAFRIVO_HOURS?.evaluate(state.menu?.restaurant?.opening_hours).open===false"),'Block checkout outside hours');
assert.ok(app.includes("if(act==='editcart')"),'Cart edit action');
assert.ok(app.includes("if(act==='savecart')"),'Cart edit save action');
assert.ok(app.includes("state.cart[nextKey]=Number(state.cart[nextKey]||0)+count"),'Merge changed cart variant quantities');
assert.ok(!app.includes('paid_toppings_price'),'No paid extras added');

console.log('Opening hours and cart-edit static smoke tests passed.');

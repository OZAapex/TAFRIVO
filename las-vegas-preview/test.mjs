import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const src=html.split('<script>')[1].split('</script>')[0].replace(/;load\(\);\s*$/, ';');
const elem=()=>({innerHTML:'',querySelector:()=>null});
const nodes=Object.fromEntries(['main','langs','tabs','modal','items'].map(k=>[k,elem()]));
const alerts=[],requests=[],handlers={};
const toppings=Array.from({length:10},(_,i)=>({id:'s'+i,name_ar:'سلطة '+i,name_he:'סלט '+i,name_en:'Salad '+i,is_available:true}));
const item=(id,bread,salads)=>({id,name_ar:id,name_he:id,name_en:id,category_id:'c',price_ils:30,is_available:true,bread_choices_enabled:bread,salad_choices_enabled:salads});
const fixture={restaurant:{id:'r',name:'LAS VEGAS'},categories:[{id:'c',name_ar:'מנות'}],items:[item('wrap-baguette',true,true),item('ciabatta',false,true),item('drink',false,false)],salads:toppings};
let serverFixture=fixture;
const ctx=vm.createContext({
  document:{getElementById:k=>nodes[k],documentElement:{},addEventListener:(k,fn)=>handlers[k]=fn},
  localStorage:{getItem:()=>null,setItem:()=>{}},window:{TAFRIVO_CONFIG:{SUPABASE_URL:'https://example.invalid',SUPABASE_PUBLISHABLE_KEY:'test'},scrollTo:()=>{}},
  fetch:async url=>{requests.push(url);let payload=url.includes('/restaurants?')?[serverFixture.restaurant]:url.includes('/menu_categories?')?serverFixture.categories:url.includes('/menu_items?')?serverFixture.items:url.includes('/restaurant_salad_options?')?serverFixture.salads.filter(s=>s.is_available):[];return {ok:true,json:async()=>payload}},
  URL, alert:m=>alerts.push(m)
});
const run=s=>vm.runInContext(s,ctx);
vm.runInContext(src,ctx);
const click=(action,id='')=>handlers.click({target:{closest:()=>({dataset:{action,id}})}});
await run('load()');
assert(requests.some(x=>x.includes('salad_choices_enabled')));
assert(requests.some(x=>x.includes('restaurant_salad_options?')&&x.includes('is_available=eq.true')));
click('add','wrap-baguette');
assert(nodes.modal.innerHTML.includes('شو بتحب نحطلك؟'));
assert(nodes.modal.innerHTML.includes('سلطة 0'));
assert(nodes.modal.innerHTML.includes('بجيت'));
click('meal-confirm');assert.equal(run('lines().length'),0);
click('meal-bread','wrap');
click('meal-salad','s1');click('meal-salad','s0');click('meal-confirm');
assert.equal(run('lines()[0].option'),'wrap');assert.equal(run('lines()[0].selected.join(",")'),'s0,s1');
click('add','wrap-baguette');click('meal-bread','baguette');click('meal-no-salads');click('meal-confirm');
assert.equal(run('lines().length'),2);
click('add','ciabatta');assert(!nodes.modal.innerHTML.includes('اختار نوع الخبز'));assert(nodes.modal.innerHTML.includes('سلطة 0'));
for(let i=0;i<10;i++)click('meal-salad','s'+i);
assert.equal(run('mealChoice.selected.length'),8);
click('meal-no-salads');click('meal-salad','s3');click('meal-confirm');
click('add','drink');assert.equal(run('lines().length'),4);
assert.equal(run('total()'),120);
click('page','cart');assert(nodes.main.innerHTML.includes('سلطة 0، سلطة 1'));assert(nodes.main.innerHTML.includes('بدون سلطات'));
let key=run('lines().find(x=>x.item.id==="ciabatta").key');
click('plus',key);click('edit-meal',key);click('meal-no-salads');click('meal-salad','s4');click('meal-confirm');
assert.equal(run('lines().find(x=>x.item.id==="ciabatta").selected.join(",")'),'s4');
assert.equal(run('lines().find(x=>x.item.id==="ciabatta").q'),2);
assert.equal(run('total()'),150);
click('kind','takeaway');await run('checkout()');assert(nodes.modal.innerHTML.includes('سلطة 4'));assert(nodes.modal.innerHTML.includes('لم يتم إرساله'));
click('close');serverFixture={...fixture,salads:toppings.filter(s=>s.id!=='s4')};
await run('checkout()');assert.equal(run('lines().some(x=>x.item.id==="ciabatta")'),false);assert(alerts.at(-1).includes('تغيّر المنيو'));
click('lang','he');click('page','menu');click('add','ciabatta');assert(nodes.modal.innerHTML.includes('סלטים ותוספות'));
click('close');click('lang','en');click('add','ciabatta');assert(nodes.modal.innerHTML.includes('Salads &amp; toppings'));
console.log('PASS: live data requests, wrap, baguette, ciabatta, no toppings, limit, edit, quantity, totals, checkout, availability, 3 languages.');

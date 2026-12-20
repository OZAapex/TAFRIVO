import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src=fs.readFileSync('app.js','utf8');
const steakId='5da3ee9b-094f-42ba-9d31-32b20412a4cb';
const vegasId='4b474d4e-d709-4f53-a7c4-ad95feec63b9';
const restaurants=[
  {id:steakId,name:'The Steak House',slug:'the-steak-house',status:'approved',is_published:false,owner_id:'admin',created_at:'2026-12-18'},
  {id:vegasId,name:'LAS VEGAS',slug:'las-vegas',status:'approved',is_published:true,owner_id:'owner',created_at:'2026-12-11'}
];
async function simulate(role,initialHash){
  const events={},windowEvents={};
  let hash=initialHash;
  const location={
    origin:'https://ozaapex.github.io',pathname:'/TAFRIVO/',
    get hash(){return hash},
    set hash(x){hash=x;Promise.resolve().then(()=>windowEvents.hashchange?.());}
  };
  const root={innerHTML:'',addEventListener(name,fn){events[name]=fn},querySelector:()=>null};
  const document={
    documentElement:{lang:'ar',dir:'rtl'},
    getElementById:id=>id==='app'?root:null,
    addEventListener(name,fn){events['doc_'+name]=fn}
  };
  const user={id:role==='super_admin'?'admin':'owner',email:'test@example.invalid'};
  const db={
    auth:{
      getUser:async()=>({data:{user},error:null}),
      getSession:async()=>({data:{session:{user}},error:null}),
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})
    },
    from(table){
      const q={
        filters:[],
        select(){return this},
        eq(key,value){this.filters.push([key,value]);return this},
        order(){return this},limit(){return this},
        maybeSingle(){return Promise.resolve(this.read(true))},
        single(){return Promise.resolve(this.read(true))},
        then(ok,fail){return Promise.resolve(this.read(false)).then(ok,fail)},
        read(single){
          let rows=table==='restaurants'?restaurants.filter(x=>role==='super_admin'||x.owner_id===user.id):
            table==='account_profiles'?[{user_id:user.id,role}]:
            table==='site_settings'?[{id:1,registration_open:false}]:[];
          rows=rows.filter(x=>this.filters.every(([key,value])=>x[key]===value));
          return {data:single?(rows[0]||null):rows,error:null,count:rows.length};
        }
      };
      return q;
    }
  };
  const window={
    supabase:{createClient:()=>db},
    TAFRIVO_CONFIG:{SUPABASE_URL:'https://db.example.invalid',SUPABASE_PUBLISHABLE_KEY:'public'},
    addEventListener(name,fn){windowEvents[name]=fn},
    scrollTo(){}
  };
  const localStorage={getItem(){return null},setItem(){}};
  vm.runInNewContext(src,{window,document,location,localStorage,console,Date,Intl,Promise,URL,
    navigator:{},setTimeout(fn){fn();}});
  const settle=async()=>{for(let i=0;i<50;i++)await Promise.resolve();};
  await settle();
  const before={hash:location.hash,html:root.innerHTML};
  if(role==='super_admin'){
    events.change({target:{id:'admin-restaurant-select',value:vegasId}});
    await settle();
  }
  return {before,hash:location.hash,after:root.innerHTML};
}

const admin=await simulate('super_admin','#manage/'+steakId);
assert.ok(admin.before.html.includes('id="admin-restaurant-select"'),'Only admin gets restaurant picker');
assert.ok(admin.before.html.includes('The Steak House')&&admin.before.html.includes('LAS VEGAS'),'Admin can choose both restaurants');
assert.ok(admin.before.html.includes('value="'+steakId+'" selected'),'Steak House selected when opening its link');
assert.equal(admin.hash,'#manage/'+vegasId,'Admin selection routes to LAS VEGAS');
assert.ok(admin.after.includes('LAS VEGAS'),'Switch loads new restaurant');

const owner=await simulate('owner','#manage/'+steakId);
assert.equal(owner.before.hash,'#manage/'+steakId,'Owner sees account-role explanation instead of silent redirect');
assert.ok(owner.before.html.includes('switch-admin-account'),'Owner sees sign-out to admin login');
assert.ok(!owner.before.html.includes('id="admin-restaurant-select"'),'No global switch for ordinary owner');
assert.ok(!owner.before.html.includes('name="price_ils"'),'Owner does not get Steak House edit controls');

const index=fs.readFileSync('index.html','utf8');
assert.ok(index.includes('app.js?v=20261220-category-grid1'),'Cache bust for existing sessions');
assert.ok(src.includes("state.role!=='super_admin'"),'Super admin role check exists');
console.log('Admin-only restaurant selection tests passed.');

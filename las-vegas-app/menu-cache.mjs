// Only public menu data is cached. Orders, customer phone numbers and tracking tokens are excluded.
const KEY='lv-public-menu-v1',MAX_AGE=60*60*1000;
export function createMenuCache(storage,now=Date.now){
 let memory=null;
 const valid=x=>x?.v===1&&Number.isFinite(x.at)&&now()-x.at>=0&&now()-x.at<MAX_AGE&&x.data?.restaurant?.slug==='las-vegas'&&Array.isArray(x.data?.items)&&Array.isArray(x.data?.categories)&&Array.isArray(x.data?.salads);
 return {
  async read(){try{const entry=memory||JSON.parse(await storage.getItem(KEY));return valid(entry)?entry.data:null}catch{return null}},
  async write(data){memory={v:1,at:now(),data};await storage.setItem(KEY,JSON.stringify(memory))},
  async clear(){memory=null;await storage.removeItem(KEY)}
 };
}

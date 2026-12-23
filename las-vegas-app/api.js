const URL = 'https://trrwwmuixuvdhiotsnij.supabase.co/rest/v1';
const KEY = "sb_publishable_0DT4YVJ6U3R3LsYT4w-wSQ__JgtM7rR";
export const SITE = 'https://ozaapex.github.io/TAFRIVO/#';
export const SLUG = 'las-vegas';
async function request(path, body) {
  const response = await fetch(URL + '/' + path, {method: body ? 'POST' : 'GET', headers:{apikey: KEY, Accept:'application/json','Content-Type':'application/json'}, ...(body ? {body:JSON.stringify(body)} : {})});
  if (!response.ok) throw new Error('TAFRIVO request failed (' + response.status + ')');
  return response.json();
}
export async function menu() {
  const [restaurant] = await request('restaurants?select=id,name,description,slug,public_phone,logo_url,cover_url,opening_hours&slug=eq.'+SLUG+'&status=eq.approved&is_published=eq.true');
  if (!restaurant) throw new Error('Menu unavailable');
  const id=encodeURIComponent(restaurant.id);
  const [categories,items,pager,loyalty,salads] = await Promise.all([
    request('menu_categories?select=id,name_ar,name_he,name_en,image_url,sort_order&restaurant_id=eq.'+id+'&is_visible=eq.true&order=sort_order'),
    request('menu_items?select=id,category_id,name_ar,name_he,name_en,description_ar,description_he,description_en,price_ils,image_url,is_available,bread_choices_enabled,salad_choices_enabled,sort_order&restaurant_id=eq.'+id+'&is_visible=eq.true&order=sort_order'),
    request('pager_settings?select=enabled&restaurant_id=eq.'+id).catch(()=>[]),
    request('loyalty_programs?select=enabled&restaurant_id=eq.'+id).catch(()=>[]),
    request('restaurant_salad_options?select=id,name_ar,name_he,name_en,is_available,sort_order&restaurant_id=eq.'+id+'&is_available=eq.true&order=sort_order')
  ]);
  return {restaurant,categories,items,salads,pager:!!pager[0]?.enabled,loyalty:!!loyalty[0]?.enabled};
}
export const rpc=(name,body)=>request('rpc/'+name,body);
export const food=(item,field,lang)=>item?.[field+'_'+lang]||item?.[field+'_ar']||item?.[field+'_he']||item?.[field+'_en']||'';
export const money=n=>'₪'+Number(n).toFixed(2);
export function phone(value){let p=String(value||'').replace(/[^0-9]/g,'');if(p.startsWith('00'))p=p.slice(2);if(p.startsWith('0'))p='972'+p.slice(1);return /^[1-9][0-9]{9,14}$/.test(p)?p:null;}

export function categoryKind(c){
    const names=[c.name_ar,c.name_he,c.name_en].filter(Boolean).join(' ').toLowerCase();
    if(/ستيك|סטייק|\bsteak/.test(names))return 'steak';
    if(/سلط|סלט|salad/.test(names))return 'salad';
    if(/حلوي|كعك|קינוח|dessert|sweet/.test(names))return 'dessert';
    if(/ساخن|قهو|كاف|חמה|קפה|hot drink|coffee|espresso/.test(names))return 'coffee';
    if(/مشروب|عصير|שתייה|שתיה|משקא|drink|juice|smoothie/.test(names))return 'drinks';
    if(/بر[غج]ر|همبرغر|בורגר|burger/.test(names))return 'burger';
    if(/رول|لف[ةّ]|לאפה|רול|wrap|roll/.test(names))return 'wrap';
    if(/إضاف|اضاف|نقرش|תוספ|נשנוש|side|snack/.test(names))return 'sides';
    if(/مشاو|شواء|שיפוד|גריל|grill|skewer|kebab/.test(names))return 'grill';
    return 'general';
  }
export function categoryImage(category,items=[]){
 const valid=value=>typeof value==='string'&&/^https?:\/\//i.test(value)?value:null;
 return valid(category?.image_url)||valid(items.find(i=>i.category_id===category?.id&&i.is_visible!==false&&valid(i.image_url))?.image_url);
}


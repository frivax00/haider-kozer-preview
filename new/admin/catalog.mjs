// The rules of data/products.json, in one place: build.mjs stops on a mistake, and the control panel
// (admin.mjs, admin/) shows the same messages while the owner types. Runs in Node and in the browser.
// A size is [length, width] in whole centimetres. A type (category) says where it may be laid
// (surfaces); only: {"120x60":"wall"} narrows that for one size, product.only for one colour.

export const LIMITS={types:4,sizes:40,products:200,min:5,max:400,name:32,text:/^[^<>&"\\]*$/}
export const key=([l,w])=>l+'x'+w
export const sizesOf=cat=>(cat.groups||[]).flatMap(g=>g.sizes||[])
const SURFACE={wall:['الجدران','walls'],floor:['الأرضيات','floors']}
// What may really be laid on a surface.
export const sizesFor=(cat,surface)=>!cat.surfaces?.includes(surface)?[]:sizesOf(cat).filter(s=>(cat.only?.[key(s)]||surface)===surface)
export const productsFor=(data,cat,surface)=>!cat.surfaces?.includes(surface)?[]:(data.products||[]).filter(p=>p.category===cat.id&&(p.only||surface)===surface)
export const isCeramic=cat=>cat.id==='ceramic'||/سيراميك/.test(cat.name||'')||/ceramic/i.test(cat.en||'')

// Sizes in the groups the pages show: squares first, then rectangles by width.
export function groupSizes(sizes,surfaces){
 const wall=surfaces.length===1&&surfaces[0]==='wall',floor=surfaces.length===1&&surfaces[0]==='floor'
 const [ar,en]=wall?['جداري فقط','Wall only']:floor?['أرضي فقط','Floor only']:['مستطيل','Rectangle']
 const sorted=[...sizes].sort((a,b)=>a[1]-b[1]||a[0]-b[0]),square=sorted.filter(([l,w])=>l===w),groups=[]
 if(square.length)groups.push({label:'مربّع',en:'Square',sizes:square})
 for(const w of new Set(sorted.filter(([l,w])=>l!==w).map(s=>s[1])))groups.push({label:ar+' · عرض '+w,en:en+' · '+w+' wide',sizes:sorted.filter(s=>s[1]===w&&s[0]!==w)})
 return groups
}

// ---- How to reach the showroom (contact in products.json): a phone number, three account names, or the full
// address where an account has no name. The street address
// is written in both languages (address and addressEn). TEST is a stand-in and shows as plain text; empty shows nothing.
const HOSTS={instagram:/^(www\.)?instagram\.com$/,facebook:/^((www|m|web)\.)?(facebook|fb)\.com$/,tiktok:/^((www|m|vm|vt)\.)?tiktok\.com$/}
const NAMES={instagram:/^[A-Za-z0-9._]{1,30}$/,facebook:/^[A-Za-z0-9._-]{2,80}$/,tiktok:/^[A-Za-z0-9._]{2,24}$/}
export const CONTACT=[
 {id:'phone',ar:'الهاتف',en:'Phone'},{id:'instagram',ar:'إنستغرام',en:'Instagram'},{id:'facebook',ar:'فيسبوك',en:'Facebook'},{id:'tiktok',ar:'تيك توك',en:'TikTok'},{id:'address',ar:'العنوان',en:'Address'}
]
export const TYPED=[...CONTACT,{id:'addressEn',ar:'العنوان بالإنكليزي',en:'Address in English'}]      // the boxes of the panel
const isTest=v=>/^test$/i.test(v),address=v=>{try{return new URL(v)}catch{return null}}
// What was typed or pasted, made tidy: Arabic digits, a leading @, a whole address copied from the browser.
export function readContact(id,typed){
 const v=String(typed??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()
 if(!v)return ''
 if(isTest(v))return 'TEST'
 if(id.startsWith('address'))return v.replace(/\s+/g,' ')
 if(id==='phone')return v.replace(/[-().\s]+/g,' ').trim().replace(/^00/,'+')
 const url=/^https?:\/\//i.test(v)?address(v):/^[a-z.]*\.com\//i.test(v)?address('https://'+v):null
 if(!url)return v.replace(/^@/,'')
 if(!HOSTS[id].test(url.hostname))return v
 const parts=url.pathname.split('/').filter(Boolean),name=(parts[0]||'').replace(/^@/,'')
 if(parts.length===1&&NAMES[id].test(name)&&!/^(profile\.php|share|p|reel)$/.test(name)&&!/^v[mt]\./.test(url.hostname))return name
 const who=url.searchParams.get('id')
 return 'https://'+url.hostname+url.pathname+(id==='facebook'&&/^\d+$/.test(who||'')?'?id='+who:'')
}
// The rows the pages show: {id, ar, en, text, href}; no href for a stand-in or the street address, which has textEn too.
export function contactRows(contact){
 return CONTACT.flatMap(c=>{
  const v=contact?.[c.id];if(!v)return []
  if(isTest(v))return [{...c,text:'TEST'}]
  if(c.id==='address')return [{...c,text:v,textEn:contact.addressEn||v}]
  if(c.id==='phone'){const n=v.replace(/ /g,'');return [{...c,text:v,href:'tel:'+(/^07\d{9}$/.test(n)?'+964'+n.slice(1):n)}]}      // an Iraqi mobile number also works from abroad
  if(/^https:/.test(v))return [{...c,text:c.en,href:v}]
  return [{...c,text:'@'+v,href:{instagram:'https://www.instagram.com/'+v+'/',facebook:'https://www.facebook.com/'+v,tiktok:'https://www.tiktok.com/@'+v}[c.id]}]
 })
}

// Every mistake as {ar, en, at}: at names the thing, e.g. "type:porcelain", "size:porcelain:120x60", "product:3".
export function check(data,hasPicture=()=>true){
 const errors=[],bad=(at,ar,en)=>errors.push({at,ar,en})
 const cats=Array.isArray(data?.categories)?data.categories:[],products=Array.isArray(data?.products)?data.products:[]
 const word=(at,what,whatEn,v)=>{
  if(typeof v!=='string'||!v.trim())bad(at,what+' فارغ.',whatEn+' is empty.')
  else if(v.length>LIMITS.name)bad(at,what+' أطول من '+LIMITS.name+' حرفًا.',whatEn+' is longer than '+LIMITS.name+' letters.')
  else if(!LIMITS.text.test(v))bad(at,what+' يحتوي رمزًا ممنوعًا (< > & " \\).',whatEn+' has a character that is not allowed (< > & " \\).')
 }
 if(!cats.length)bad('types','لا يوجد أي نوع.','There is no type.')
 if(cats.length>LIMITS.types)bad('types','الحد الأقصى '+LIMITS.types+' أنواع.','At most '+LIMITS.types+' types.')
 const ids=cats.map(c=>c.id)
 for(const cat of cats){
  const at='type:'+cat.id,name='«'+(cat.name||cat.id)+'»',named='“'+(cat.en||cat.id)+'”'
  if(typeof cat.id!=='string'||!/^[a-z][a-z0-9-]{0,30}$/.test(cat.id))bad(at,'رمز النوع '+name+' غير صالح.','The id of '+named+' is not valid.')
  if(ids.filter(id=>id===cat.id).length>1)bad(at,'النوع '+name+' مكرّر.',named+' is there twice.')
  word(at,'اسم النوع بالعربي','The Arabic name of the type',cat.name);word(at,'اسم النوع بالإنكليزي','The English name of the type',cat.en)
  if(cats.some(c=>c!==cat&&((c.name||'').trim()===(cat.name||'').trim()||(c.en||'').trim().toLowerCase()===(cat.en||'').trim().toLowerCase())))bad(at,'اسم النوع '+name+' مستعمل لنوع آخر.','The name '+named+' belongs to another type.')
  const surfaces=Array.isArray(cat.surfaces)?cat.surfaces:[]
  if(!surfaces.length||surfaces.some(s=>!SURFACE[s])||new Set(surfaces).size<surfaces.length)bad(at,'حدّد استعمال '+name+': جدران أو أرضيات أو كلاهما.','Say where '+named+' goes: walls, floors or both.')
  if(isCeramic(cat)&&surfaces.includes('floor'))bad(at,'السيراميك للجدران فقط، ممنوع على الأرضيات.','Ceramic is for walls only, never for floors.')
  const seen=[]
  for(const group of Array.isArray(cat.groups)?cat.groups:[]){
   word(at,'عنوان مجموعة المقاسات','The title of a group of sizes',group.label);if(typeof group.en!=='string'||!group.en.trim())bad(at,'عنوان مجموعة المقاسات بلا إنكليزي.','A group of sizes has no English title.')
   for(const size of Array.isArray(group.sizes)?group.sizes:[]){
    const text=Array.isArray(size)?size.join(' × '):JSON.stringify(size),spot='size:'+cat.id+':'+(Array.isArray(size)?key(size):'')
    if(!Array.isArray(size)||size.length!==2||!size.every(n=>Number.isInteger(n)&&n>=LIMITS.min&&n<=LIMITS.max)){bad(spot,'المقاس '+text+' غير صالح. اكتب أرقامًا صحيحة بالسنتيمتر من '+LIMITS.min+' إلى '+LIMITS.max+'.','The size '+text+' is not valid. Use whole centimetres from '+LIMITS.min+' to '+LIMITS.max+'.');continue}
    if(size[0]<size[1])bad(spot,'المقاس '+text+' مقلوب: الطول أولًا ثم العرض.','The size '+text+' is the wrong way round: length first, then width.')
    if(seen.includes(key(size)))bad(spot,'المقاس '+text+' مكرّر في '+name+'.','The size '+text+' is there twice in '+named+'.')
    seen.push(key(size))
   }
  }
  if(!seen.length)bad(at,'أضف مقاسًا واحدًا على الأقل إلى '+name+'.','Add at least one size to '+named+'.')
  if(seen.length>LIMITS.sizes)bad(at,name+': الحد الأقصى '+LIMITS.sizes+' مقاسًا.',named+': at most '+LIMITS.sizes+' sizes.')
  for(const [k,v] of Object.entries(cat.only||{})){
   if(!seen.includes(k))bad(at,'استعمال محدد لمقاس غير موجود: '+k.replace('x',' × ')+'.','A use is set for a size that is not there: '+k.replace('x',' × ')+'.')
   else if(!surfaces.includes(v))bad('size:'+cat.id+':'+k,'المقاس '+k.replace('x',' × ')+' محدد لـ'+(SURFACE[v]?.[0]||v)+'، و'+name+' لا يُستعمل هناك.','The size '+k.replace('x',' × ')+' is set for '+(SURFACE[v]?.[1]||v)+', where '+named+' is not used.')
  }
  if(!products.some(p=>p.category===cat.id))bad(at,'أضف لونًا واحدًا على الأقل إلى '+name+'.','Add at least one colour to '+named+'.')
  else if(seen.length)for(const s of surfaces.filter(s=>SURFACE[s])){
   if(!sizesFor(cat,s).length)bad(at,name+' يُستعمل على '+SURFACE[s][0]+' لكن لا يوجد له مقاس لها.',named+' goes on '+SURFACE[s][1]+' but has no size for them.')
   if(!productsFor(data,cat,s).length)bad(at,name+' يُستعمل على '+SURFACE[s][0]+' لكن لا يوجد له لون لها.',named+' goes on '+SURFACE[s][1]+' but has no colour for them.')
  }
 }
 // The rooms show a wall and a floor.
 if(cats.length)for(const s of ['wall','floor'])if(!cats.some(c=>c.surfaces?.includes(s)))bad('types','لا يوجد أي نوع لـ'+SURFACE[s][0]+'، والغرف 3D تحتاجه.','No type goes on '+SURFACE[s][1]+', and the 3D rooms need one.')
 if(products.length>LIMITS.products)bad('products','الحد الأقصى '+LIMITS.products+' لون.','At most '+LIMITS.products+' colours.')
 const codes=products.map(p=>String(p.code||'').toLowerCase())
 products.forEach((p,i)=>{
  const at='product:'+i,name='«'+(p.name||p.code||i+1)+'»',named='“'+(p.en||p.code||i+1)+'”',cat=cats.find(c=>c.id===p.category)
  if(typeof p.code!=='string'||!/^[A-Za-z0-9][A-Za-z0-9-]{1,23}$/.test(p.code))bad(at,'رمز اللون '+name+' غير صالح: أحرف إنكليزية وأرقام وشرطة (-) فقط، من 2 إلى 24.','The code of '+named+' is not valid: English letters, digits and a hyphen, 2 to 24.')
  else if(codes.indexOf(codes[i])!==i)bad(at,'الرمز '+p.code+' مكرّر.','The code '+p.code+' is used twice.')
  word(at,'اسم اللون بالعربي','The Arabic name of the colour',p.name);word(at,'اسم اللون بالإنكليزي','The English name of the colour',p.en)
  if(!cat)bad(at,'اللون '+name+' تابع لنوع غير موجود.','The colour '+named+' belongs to a type that is not there.')
  else if(p.only!==undefined&&!cat.surfaces?.includes(p.only))bad(at,'اللون '+name+' محدد لـ'+(SURFACE[p.only]?.[0]||p.only)+'، ونوعه لا يُستعمل هناك.','The colour '+named+' is set for '+(SURFACE[p.only]?.[1]||p.only)+', where its type is not used.')
  if(!Array.isArray(p.rgb)||p.rgb.length!==3||!p.rgb.every(n=>Number.isInteger(n)&&n>=0&&n<=255))bad(at,'قيمة اللون '+name+' غير صالحة.','The colour value of '+named+' is not valid.')
  if(!Number.isInteger(p.seed)||p.seed<0||p.seed>999999)bad(at,'رقم شكل العروق للون '+name+' غير صالح.','The vein pattern number of '+named+' is not valid.')
  if(p.image!==undefined){
   if(typeof p.image!=='string'||!/^[a-z0-9][a-z0-9-]{0,60}\.(webp|jpg)$/.test(p.image)||!hasPicture(p.image))bad(at,'صورة الخامة للون '+name+' غير موجودة.','The picture of '+named+' is missing.')
   if(!Number.isInteger(p.imageWidth)||p.imageWidth<10||p.imageWidth>400)bad(at,'اكتب عرض الجزء الظاهر بصورة '+name+' بالسنتيمتر (من 10 إلى 400).','Give the real width shown in the picture of '+named+' in centimetres (10 to 400).')
  }
 })
 for(const c of TYPED){
  const v=data.contact?.[c.id],at='contact:'+c.id
  if(v===undefined||v===''||v==='TEST')continue
  if(typeof v!=='string'||v!==readContact(c.id,v)){bad(at,c.ar+': القيمة غير صالحة.',c.en+': the value is not valid.');continue}
  if(c.id.startsWith('address'))word(at,c.ar,c.en,v)
  else if(c.id==='phone'){if(!/^\+?[\d ]+$/.test(v)||!/^\d{7,15}$/.test(v.replace(/[+ ]/g,'')))bad(at,'رقم الهاتف غير صالح: من 7 إلى 15 رقمًا، وممكن يبدأ بـ +.','The phone number is not valid: 7 to 15 digits, and it may start with +.')}
  else if(/^https:/.test(v)?!HOSTS[c.id].test(address(v)?.hostname||'')||/[\s<>"'&\\]/.test(v):!NAMES[c.id].test(v))bad(at,c.ar+': اكتب اسم الحساب بالإنكليزي، أو الصق رابطه من '+c.en+'.',c.en+': type the account name, or paste its '+c.en+' address.')
 }
 const has=id=>!!data.contact?.[id]
 if(has('address')&&data.contact.address!=='TEST'&&!has('addressEn'))bad('contact:addressEn','اكتب العنوان بالإنكليزي أيضًا.','Write the address in English too.')
 if(has('addressEn')&&!has('address'))bad('contact:address','اكتب العنوان بالعربي أيضًا.','Write the address in Arabic too.')
 if(data.contact&&!CONTACT.some(c=>data.contact[c.id]))bad('contact:phone','أضف وسيلة تواصل واحدة على الأقل.','Add at least one way to get in touch.')
 return errors
}

// The file as it is written: one short line per group and per colour, so that changes are easy to read in Git.
export function write(data){
 const line=o=>JSON.stringify(o).replace(/":/g,'": ').replace(/,"/g,', "')
 const cats=data.categories.map(c=>{
  const head=['"id": '+JSON.stringify(c.id),'"name": '+JSON.stringify(c.name),'"en": '+JSON.stringify(c.en),'"surfaces": '+JSON.stringify(c.surfaces)]
  const only=c.only&&Object.keys(c.only).length?',\n      "only": '+line(c.only):''
  return '    {\n      '+head.join(', ')+only+',\n      "groups": [\n'+c.groups.map(g=>'        '+line(g)).join(',\n')+'\n      ]\n    }'
 })
 return '{\n'+(data.note?'  "note": '+JSON.stringify(data.note)+',\n':'')+(data.contact?'  "contact": '+line(data.contact)+',\n':'')+'  "categories": [\n'+cats.join(',\n')+'\n  ],\n  "products": [\n'+data.products.map(p=>'    '+line(p)).join(',\n')+'\n  ]\n}\n'
}

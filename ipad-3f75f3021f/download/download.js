// The tiles of data/products.json (embedded by build.mjs as #hc-data), by size: the picture of each one, or a sheet with
// what is known of it. What is not known is left out.
const data=JSON.parse(document.getElementById('hc-data').textContent),FINISH={"polished":["ملمّع","Polished"],"matte":["مطفي","Matte"],"carving":["محفور","Carving"],"sugar":["سكري","Sugar"]}
const from=document.currentScript.src,t=hcLang.t,key=s=>s.join('x')
const made=p=>p.sizes||data.categories.find(c=>c.id===p.category).groups.flatMap(g=>g.sizes)
const groups=()=>data.categories.flatMap(cat=>cat.groups.flatMap(g=>g.sizes).map(size=>({cat,size,items:data.products.filter(p=>p.category===cat.id&&made(p).some(s=>key(s)===key(size)))}))).filter(g=>g.items.length)
const picture=name=>new URL('../stones/'+name,from).href
const goes=(p,cat)=>{const on=p.only?[p.only]:cat.surfaces;return on.length>1?t('جدران وأرضيات','Walls and floors'):on[0]==='wall'?t('جدران','Walls'):t('أرضيات','Floors')}
function sheet(p,cat){
 const f=FINISH[p.finish],rows=[[t('الاسم','Name'),t(p.name,p.en)],[t('الرمز','Code'),p.code],[t('النوع','Type'),t(cat.name,cat.en)],[t('المقاس','Size'),made(p).map(s=>s.join(' × ')).join(t('، ',', '))+t(' سم',' cm')],f&&[t('السطح','Finish'),t(...f)],p.thickness&&[t('السماكة','Thickness'),p.thickness+t(' ملم',' mm')],[t('الاستعمال','Use'),goes(p,cat)]]
 return '\ufeffHaider Kozer\r\n\r\n'+rows.filter(Boolean).map(r=>r.join(': ')).join('\r\n')+'\r\n'
}
const panel=document.querySelector('#hcDlPanel'),tabs=document.querySelectorAll('.hcDlTabs button')
let open=0
function show(i){
 open=i
 panel.setAttribute('aria-labelledby','hcDlTab'+i)
 panel.innerHTML=groups().map(({cat,size,items})=>'<h2><bdi dir="ltr">'+size.join(' × ')+'</bdi> '+t('سم','cm')+(data.categories.length>1?' · '+t(cat.name,cat.en):'')+'</h2><div class="hcDlGrid">'+items.map(p=>{
  const name=t(p.name,p.en),f=FINISH[p.finish],file=p.code.toLowerCase()
  // A drawn colour has no picture to hand out.
  const link=i||!p.image?' download="'+file+'.txt" href="data:text/plain;charset=utf-8,'+encodeURIComponent(sheet(p,cat))+'"':' download="'+file+p.image.slice(p.image.lastIndexOf('.'))+'" href="'+picture(p.image)+'"'
  return '<a class="hcDlCard"'+link+'><span class="hcDlSwatch" style="background-color:rgb('+p.rgb+')">'+(p.image?'<img src="'+picture(p.image)+'" alt="" loading="lazy" decoding="async">':'')+'</span><strong><bdi>'+name+'</bdi></strong><span class="hcDlSizes">'+[f&&t(...f),p.thickness&&p.thickness+t(' ملم',' mm')].filter(Boolean).join(' · ')+'</span><em>'+(i||!p.image?t('حمّل ورقة المواصفات','Download the sheet'):t('حمّل الصورة','Download the picture'))+'</em></a>'
 }).join('')+'</div>').join('')
 tabs.forEach((b,j)=>{b.setAttribute('aria-selected',String(j===i));b.tabIndex=j===i?0:-1})
}
tabs.forEach((b,i)=>{b.onclick=()=>show(i);b.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const n=(i+1)%tabs.length;tabs[n].focus();show(n)}}})
show(0)
hcLang.on(()=>show(open))

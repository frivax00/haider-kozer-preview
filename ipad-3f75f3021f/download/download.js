// TEST data only. Products, colours and sizes come from data/products.json,
// embedded by build.mjs as #hc-data (the same data as Product and VR 360).
const data=JSON.parse(document.getElementById('hc-data').textContent)
const hex=rgb=>'#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('')
const sizeText=([l,w])=>l+' × '+w
// Each size stays one left-to-right unit inside the Arabic summary and never wraps in the middle.
const sizeTag=size=>'<bdi dir="ltr">'+sizeText(size)+'</bdi>'
const t=hcLang.t,named=x=>t(x.name,x.en)
const surfaceText=cat=>cat.surfaces.length>1?t('جداري وأرضي','walls and floors'):cat.surfaces[0]==='wall'?t('جداري فقط','walls only'):t('أرضي فقط','floors only')
// The picture of the real stone where there is one (data/stones), otherwise a drawn one.
const from=document.currentScript.src
const sizeSummary=sizes=>hcLang.now==='en'?sizes.length+(sizes.length===1?' size · ':' sizes · ')+sizeTag(sizes[0])+(sizes.length>1?(sizes.length>2?' to ':' and ')+sizeTag(sizes[sizes.length-1]):''):sizes.length===1?'مقاس واحد · '+sizeTag(sizes[0])
 :sizes.length===2?'مقاسان · '+sizeTag(sizes[0])+' و'+sizeTag(sizes[1])
 :sizes.length+(sizes.length<=10?' مقاسات':' مقاسًا')+' · '+sizeTag(sizes[0])+' إلى '+sizeTag(sizes[sizes.length-1])
const groups=()=>data.categories.map(cat=>{
 const sizes=cat.groups.flatMap(g=>g.sizes)
 return {title:named(cat)+' · '+surfaceText(cat),summary:sizeSummary(sizes),list:sizes.map(sizeText).join(t('، ',', ')),items:data.products.filter(p=>p.category===cat.id)}
})
const docs=[['كتالوج','Catalogue','catalogue'],['ورقة فنية','Technical sheet','technical-sheet']]
const marble=(code,base)=>{
 const dark=parseInt(base.slice(1,3),16)<100
 const vein=dark?'#e9d9b8':'#a88a5c'
 const seed=parseInt(code.slice(-2),10)||code.length*7
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><defs><filter id="m"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="4" seed="'+seed+'"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .22"/></feComponentTransfer></filter></defs><rect width="320" height="200" fill="'+base+'"/><rect width="320" height="200" filter="url(#m)"/><path d="M-10 '+(40+seed*9%90)+'C80 '+(10+seed*13%80)+' 150 '+(150-seed*7%60)+' 330 '+(60+seed*11%90)+'" stroke="'+vein+'" stroke-width="2" fill="none" opacity=".55"/><path d="M-10 '+(150-seed*5%50)+'C110 '+(120+seed*3%40)+' 210 '+(190-seed*9%60)+' 330 '+(130+seed*7%50)+'" stroke="'+vein+'" stroke-width="1" fill="none" opacity=".4"/></svg>'
 return "url('data:image/svg+xml,"+encodeURIComponent(svg)+"')"
}
const panel=document.querySelector('#hcDlPanel'),tabs=document.querySelectorAll('.hcDlTabs button')
let open=0
function show(i){
 open=i
 const [ar,en,slug]=docs[i],label=t(ar,en)
 panel.setAttribute('aria-labelledby','hcDlTab'+i)
 panel.innerHTML=groups().map(g=>'<h2>'+g.title+'</h2><div class="hcDlGrid">'+g.items.map(p=>{
  const {code,rgb}=p,name=named(p),look=p.image?"url('"+new URL('../stones/'+p.image,from).href+"')":marble(code,hex(rgb))
  const text=code+' · '+name+'\n'+g.title+'\n'+g.list+t(' (سم)',' (cm)')+'\n'+label+t(' (ملف تجريبي TEST، وليس مستند منتج حقيقي)',' (TEST placeholder, not a real product document)')
  return '<a class="hcDlCard" download="'+code+'-'+slug+'-TEST.txt" href="data:text/plain;charset=utf-8,'+encodeURIComponent(text)+'"><span class="hcDlSwatch" style="background-image:'+look+'"></span><strong>'+code+' · <bdi>'+name+'</bdi></strong><span class="hcDlSizes">'+g.summary+t(' سم',' cm')+'</span><em>'+t('حمّل ال'+ar.replace('ورقة فنية','ورقة الفنية'),'Download '+en.toLowerCase())+'</em></a>'
 }).join('')+'</div>').join('')
 tabs.forEach((b,j)=>{b.setAttribute('aria-selected',String(j===i));b.tabIndex=j===i?0:-1})
}
tabs.forEach((b,i)=>{b.onclick=()=>show(i);b.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const n=(i+1)%tabs.length;tabs[n].focus();show(n)}}})
show(0)
hcLang.on(()=>show(open))

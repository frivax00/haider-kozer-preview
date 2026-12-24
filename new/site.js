const route=HC_PATH.split('/')[1].toLowerCase()||'home'
if(route==='info') location.replace('/')
document.body.className=route
document.documentElement.dir='ltr'
document.documentElement.lang='en'
const main=document.querySelector('main'), header=document.querySelector('header'),footer=document.querySelector('footer')
const paths={Home:'/',Product:'/product/', 'VR 360':'/360-Export',Downloads:'/download',Agency:'/agency/'}
const link=(name,label=name)=>'<a href="'+paths[name]+'" class="'+(paths[name]===HC_PATH?'active':'')+'">'+label+'</a>'
const menu=Object.keys(paths).map(n=>link(n)).join('')
const topbar='<div class="bar"><section class="wrap"><button aria-label="Menu" class="open">☰</button>'+link('Home','<b>◈<br>Haider Kozer</b>')+'<aside>'+link('Agency','⚲')+link('Downloads','⭳')+'</aside></section><nav>'+['Agency','VR 360','Product'].map(n=>link(n,'◈ '+n)).join('')+'</nav></div>'
header.innerHTML=topbar+(route==='download'?'':topbar.replace('class="bar"','class="bar" role="banner" aria-label="Quick navigation"'))+'<dialog><button aria-label="Close">×</button>'+menu+'</dialog>'
const pop=header.querySelector('dialog')
header.querySelectorAll('.open').forEach(b=>b.onclick=()=>pop.showModal())
pop.querySelector('button').onclick=()=>pop.close()
pop.onclick=e=>{if(e.target!==pop.querySelector('button'))pop.close()}
footer.innerHTML='<div class="wrap"><section class="consult"><form aria-label="Consultation with experts">Consultation with experts<br><input required type="tel" placeholder="Place your mobile phone number" pattern="[+0-9 ]{7,18}"> <button>Send</button></form><div><h2>FOLLOW US</h2>　　 ◉　◍　●　◈　◉　◎　▣</div></section><section class="links"><div>'+menu+'</div><div class="frame"></div></section><div class="credit"><strong>◈<br>Haider Kozer</strong>© 2020 - '+new Date().getFullYear()+' Haider Kozer<br>Design studio</div></div>'
const surface=i=>'linear-gradient('+(115+i*13)+'deg,'+['#443b35,#c4b29c,#71614f','#7e725e,#ae7339,#554c3b','#f9f7ee,#ae794b,#fff','#606368,#ddd8c9,#969b9b'][i%4]+')'
if(route==='home'){
 main.innerHTML='<section class="hero"><div></div></section><section id="products"><div class="headline">Haider Kozer, Manufacturer of Porcelain tile</div><div class="sizes"></div><article><div><h1></h1><h3></h3><hr>A porcelain slab brings a continuous surface to the floor or wall. The large size keeps joints to a minimum, giving the room a calmer feel. Explore polished finishes that reflect the light, or choose a matt tile for a softer look. See the collection in a room and compare the colors before you choose.<p>'+link('Downloads','See products 〉')+'　　 '+link('VR 360')+'</p></div></article></section><div class="feature"><div>160 × 80</div><p>Explore the polished porcelain collection in a variety of sizes and finishes.</p></div><section class="gold"></section><section class="stone"></section><section class="black"></section>'
 const sizes=['160 × 80','100 × 100','120 × 60','120 × 60']
 const choose=i=>{
 main.querySelector('h1').textContent=sizes[i]
 main.querySelector('h3').textContent=i===3?'Matt':'Nano Polished'
 main.querySelector('article').style.background=surface(i)
 main.querySelectorAll('.sizes button').forEach((b,j)=>b.classList.toggle('selected',j===i))
 }
 main.querySelector('.sizes').innerHTML=sizes.map(x=>'<button>'+x+'</button>').join('')
 main.querySelectorAll('.sizes button').forEach((b,i)=>b.onclick=()=>choose(i))
 choose(innerWidth<=1024?3:0)
}else if(route==='download'){
 // TEST data only. Products, colours and sizes come from data/products.json,
 // embedded by build.mjs as #hc-data (the same data as Product and VR 360).
 const data=JSON.parse(document.getElementById('hc-data').textContent)
 const hex=rgb=>'#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('')
 const sizeText=([l,w])=>l+' × '+w
 // Each size stays one left-to-right unit inside the Arabic summary and never wraps in the middle.
 const sizeTag=size=>'<bdi dir="ltr">'+sizeText(size)+'</bdi>'
 const surfaceText=cat=>cat.surfaces.includes('floor')?'جداري وأرضي':'جداري فقط'
 const sizeSummary=sizes=>sizes.length===1?'مقاس واحد · '+sizeTag(sizes[0])
  :sizes.length===2?'مقاسان · '+sizeTag(sizes[0])+' و'+sizeTag(sizes[1])
  :sizes.length+(sizes.length<=10?' مقاسات':' مقاسًا')+' · '+sizeTag(sizes[0])+' إلى '+sizeTag(sizes[sizes.length-1])
 const groups=data.categories.map(cat=>{
  const sizes=cat.groups.flatMap(g=>g.sizes)
  return {title:cat.name+' · '+surfaceText(cat),summary:sizeSummary(sizes),list:sizes.map(sizeText).join('، '),items:data.products.filter(p=>p.category===cat.id)}
 })
 const docs=[['Catalogue','catalogue'],['Technical sheet','technical-sheet']]
 const marble=(code,base)=>{
  const dark=parseInt(base.slice(1,3),16)<100
  const vein=dark?'#e9d9b8':'#a88a5c'
  const seed=parseInt(code.slice(-2),10)
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><defs><filter id="m"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="4" seed="'+seed+'"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .22"/></feComponentTransfer></filter></defs><rect width="320" height="200" fill="'+base+'"/><rect width="320" height="200" filter="url(#m)"/><path d="M-10 '+(40+seed*9%90)+'C80 '+(10+seed*13%80)+' 150 '+(150-seed*7%60)+' 330 '+(60+seed*11%90)+'" stroke="'+vein+'" stroke-width="2" fill="none" opacity=".55"/><path d="M-10 '+(150-seed*5%50)+'C110 '+(120+seed*3%40)+' 210 '+(190-seed*9%60)+' 330 '+(130+seed*7%50)+'" stroke="'+vein+'" stroke-width="1" fill="none" opacity=".4"/></svg>'
  return "url('data:image/svg+xml,"+encodeURIComponent(svg)+"')"
 }
 main.innerHTML='<div id="hcDownloads"><div class="hcDlIntro"><small>HAIDER KOZER</small><h1>Downloads</h1><p>Sample documents for each product. All products and files on this page are TEST placeholders.</p></div><div class="hcDlTabs" role="tablist" aria-label="Document type">'+docs.map(([label],i)=>'<button type="button" role="tab" id="hcDlTab'+i+'" aria-controls="hcDlPanel">'+label+'</button>').join('')+'</div><section id="hcDlPanel" role="tabpanel"></section></div>'
 const panel=main.querySelector('#hcDlPanel'),tabs=main.querySelectorAll('.hcDlTabs button')
 function show(i){
  const [label,slug]=docs[i]
  panel.setAttribute('aria-labelledby','hcDlTab'+i)
  panel.innerHTML=groups.map(g=>'<h2><bdi lang="ar">'+g.title+'</bdi></h2><div class="hcDlGrid">'+g.items.map(({code,name,rgb})=>{
   const text=code+' · '+name+'\n'+g.title+'\n'+g.list+' (cm)\n'+label+' (TEST placeholder, not a real product document)'
   return '<a class="hcDlCard" download="'+code+'-'+slug+'-TEST.txt" href="data:text/plain;charset=utf-8,'+encodeURIComponent(text)+'"><span class="hcDlSwatch" style="background-image:'+marble(code,hex(rgb))+'"></span><strong>'+code+' · <bdi lang="ar">'+name+'</bdi></strong><span class="hcDlSizes" lang="ar" dir="rtl">'+g.summary+' سم</span><em>Download '+label.toLowerCase()+'</em></a>'
  }).join('')+'</div>').join('')
  tabs.forEach((b,j)=>{b.setAttribute('aria-selected',String(j===i));b.tabIndex=j===i?0:-1})
 }
 tabs.forEach((b,i)=>{b.onclick=()=>show(i);b.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){const n=(i+1)%tabs.length;tabs[n].focus();show(n)}}})
 show(0)
}else{
 main.innerHTML=''+(route==='agency'?'<section class="wrap agencyForm"><h3>Receive agency</h3><form aria-label="Receive agency">'+['Name','Email','Phone number','City','Showroom address','Companies you have worked with'].map((n,i)=>'<label>'+n+':<em>*</em>'+(i<4?'<input required type="'+(['text','email','tel','text'][i])+'">':'<textarea required></textarea>')+'</label>').join('')+'<button>◇ Start Cooperation</button></form></section>':'')
}
document.querySelectorAll('form').forEach(f=>f.onsubmit=e=>{e.preventDefault();f.querySelector('button').textContent='Preview only • not sent'})
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()


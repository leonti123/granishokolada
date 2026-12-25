const LEAD_URL='https://script.google.com/macros/s/AKfycby3_mdaCfx-Kv0MWD1RiwXnmTO47GtAS9zrH0WZsPcyeEGYHIRrXQjAU_EtMCfIypOW/exec'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const base=window.SITE
let site=structuredClone(base)
// Черновик мастера и новые фотографии до сохранения лежат в браузере
const photos=new Map()
const store={
 open(){return this.ready??=new Promise((ok,no)=>{
  const q=indexedDB.open('granishokolada-master',1)
  q.onupgradeneeded=()=>{q.result.createObjectStore('site');q.result.createObjectStore('photos')}
  q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)
 })},
 async run(name,mode,work){
  const base=await this.open()
  return new Promise((ok,no)=>{
   const tx=base.transaction(name,mode),q=work(tx.objectStore(name))
   tx.oncomplete=()=>ok(q?.result);tx.onerror=tx.onabort=()=>no(tx.error)
  })
 },
 get(key){return this.run('site','readonly',s=>s.get(key))},
 set(key,value){return this.run('site','readwrite',s=>s.put(value,key))},
 async loadPhotos(){
  const keys=await this.run('photos','readonly',s=>s.getAllKeys()),blobs=await this.run('photos','readonly',s=>s.getAll())
  keys.forEach((k,i)=>{if(!photos.has(k))photos.set(k,{blob:blobs[i],url:URL.createObjectURL(blobs[i])})})
 },
 async addPhoto(id,blob){
  await this.run('photos','readwrite',s=>s.put(blob,id))
  photos.set(id,{blob,url:URL.createObjectURL(blob)})
 }
}
const complete=data=>({...structuredClone(base),...data})
const src=k=>!k?'mark.svg':k.startsWith('up:')?photos.get(k)?.url||'mark.svg':k.startsWith('/api/photo/')?k:'img/'+k+'.webp'
// У снимков новогодней коллекции есть уменьшенные копии для витрины
const small=k=>/^4\d\d$/.test(k)&&k!=='469'?src('small-'+k):src(k)
const link=url=>/^https:\/\/[^\s"<>]+$/i.test(url||'')
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const money=v=>v>0?String(v).replace(/(\d)(?=(\d{3})+$)/g,'$1\u00a0')+'\u00a0₽':say('ask')
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const plural=(n,a,b,c)=>n+' '+(n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c)

/* Тексты */
const phrases={
 hint:['Подсказка у карты вкусов','Нажмите на конфету, чтобы узнать вкус'],
 scheme:['Подпись к нарисованному разрезу','Схема разреза'],
 inside:['Заголовок начинок в карточке','Начинки в разрезе'],
 ask:['Вместо цены, когда она не указана','По запросу'],
 terms:['Пояснение в карточке товара','Оформление и наличие согласуем.'],
 old:['Метка изделий прошлых лет','Прошлые годы'],
 oldText:['Пояснение к изделиям прошлых лет','Пример прошлых лет. Уточните возможность повтора и стоимость.'],
 build:['Пояснение в сборке коробки','Укажите, сколько конфет каждого вкуса положить. Нажмите на фото, чтобы рассмотреть разрез. Наличие начинок подтвердит Марина.'],
 choice:['Когда вкусы не выбраны','На выбор Марины'],
 allChoice:['Когда не выбран ни один вкус','Все вкусы выберет Марина'],
 giftText:['Пояснение к QR-коду','Вложите QR-код в коробку или отправьте ссылку вместе с поздравлением. Получатель увидит конфеты и их начинки без цен.'],
 mapText:['Вопрос над картой вкусов для получателя','Какая игрушка вам приглянулась?'],
 corpName:['Заголовок заявки от компании','Корпоративные подарки'],
 corpText:['Пояснение в заявке от компании','Укажите тираж, дату и пожелания по начинке или упаковке. Если нужен логотип, напишите об этом в комментарии.']
}
const nbsp=text=>text.replace(/какао-/gi,m=>m.slice(0,-1)+'\u2011').replace(/(^|[\s(«])([а-яё]{1,2}) (?=\S)/gi,'$1$2\u00a0').replace(/(\d) (?=[а-яё₽])/gi,'$1\u00a0')
const say=key=>nbsp(site.texts['say.'+key]??phrases[key][1])
const readText=el=>[...el.childNodes].map(n=>n.nodeName==='BR'?'\n':n.textContent).join('').replace(/[ \t]*\n[ \t]*/g,'\n').trim()
function writeText(el,text){
 el.replaceChildren(...text.split('\n').flatMap((line,i)=>i?[document.createElement('br'),line]:[line]))
}
const words={}
$$('[data-t]').forEach(el=>{words[el.dataset.t]??=readText(el)})
const wording=key=>site.texts[key]??words[key]

/* Начинка в разрезе. Своё фото мастера важнее рисунка */
const SHAPES={
 ball:['M6 78C6 34 24 10 50 10S94 34 94 78Q94 88 84 88H16Q6 88 6 78Z',[10,88]],
 drop:['M50 2C54 17 81 26 81 47 81 66 57 73 50 98 43 73 19 66 19 47 19 26 46 17 50 2Z',[8,92]],
 hex:['M29 9H71Q75 9 77 12L95 46Q97 50 95 54L77 88Q75 91 71 91H29Q25 91 23 88L5 54Q3 50 5 46L23 12Q25 9 29 9Z',[9,91]]}
let cutCount=0
function cutSvg(f){
 const [path,[top,bottom]]=SHAPES[f.shape]||SHAPES.ball,id='cut'+(++cutCount),n=f.layers.length||1,h=(bottom-top)/n
 const wave=(y,k)=>`M-5 ${y}Q12 ${y-3+k%2*6} 30 ${y}T64 ${y}T105 ${y}V110H-5Z`
 return `<svg class="cut" viewBox="0 0 100 100" role="img" aria-label="${esc(say('scheme')+'. '+f.name+'. '+f.layers.map(l=>l.name).join(', '))}"><clipPath id="${id}"><path d="${path}"/></clipPath><g clip-path="url(#${id})" stroke="none">`+
 f.layers.map((l,i)=>`<path fill="${l.color}" d="${i?wave(top+h*i,i):'M-5 0H105V110H-5Z'}"/>`).join('')+
 `<path d="M-5 0H105V110H-5Z" fill="url(#shade)"/></g><path d="${path}" fill="none" stroke="#4a2616" stroke-width="7.5" clip-path="url(#${id})"/><path d="${path}" fill="none" stroke="${f.shell}" stroke-width="4"/></svg>`
}
const cutView=f=>f.cut?'<button class="cutPhoto" data-zoom="'+esc(f.cut)+'" data-name="'+esc(f.name)+'" aria-label="Рассмотреть разрез · '+esc(f.name)+'"><img src="'+src(f.cut)+'" alt="'+esc(f.name)+' в разрезе"></button>':cutSvg(f)
const layersView=f=>f.cut||!f.layers.length?'<span>'+esc(nbsp(f.text))+'</span>':'<span class="layers">'+f.layers.map(l=>'<i style="--c:'+l.color+'">'+esc(nbsp(l.name))+'</i>').join('')+'</span>'
const zoom=$('#zoom')
function showZoom(image,text){
 $('#zoom img').src=src(image);$('#zoom img').alt=text;$('#zoom p').textContent=text
 zoom.showModal()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-zoom]')
 if(b)showZoom(b.dataset.zoom,b.dataset.name)
})

/* Карта вкусов */
function drawBoard(root){
 const {image,points,flavours,size}=site.map,board=root.querySelector('.tree'),reply=root.querySelector('.taste'),own=image!=='tree'
 const flavour=p=>flavours.find(f=>f.id===p.f)
 board.innerHTML='<div class="case'+(own?' own':'')+'"><div class="board">'+points.map((p,i)=>'<button class="sweet '+(flavour(p).shape==='drop'?'long':'')+'" data-point="'+i+'" aria-pressed="false" aria-label="'+esc(flavour(p).name)+', конфета '+(i+1)+'" style="left:'+p.x+'%;top:'+p.y+'%"></button>').join('')+'</div></div>'
 const plate=board.querySelector('.board')
 plate.style.setProperty('--board','url("'+src(image)+'")');plate.style.setProperty('--s',size/100)
 if(own){const im=new Image;im.onload=()=>{plate.style.aspectRatio=Math.min(1.7,Math.max(.8,im.naturalWidth/im.naturalHeight))};im.src=src(image)}
 reply.innerHTML=points.length?icon('hand')+' '+esc(say('hint')):''
 const candies=board.querySelectorAll('.sweet')
 candies.forEach((b,i)=>b.onclick=()=>{
  const {x,y}=points[i],f=flavour(points[i]),k=size/100
  candies.forEach((c,j)=>c.setAttribute('aria-pressed',i===j))
  board.querySelector('.lift')?.remove()
  const float=el('span','lift')
  float.setAttribute('aria-hidden','true')
  float.style.setProperty('--pos',x+'% '+y+'%')
  const outline={drop:[[-1,-16],[1,-16],[2,-13],[2.5,-10],[4.5,-8],[6,-4],[6,-1],[5,3],[2.5,8],[1,13],[.4,17],[-.4,17],[-1,13],[-2.5,8],[-5,3],[-6,-1],[-6,-4],[-4.5,-8],[-2.5,-10],[-2,-13]],hex:[[-2.9,-8],[3.3,-8],[6,0],[3,8],[-3,8],[-6,0]]}[f.shape]
  if(outline)float.style.clipPath='polygon('+outline.map(([a,b])=>(x+a*k)+'% '+(y+b*k)+'%').join(',')+')'
  plate.append(float)
  reply.innerHTML=cutView(f)+'<div><b>'+esc(f.name)+'</b>'+layersView(f)+(f.cut?'':'<small>'+esc(say('scheme'))+'</small>')+'</div>'
 })
}
function menu(open){$('#menu').classList.toggle('open',open);$('#burger').setAttribute('aria-expanded',open)}
$('#burger').onclick=()=>menu(!$('#menu').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#burger'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})

/* Окна */
const modal=$('#modal'),box=$('#body'),catalog=$('#items'),basket=[],draft={}
let pending=false
function show(html,cls=''){
 modal.className=cls;box.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;modal.querySelector('.close').focus({preventScroll:true})
}
for(const dlg of [modal,zoom]){
 dlg.querySelector('.close').onclick=()=>dlg.close()
 dlg.onclick=e=>{const r=dlg.getBoundingClientRect();if(!pending&&e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dlg.close()}
}
modal.oncancel=e=>{if(pending)e.preventDefault()}
modal.onclose=()=>{if(!modal.open&&location.hash==='#map')history.replaceState(null,'',location.pathname+location.search)}
const mapURL=location.origin+location.pathname+'#map'
function giftMap(){
 show('<div class="brand">'+icon('gem')+esc(wording('brand'))+'</div><h2 id="modalName">Карта вкусов</h2><p>'+esc(say('mapText'))+'</p><div class="tree"></div><div class="taste" aria-live="polite"></div><p class="season">'+esc(wording('map.note'))+'</p><button class="gold" id="toSite">На сайт мастерской</button>','giftView')
 drawBoard(box)
 $('#toSite').onclick=()=>modal.close()
}
$('.share').onclick=()=>{
 show('<h2 id="modalName">Карта вкусов</h2><p>'+esc(say('giftText'))+'</p><img src="img/qr.png" alt="QR-код карты вкусов"><a href="img/qr.png" download="grani-shokolada-qr.png">Скачать QR-код</a><button class="solid" id="copy">Скопировать ссылку</button><input id="link" aria-label="Ссылка на карту" readonly hidden value="'+esc(mapURL)+'"><button id="preview" class="back">Открыть карту</button>','gift')
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(mapURL);$('#copy').textContent='Ссылка скопирована'}catch{$('#link').hidden=false;$('#link').select()}}
 $('#preview').onclick=()=>{location.hash='map'}
}

/* Витрина */
const saved=new Set(),key='granishokolada.favorite'
const pic=(k,alt='',lazy=true,thumb=false)=>k?'<img '+(lazy?'loading="lazy" ':'')+'src="'+(thumb?small(k):src(k))+'" alt="'+esc(alt)+'">':'<span class="missing">'+icon('gem')+'Фото по запросу</span>'
const byId=id=>site.goods.find(x=>x.id===id)
const minimum=a=>(a.sizes?.length?Math.min(...a.sizes.map(s=>s[1])):a.price)*(a.min||1)
const offered=()=>site.goods.filter(g=>!g.hidden)
const tastesOf=a=>(a.tastes||[]).filter(t=>!t.off)
const normal=t=>t.toLowerCase().replaceAll('ё','е')
const pick=a=>a.build?builder(a):product(a)
const choice={kind:'',event:'',who:''}
let onlySaved=false,limit=12
const used=()=>new Set(offered().flatMap(g=>g.tags))
function paintGroups(){
 const has=used()
 for(const g in choice)if(!site.groups[g].some(t=>t.id===choice[g]&&!t.hidden&&has.has(t.id)))choice[g]=''
 const list=g=>site.groups[g].filter(t=>!t.hidden&&has.has(t.id))
 const at=$$('.chips').map(n=>n.scrollLeft)
 $('#groups').replaceChildren(...['kind','event'].map(g=>{
  const row=el('div','row'),chips=el('div','chips')
  row.dataset.group=g
  row.append(el('b','',nbsp(wording('group.'+g))),chips)
  chips.setAttribute('role','group');chips.setAttribute('aria-label',wording('group.'+g))
  for(const t of [{id:'',name:'Все'},...list(g)]){
   const b=el('button','',t.name)
   b.type='button';b.dataset.tag=t.id
   b.setAttribute('aria-pressed',String(choice[g]===t.id))
   b.onclick=()=>{choice[g]=choice[g]===t.id?'':t.id;$$('[data-group="'+g+'"] button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.tag===choice[g])));refresh()}
   chips.append(b)
  }
  row.hidden=!list(g).length
  return row
 }))
 $$('.chips').forEach((n,i)=>{n.scrollLeft=at[i]||0})
 const who=$('#recipient')
 who.replaceChildren(new Option(wording('group.who'),''),...list('who').map(t=>new Option(t.name,t.id)))
 who.value=choice.who;who.setAttribute('aria-label',wording('group.who'));who.hidden=!list('who').length
}
for(const [k,v] of Object.entries({'group.kind':'Вид','group.event':'Повод','group.who':'Кому подарить'}))words[k]=v
const tagName=id=>Object.values(site.groups).flat().find(t=>t.id===id)?.name||''
function found(){
 const q=normal($('#search').value.trim()),max=+$('#budget').value,sort=+$('#sort').value,tags=Object.values(choice).filter(Boolean)
 const list=offered().filter(a=>(!onlySaved||saved.has(a.id))&&tags.every(t=>a.tags.includes(t))&&(!(max>0)||minimum(a)>0&&minimum(a)<=max)&&(!q||normal([a.name,a.text,...a.tags.map(tagName),...tastesOf(a).map(t=>t.name)].join(' ')).includes(q)))
 if(sort)list.sort((a,b)=>minimum(a)>0&&minimum(b)>0?(minimum(a)-minimum(b))*sort:(minimum(b)>0)-(minimum(a)>0))
 return {list,active:!!(q||max||sort||tags.length||onlySaved),max}
}
function render(){
 const {list,active,max}=found(),info=$('#info')
 $('#saved span').textContent=saved.size
 $('#saved').setAttribute('aria-pressed',onlySaved)
 $('#result').textContent=Math.min(limit,list.length)+' из '+list.length
 info.textContent=!list.length?(onlySaved&&!saved.size?'Нажмите на сердечко у подарка, чтобы сохранить его здесь.':'Ничего не нашлось. Измените запрос или сбросьте фильтры.'):max>0?'Показаны варианты с известной ценой в пределах бюджета.':''
 info.hidden=!info.textContent
 catalog.innerHTML=list.slice(0,limit).map(a=>'<div class="tile"><button class="card" data-id="'+a.id+'"><span class="photo">'+pic(a.pics[0],'',limit>12,true)+(a.archive?'<small>'+esc(say('old'))+'</small>':'')+'</span><span class="name">'+esc(a.name)+'</span><span class="price">'+(a.sizes?.length>1?'от ':'')+money(minimum(a))+(a.min?' за '+a.min+' шт.':'')+'</span></button><button class="like" aria-label="В избранное · '+esc(a.name)+'" aria-pressed="'+saved.has(a.id)+'" data-save="'+a.id+'">'+icon('heart')+'</button></div>').join('')
 $('#more').hidden=limit>=list.length
 $('#reset').hidden=!active
}
function refresh(){limit=12;render()}
for(const n of $$('.tools input,#sort'))n.oninput=refresh
$('#recipient').onchange=e=>{choice.who=e.target.value;refresh()}
function reset(keep){
 onlySaved=keep
 for(const g in choice)choice[g]=''
 $$('.tools input,#sort').forEach(n=>n.value='')
 paintGroups();refresh()
}
$('#saved').onclick=()=>reset(!onlySaved)
$('#reset').onclick=()=>reset(false)
$('#more').onclick=()=>{const was=limit;limit+=24;render();$$('.card')[was]?.focus({preventScroll:true})}
catalog.onclick=e=>{
 const heart=e.target.closest('.like'),b=e.target.closest('.card')
 if(heart){
  const id=heart.dataset.save
  if(saved.has(id))saved.delete(id);else saved.add(id)
  try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{}
  heart.setAttribute('aria-pressed',saved.has(id));$('#saved span').textContent=saved.size
  if(onlySaved)render()
 }else if(b)pick(byId(b.dataset.id))
}
function paintMixes(){
 const list=offered().filter(a=>a.build&&a.sizes?.length)
 $('.mixes').innerHTML=list.map(a=>'<button data-mix="'+a.id+'">'+pic(a.pics[0],a.name)+'<span><b>'+esc(a.name)+'</b><small>'+plural(tastesOf(a).length,'начинка','начинки','начинок')+' · от '+money(minimum(a))+'</small></span><i>↗</i></button>').join('')
 $$('[data-mix]').forEach(b=>b.onclick=()=>pick(byId(b.dataset.mix)))
 return list.length
}

/* Сборка коробки */
function builder(a,editing){
 const tastes=tastesOf(a),sizes=a.sizes,amounts=tastes.map(t=>editing?.amounts[t.name]||0)
 let size=editing&&sizes.some(s=>s[0]===editing.size)?editing.size:sizes[0][0]
 const price=()=>sizes.find(s=>s[0]===size)[1]
 show('<div class="buildHead"><h2 id="modalName">'+esc(a.name)+'</h2><label>Размер коробки<select id="opt">'+sizes.map(([k,v])=>'<option value="'+k+'">'+k+' шт. · '+money(v)+'</option>').join('')+'</select></label></div>'+
 '<p>'+esc(say('build'))+'</p>'+
 '<div class="choices">'+tastes.map(t=>'<div class="choice"><button class="cutPhoto" data-zoom="'+esc(t.image)+'" data-name="'+esc(t.name)+'" aria-label="Рассмотреть разрез · '+esc(t.name)+'">'+pic(t.image,t.name+' в разрезе',false)+'</button><b>'+esc(t.name)+'</b><div class="adjust"><button aria-label="Убрать · '+esc(t.name)+'">−</button><span>0</span><button aria-label="Добавить · '+esc(t.name)+'">+</button></div></div>').join('')+'</div>'+
 '<div class="buildFoot"><div class="progress"></div><div class="figures" aria-live="polite"><b id="fill"></b><span id="remain"></span></div><div class="actions"><button id="return">'+(editing?'Отмена':'Вернуться')+'</button><button class="solid" id="add">'+(editing?'Сохранить':'В заказ')+' · <span id="cost"></span></button></div></div>','builder')
 const opt=$('#opt'),rows=$$('.choice'),count=()=>amounts.reduce((x,y)=>x+y,0)
 opt.value=size
 function refreshBox(){
  const n=count()
  $('#fill').textContent=n+' из '+size
  $('#remain').textContent=n===size?'Коробка собрана':n?say('choice')+' ещё '+(size-n)+' шт.':say('allChoice')
  $('#cost').textContent=money(price())
  $('.progress').style.setProperty('--done',100*n/size+'%')
  for(const item of opt.options)item.disabled=+item.value<n
  rows.forEach((row,i)=>{
   const [minus,label,plus]=row.querySelector('.adjust').children
   label.textContent=amounts[i];minus.disabled=!amounts[i];plus.disabled=n>=size
   row.classList.toggle('chosen',amounts[i]>0)
  })
 }
 rows.forEach((row,i)=>{
  const [minus,,plus]=row.querySelector('.adjust').children
  minus.onclick=()=>{amounts[i]--;refreshBox()}
  plus.onclick=()=>{amounts[i]++;refreshBox()}
 })
 opt.onchange=()=>{size=+opt.value;refreshBox()}
 refreshBox()
 $('#return').onclick=()=>editing?cart():modal.close()
 $('#add').onclick=()=>{
  const parts=tastes.flatMap((t,i)=>amounts[i]?[t.name+' × '+amounts[i]]:[]),left=size-count()
  if(left)parts.push(say('choice')+' × '+left)
  const detail=parts.join(', '),label=a.name+' · '+size+' шт.'
  const line={id:a.id,label,detail,size,amounts:Object.fromEntries(tastes.map((t,i)=>[t.name,amounts[i]])),src:tastes[amounts.findIndex(n=>n>0)]?.image||a.pics[0],price:price(),qty:editing?.qty||1}
  const same=basket.find(it=>it!==editing&&it.label===label&&it.detail===detail)
  if(editing)basket.splice(basket.indexOf(editing),1,line)
  else if(same&&same.qty<999)same.qty++
  else basket.push(line)
  cart()
 }
}
/* Карточка товара, курса и заявки от компании */
const corp=()=>({id:'corp',name:say('corpName'),text:say('corpText'),special:true,add:'Указать тираж'})
const lesson=s=>({id:'study-'+s.id,name:s.title,text:s.about||s.text,special:true,single:true,options:s.options.length?s.options.map(o=>[o.name,o.price]):null,range:s.options.length?'':s.cost,add:s.options.length?'Добавить в заказ':'Запросить программу'})
$('#orderTree').onclick=()=>{const a=byId(site.map.goods);if(a)pick(a)}
$('#corp').onclick=()=>product(corp())
function insideView(a){
 const rows=a.id===site.map.goods&&!a.special?site.map.flavours.filter(f=>site.map.points.some(p=>p.f===f.id)).map(f=>'<figure>'+cutView(f)+'<figcaption><b>'+esc(f.name)+'</b>'+esc(nbsp(f.text))+'</figcaption></figure>'):tastesOf(a).map(t=>'<figure><button class="cutPhoto" data-zoom="'+esc(t.image)+'" data-name="'+esc(t.name)+'" aria-label="Рассмотреть разрез · '+esc(t.name)+'">'+pic(t.image,t.name+' в разрезе',false)+'</button><figcaption>'+esc(t.name)+'</figcaption></figure>')
 if(!rows.length)return ''
 const map=a.id===site.map.goods
 return '<div class="inside"><b>'+esc(say('inside'))+'</b>'+rows.join('')+(map?'<small>'+esc([site.map.flavours.some(f=>!f.cut)&&say('scheme')+'.',wording('map.note')].filter(Boolean).join(' '))+'</small>':'')+'</div>'
}
function product(a){
 const options=a.sizes?.length?a.sizes.map(([k,v])=>[k+' шт.',v]):a.options
 const images=a.pics||[],name=esc(a.name)
 const gallery=a.pics?'<div class="gallery">'+(images.length?'<img width="300" height="360" src="'+src(images[0])+'" id="mainshot" alt="'+name+'">':pic(''))+(images.length>1?'<div class="thumbs">'+images.map((k,i)=>'<button aria-label="Фото '+(i+1)+'" aria-pressed="'+(i===0)+'">'+pic(k,'',false,true)+'</button>').join('')+'</div>':'')+'</div>':''
 const about=a.special?'':a.archive?say('oldText'):a.note||say('terms')
 show(gallery+'<div class="desc"><h2 id="modalName">'+name+'</h2>'+(a.text?'<p>'+esc(nbsp(a.text))+'</p>':'')+(about?'<p><small>'+esc(nbsp(about))+'</small></p>':'')+insideView(a)+(options?'<label>'+(a.sizes?'Конфет в коробке':'Условия участия')+'<select id="opt">'+options.map(([t,v])=>'<option>'+esc(t)+' · '+money(v)+'</option>').join('')+'</select></label>':'')+'<strong id="cost"></strong><button class="solid" id="add">'+(a.add||'Добавить в заказ')+'</button><button class="back" id="return">Вернуться</button></div>',a.pics?'product':'special')
 let photo=0,price=a.price>0?a.price:0,detail=''
 function update(){
  if(options)[detail,price]=options[$('#opt').selectedIndex]
  else if(images.length>1&&!a.special)detail='вариант '+(photo+1)
  $('#cost').textContent=a.range||(a.min&&price>0?money(price*a.min)+' за '+a.min+' шт.':money(price))
 }
 if(options)$('#opt').onchange=update
 $$('.thumbs button').forEach((b,i)=>b.onclick=()=>{
  photo=i;$('#mainshot').src=src(images[i])
  $$('.thumbs button').forEach((n,j)=>n.setAttribute('aria-pressed',i===j))
  update()
 })
 update()
 $('#return').onclick=()=>modal.close()
 $('#add').onclick=()=>{
  const image=images[photo],label=a.name+(a.archive?' (прошлые годы)':'')+(detail?' · '+detail:'')
  const existing=basket.find(it=>it.id===a.id&&it.label===label&&it.src===image)
  if(existing){if(!a.single)existing.qty=Math.min(999,existing.qty+(a.min||1))}
  else basket.push({id:a.id,label,src:image,price,qty:a.min||1,min:a.min,range:a.range,single:a.single,special:a.special})
  cart()
 }
}

/* Заказ */
const clean=s=>s.trim().replace(/[\r\n\u2028\u2029]+/g,', ').replace(/\s+/g,' ')
const sum=()=>basket.reduce((s,x)=>s+x.price*x.qty,0)
const count=()=>basket.reduce((s,x)=>s+x.qty,0)
function total(){
 $('#count').textContent=count()
 $('#dock').hidden=!count()
 $('#dock b').textContent=count()
 if(!$('#total'))return
 const unknown=basket.some(x=>!x.price)
 $('#total').textContent=sum()?(unknown?'По известным ценам ':'Предварительно ')+money(sum())+(unknown?' + расчёт по запросу':''):'Стоимость уточняется'
}
$$('.basket').forEach(b=>b.onclick=cart)
function cart(){
 total()
 if(!basket.length){
  show('<h2 id="modalName">Мой заказ</h2><p>Пока ничего не выбрано.</p><button class="solid continue">Выбрать подарок</button>')
 }else{
 show('<h2 id="modalName">Мой заказ</h2>'+basket.map(x=>'<div class="lineitem">'+(x.src?pic(x.src,'',false,true):'')+'<div><b>'+esc(x.label)+'</b>'+
 (x.detail?'<div class="details">'+esc(x.detail)+'</div><button class="edit">Изменить состав</button>':'')+
 '<small>'+esc(x.range||money(x.price))+(x.id==='corp'?' · тираж в штуках':x.min?' за штуку · минимум '+x.min+' шт.':'')+'</small><div class="step"><button aria-label="Уменьшить количество">−</button><input aria-label="Количество" type="number" min="'+(x.min||1)+'" max="999" value="'+x.qty+'"><button aria-label="Увеличить количество">+</button><button class="remove">Убрать</button></div></div></div>').join('')+
 '<div class="bill"><strong class="total" id="total" aria-live="polite"></strong><button class="solid" id="checkout">Перейти к оформлению</button><button class="continue">Продолжить выбор</button></div>','summary')
 total()
 $$('.lineitem').forEach((row,i)=>{
  const [less,input,more,remove]=row.querySelector('.step').children
  const x=basket[i],min=x.min||1
  const set=n=>{x.qty=Math.min(999,Math.max(min,Math.floor(+n)||min));input.value=x.qty;less.disabled=x.qty<=min;more.disabled=x.qty>=999;total()}
  set(x.qty)
  if(x.single)less.hidden=more.hidden=input.hidden=true
  if(x.detail)row.querySelector('.edit').onclick=()=>builder(byId(x.id),x)
  input.onchange=()=>set(input.value)
  less.onclick=()=>set(x.qty-1);more.onclick=()=>set(x.qty+1)
  remove.onclick=()=>{basket.splice(i,1);cart()}
 })
 $('#checkout').onclick=checkout
 }
 $('.continue').onclick=()=>{modal.close();if(!basket.length)$('#collection').scrollIntoView()}
}
const chatLink=(text,cls='line')=>link(site.contacts.chat||site.contacts.vk)?'<a class="'+cls+'" href="'+esc(site.contacts.chat||site.contacts.vk)+'" target="_blank" rel="noopener">'+text+' ↗</a>':''
function checkout(){
 const shipping=basket.some(a=>!a.single)
 show('<button class="edit" id="revise">← Мой заказ</button><h2 id="modalName">Оформление</h2><strong id="total"></strong><p>Демо-заявку получит разработчик Леонтий. Введите вымышленные данные. Заказ в мастерской не оформляется.</p>'+
 '<form class="form" novalidate autocomplete="off"><label>Имя<input name="name" maxlength="60" required></label><label>Телефон<input type="tel" placeholder="+7 900 000-00-00" name="phone" maxlength="23" required></label>'+
 (shipping?'<label class="wide">Как получить<select name="delivery"><option>Самовывоз в Нижнем Новгороде</option><option>Курьер по городу</option><option>Личная доставка</option><option>Пункт выдачи Ozon</option><option>Почта России</option></select></label><label class="wide" id="town" hidden>Город получения<input name="town" maxlength="80"></label><small class="wide">Доставка рассчитывается отдельно.</small>':'')+
 '<label class="wide">Желаемая дата<input name="date" type="date"></label><label class="wide">Пожелания<textarea name="comment" rows="2" maxlength="400" placeholder="Например, надпись или упаковка"></textarea></label><input type="hidden" name="website" value=""><label class="check wide"><input type="checkbox" name="consent" required>Согласен на передачу данных разработчику для проверки формы</label><p class="err wide" role="alert"></p><button class="solid wide" type="submit">Отправить демо-заявку</button></form>','checkout')
 total()
 $('#revise').onclick=cart
 const f=$('.form'),field=f.elements
 for(const k of Object.keys(draft))if(field[k])field[k].value=draft[k]
 const town=()=>{if(shipping)$('#town').hidden=field.delivery.selectedIndex<3}
 town()
 f.oninput=e=>{const x=e.target;if(x.type!=='checkbox')draft[x.name]=x.value;town()}
 f.onsubmit=async e=>{
  e.preventDefault()
  const err=$('.err'),button=f.querySelector('button')
  if(button.disabled)return
  if(window.masterMode)return masterNote('В режиме мастера заявки не отправляются. Проверить форму можно на обычной странице.')
  const bad=(input,msg)=>{err.textContent=msg;input.focus()}
  if(!/[а-яёa-z]/i.test(field.name.value)||clean(field.name.value).length<2)return bad(field.name,'Укажите имя')
  if(!/^[+\d() -]+$/.test(field.phone.value)||!/^[78]\d{10}$/.test(field.phone.value.replace(/\D/g,'')))return bad(field.phone,'Проверьте телефон. Нужны 11 цифр с 7 или 8.')
  if(field.date.validity.badInput)return bad(field.date,'Проверьте дату')
  if(field.date.value&&field.date.value<new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(new Date()))return bad(field.date,'Выберите сегодняшнюю или будущую дату')
  const other=shipping&&!$('#town').hidden
  if(other&&!clean(field.town.value))return bad(field.town,'Укажите город')
  if(!field.consent.checked)return bad(field.consent,'Подтвердите согласие на передачу данных')
  const lines=basket.map(x=>x.label+' × '+x.qty+(x.detail?' ['+x.detail+']':'')+' ('+(x.range||money(x.price*x.qty))+(Number(x.id)>10000?', ВК '+x.id:'')+')')
  const details=['Макет granishokolada',...lines,$('#total').textContent,field.date.value&&'Дата '+field.date.value,shipping&&field.delivery.value,other&&field.town.value].filter(Boolean).map(clean).join(' | ')
  if(details.length>2950)return bad(field.comment,'Слишком много разных позиций. Разделите список на две заявки.')
  const payload={site:location.hostname,name:clean(field.name.value),phone:clean(field.phone.value),details,comment:clean(field.comment.value),website:field.website.value}
  err.textContent='';button.textContent='Отправляем…'
  const controls=$$('#modal button,#modal input,#modal select,#modal textarea')
  controls.forEach(x=>x.disabled=true);pending=true
  let ok=false
  try{
   const res=await fetch(LEAD_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload),signal:AbortSignal.timeout(28000)})
   ok=res.ok&&(await res.json()).ok===true
  }catch{}
  pending=false;controls.forEach(x=>x.disabled=false);button.textContent='Отправить демо-заявку'
  if(ok){
   basket.length=0;Object.keys(draft).forEach(k=>delete draft[k]);total()
   show('<h2 id="modalName">Спасибо, заявка принята!</h2><p>Это тест для разработчика. Заказ у Марины не оформлен.</p><button class="solid" id="done">Закрыть</button>')
   $('#done').onclick=()=>modal.close()
  }else{
   err.innerHTML='Не удалось подтвердить отправку. Данные сохранены в форме. '+(chatLink('написать в мастерскую ВК')&&'Для заказа можно '+chatLink('написать в мастерскую ВК'))
   err.scrollIntoView({block:'nearest'})
  }
 }
}

/* Отзывы */
let review=0
function quote(move){
 const rows=$$('blockquote')
 if(!rows.length)return
 review=(review+move+rows.length)%rows.length
 rows.forEach((r,i)=>r.hidden=review!==i)
 $('#index').textContent=(review+1)+' / '+rows.length
 $('.turn').hidden=rows.length<2
}
$('#prev').onclick=()=>quote(-1)
$('#next').onclick=()=>quote(1)

/* Вся страница собирается из site */
const fonts={Gar:'Gar,Georgia,serif',Golos:'Golos,Arial,sans-serif',Caveat:'Caveat,cursive'}
const COLORS=['pine','gold','wine','paper']
function paintLook(){
 const root=document.documentElement,look=site.look
 root.style.cssText=''
 root.classList.toggle('recolor',COLORS.some(k=>look[k]!==base.look[k]))
 for(const k of COLORS)if(look[k]!==base.look[k])root.style.setProperty('--'+k,look[k])
 root.style.setProperty('--head',fonts[look.font]||fonts.Gar)
 document.body.dataset.head=look.font
 $('meta[name=theme-color]').content=look.pine
}
function paintSections(full){
 const main=$('main')
 $$('.ownSection').forEach(n=>n.remove())
 for(const row of site.sections){
  let node=document.getElementById(row.id)
  if(row.own){
   node=el('section','wrap section ownSection'+(row.image?'':' plain'))
   node.id=node.dataset.section=row.id
   const inner=el('div'),head=el('h2'),text=el('p')
   writeText(head,nbsp(row.title));writeText(text,nbsp(row.text))
   inner.append(head,text)
   if(row.button&&(link(row.url)||/^#[\w-]+$/.test(row.url))){
    const a=el('a','solid',row.button)
    a.href=row.url
    if(link(row.url)){a.target='_blank';a.rel='noopener'}
    inner.append(a)
   }
   node.append(inner)
   if(row.image){const im=new Image;im.src=src(row.image);im.alt=row.title;im.loading='lazy';node.append(im)}
  }
  node.hidden=!row.on||row.id==='reviews'&&!site.reviews.length||row.id==='study'&&!site.study.length||row.id==='mix'&&!full
  main.append(node)
  const a=$('#menu a[href="#'+row.id+'"]')
  if(a){a.hidden=node.hidden;$('#menu').append(a)}
 }
}
function paintStudy(){
 $('.study').replaceChildren(...site.study.map((s,i)=>{
  const n=el('article'),b=el('button','outline',s.button||'Записаться')
  n.dataset.row=i;n.dataset.panel='study'
  if(s.image){const im=new Image;im.loading='lazy';im.src=src(s.image);im.alt=s.title;n.append(im)}
  n.append(el('small','',s.small),el('h3','',s.title),el('p','',nbsp(s.text)),el('b','',nbsp(s.cost)),b)
  b.onclick=()=>product(lesson(s))
  return n
 }))
}
function paintContacts(){
 const c=site.contacts,rows=[]
 const add=(text,href,ext=true)=>{const a=el('a','line',text+(ext?' ↗':''));a.href=href;if(ext){a.target='_blank';a.rel='noopener'}rows.push(a)}
 if(link(c.chat))add('Написать в ВК',c.chat)
 if(c.phone){const d=c.phone.replace(/\D/g,'');add(c.phone,'tel:+'+(d[0]==='8'?'7'+d.slice(1):d),false)}
 for(const x of c.links)if(link(x.url))add(x.name,x.url)
 $('#contacts').replaceChildren(...rows)
 $$('.vkLink').forEach(a=>{a.hidden=!link(c.vk);if(link(c.vk))a.href=c.vk})
}
function paintLists(){
 $('.quotes').replaceChildren(...site.reviews.map((r,i)=>{
  const q=el('blockquote','','«'+nbsp(r.text)+'»')
  q.dataset.row=i;q.append(el('cite','',[r.name,r.date].filter(Boolean).join(' · ')))
  return q
 }))
 $('#awards').replaceChildren(...site.awards.map((a,i)=>{
  const n=el('div')
  n.dataset.row=i;n.append(el('b','',a.title),el('p','',nbsp(a.text)))
  return n
 }))
 const opened=$$('#answers details').map(d=>d.open)
 $('#answers').replaceChildren(...site.faq.map((f,i)=>{
  const d=el('details'),p=el('p')
  d.dataset.row=i;d.open=opened[i]??!i
  writeText(p,nbsp(f.a));d.append(el('summary','',nbsp(f.q)),p)
  return d
 }))
}
function paint(){
 document.title=site.title
 $$('[data-t]').forEach(n=>{
  const text=nbsp(wording(n.dataset.t))
  if(readText(n)!==text)writeText(n,text)
  n.classList.toggle('blank',!text)
 })
 $('#banner').hidden=!site.banner
 $('#banner').textContent=site.banner
 for(const n of $$('[data-img]')){const k=site.images[n.dataset.img];n.hidden=!k;if(k&&n.getAttribute('src')!==src(k))n.src=src(k)}
 $('.fame').hidden=!site.awards.length&&!site.images.award
 $('.fame').classList.toggle('noPhoto',!site.images.award)
 paintLook();drawBoard($('.magic'))
 $('.magic .season').hidden=$('.share').hidden=!site.map.points.length
 const main=byId(site.map.goods)
 $('.buy>div').hidden=!main
 $('#heroPrice').textContent=main?money(minimum(main)):''
 const full=paintMixes()
 paintStudy();paintLists();paintContacts();paintGroups();render();paintSections(full);quote(0)
}
function openMaster(){
 if(window.masterMode||location.hash!=='#master')return
 window.masterMode=true
 const css=document.createElement('link'),js=document.createElement('script')
 css.rel='stylesheet';css.href='master.css?v=1';js.src='master.js?v=1'
 js.onerror=()=>{window.masterMode=false}
 document.head.append(css,js)
}
async function card(){
 for(let i=0;;i++)try{
  if(!i)return await window.firstCard
  const r=await fetch('/api/card',{cache:'no-store',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error(r.status)
  return await r.json()
 }catch(e){if(i>1)throw e;await new Promise(r=>setTimeout(r,700))}
}
async function boot(){
 let fresh=true
 try{site=complete((await card()).shop);loadSaved();paint()}
 catch(e){
  console.error(e)
  fresh=false
  site=structuredClone(base);loadSaved();paint()
  $('#banner').hidden=false
  $('#banner').textContent='Не удалось загрузить свежие цены. Обновите страницу или напишите нам в ВК.'
 }
 document.documentElement.classList.remove('loading')
 if(location.hash==='#map'&&site.map.points.length)giftMap()
 else if(fresh&&/^#[\w-]+$/.test(location.hash)&&location.hash!=='#master')document.getElementById(location.hash.slice(1))?.scrollIntoView()
 openMaster()
}
function loadSaved(){try{for(const id of JSON.parse(localStorage.getItem(key)||'[]'))if(byId(id))saved.add(id)}catch{}}
addEventListener('hashchange',()=>{
 openMaster()
 if(location.hash==='#map'&&site.map.points.length)giftMap();else if(modal.open&&modal.classList.contains('giftView'))modal.close()
})
boot()

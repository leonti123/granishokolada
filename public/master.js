// Режим мастера. Меняет site, страницу перерисовывает paint() из app.js.
{
const PAGE={goods:'#collection',item:'#collection',prices:'#collection',groups:'#collection',tag:'#collection',mixes:'#mix',map:'.hero',awards:'.fame',reviews:'#reviews',study:'#study',faq:'#delivery',contacts:'#delivery'}
const undo=[]
let last=JSON.stringify(site),burst=0,dirty=false,editing=true,view='home',arg=null,bubble=null,paintSoon=0,typing=null,rev=0,past=[],open=false
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const ICON={up:'M12 20V5m-7 7 7-7 7 7',down:'M12 4v15m-7-7 7 7 7-7',del:'M5 7h14M10 7V4h4v3m3 0-1 13H8L7 7',back:'M20 12H5m7-7-7 7 7 7',x:'M5 5l14 14M19 5 5 19',undo:'M9 7H4V2m0 5c3-4 9-5 13-2s4 9 0 13-9 3-12 0',menu:'M4 6h16M4 12h16M4 18h16',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm7 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0',hidden:'M3 3l18 18M6 7c-3 2-4 5-4 5s4 7 10 7c2 0 4-1 5-2M10 5c7-1 12 7 12 7l-2 3',go:'m9 5 7 7-7 7'}
function make(tag,props={},...kids){
 const node=document.createElement(tag)
 for(const [k,v] of Object.entries(props)){
  if(k==='html')node.innerHTML=v
  else if(k==='class')node.className=v
  else if(k.startsWith('on')||k in node)node[k]=v
  else node.setAttribute(k,v)
 }
 node.append(...kids.flat().filter(k=>k!=null&&k!==false))
 return node
}
const icon=(name,label,onclick,extra={})=>make('button',{type:'button',class:'mIcon',title:label,'aria-label':label,html:svg(ICON[name]),onclick,...extra})
const button=(text,onclick,cls='')=>make('button',{type:'button',class:'mBtn '+cls,textContent:text,onclick})
const note=text=>make('p',{class:'mNote',textContent:text})

/* Каркас */
const toast=make('div',{id:'mToast',role:'status'}),status=make('span',{id:'mStatus',role:'status'})
const panelTitle=make('h2'),body=make('div',{class:'mBody'}),back=icon('back','Назад',()=>go(...(view==='item'?cameFrom:view==='tag'?['groups']:view==='prices'?['goods']:['home'])))
const panel=make('aside',{id:'mPanel','aria-label':'Режим мастера'},make('div',{class:'mHead'},back,panelTitle,icon('x','Закрыть панель',()=>openPanel(false))),body)
const menuBtn=make('button',{type:'button',class:'mBtn',html:svg(ICON.menu)+'<span>Разделы</span>',onclick:()=>{const on=panel.hidden;if(on)go('home');else openPanel(false)}})
const modeBtn=make('button',{type:'button',class:'mBtn',onclick:()=>setEditing(!editing)})
const undoBtn=icon('undo','Отменить последнюю правку',back1)
const saveBtn=button('Сохранить',save,'mMain')
const bar=make('div',{id:'mBar'},menuBtn,modeBtn,undoBtn,status,saveBtn,make('button',{type:'button',class:'mBtn mExit','aria-label':'Выйти',html:svg(ICON.x)+'<span>Выйти</span>',onclick:leave}))
const picker=make('dialog',{id:'mPicker','aria-label':'Выбор фотографии'})
document.body.append(bar,panel,toast,picker)
let toastTimer
function say2(text){
 toast.textContent=text;toast.classList.add('on')
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('on'),5200)
}
window.masterNote=say2

/* Правки, черновик, отмена */
function refresh(){
 clearTimeout(paintSoon)
 paintSoon=0
 try{paint()}catch(e){console.error(e)}
}
function state(){
 status.textContent=dirty?'Есть несохранённые правки':'Всё на сайте'
 saveBtn.disabled=!dirty||saving
 saveBtn.textContent=saving?'Сохраняю…':'Сохранить'
 undoBtn.disabled=!undo.length
}
function settle(){
 clearTimeout(burst);burst=0
 last=JSON.stringify(site)
 store.set('draft',dirty?{rev,site:JSON.parse(last)}:null).catch(()=>say2('Браузер не даёт хранить черновик. Проверьте, что это не приватное окно.'))
}
function change(work,redraw){
 if(burst&&(redraw||document.activeElement!==typing))settle()
 typing=document.activeElement
 if(!burst){undo.push(last);if(undo.length>80)undo.shift()}
 clearTimeout(burst)
 work()
 dirty=true
 burst=setTimeout(settle,600)
 if(redraw){settle();refresh();draw()}
 else if(!paintSoon)paintSoon=setTimeout(refresh,120)
 state()
}
function back1(){
 if(burst)settle()
 if(!undo.length)return
 site=JSON.parse(undo.pop())
 dirty=true
 settle();closeBubble();refresh()
 if(view==='item'&&!byId(arg))go('goods',null,false);else if(view==='tag'&&!tagOf(arg))go('groups',null,false);else draw()
 state()
}
const isInt=(n,min=0)=>Number.isInteger(n)&&n>=min&&n<=1000000
const okLink=u=>link(u)||site.sections.some(s=>'#'+s.id===u)||u==='#map'
function problem(){
 for(const g in site.groups)for(const t of site.groups[g])if(!t.name.trim())return ['Впишите название категории','groups']
 for(const x of site.goods){
  const name=x.name.trim()||'без названия',at=['item',x.id]
  if(!x.name.trim())return ['Впишите название товара',...at]
  if(!isInt(x.price))return ['Проверьте цену товара «'+name+'»',...at]
  if('min' in x&&(!isInt(x.min,2)||x.min>100))return ['Проверьте наименьшее количество у «'+name+'», от 2 до 100',...at]
  if(x.sizes?.some(s=>!isInt(s[0],1)||s[0]>1000||!isInt(s[1],1)))return ['Проверьте размеры и цены коробок у «'+name+'»',...at]
  if(x.sizes&&new Set(x.sizes.map(s=>s[0])).size<x.sizes.length)return ['Два одинаковых размера у «'+name+'»',...at]
  if(x.tastes?.some(t=>!t.name.trim()||!t.image))return ['У начинки нужны название и фото, товар «'+name+'»',...at]
  if(x.tastes&&new Set(x.tastes.map(t=>t.name)).size<x.tastes.length)return ['Две одинаковые начинки у «'+name+'»',...at]
  if(x.build&&(!x.sizes?.length||!x.tastes?.some(t=>!t.off)))return ['Для сборки коробки нужны размеры и хотя бы одна начинка, товар «'+name+'»',...at]
 }
 if(!site.goods.some(x=>!x.hidden))return ['Все товары скрыты. Покажите хотя бы один','goods']
 if(site.map.flavours.some(f=>!f.name.trim()||f.layers.some(l=>!l.name.trim())))return ['Впишите названия начинок и слоёв','map']
 if(site.awards.some(x=>!x.title.trim()))return ['Впишите заголовок награды','awards']
 if(site.reviews.some(x=>!x.name.trim()||!x.text.trim()))return ['Впишите имя и текст отзыва','reviews']
 if(site.study.some(x=>!x.title.trim()))return ['Впишите название курса','study']
 if(site.study.some(x=>x.options.some(o=>!o.name.trim()||!isInt(o.price,1))))return ['Проверьте варианты и цены курса','study']
 if(site.faq.some(x=>!x.q.trim()||!x.a.trim()))return ['Впишите вопрос и ответ','faq']
 const c=site.contacts
 if(c.phone&&!/^[78]\d{10}$/.test(c.phone.replace(/\D/g,'')))return ['Проверьте номер телефона, нужно 11 цифр','contacts']
 if([c.vk,c.chat].some(u=>u&&!link(u))||c.links.some(x=>!x.name.trim()||!link(x.url)))return ['Ссылки должны начинаться с https://','contacts']
 if(!site.title.trim())return ['Впишите название для вкладки','look']
 for(const s of site.sections)if(s.own&&(!s.title.trim()||s.button&&!okLink(s.url)))return [s.title.trim()?'Проверьте ссылку кнопки в разделе «'+s.title+'»':'Впишите заголовок своего раздела','sections']
}
const ERRORS={400:'Сервер не принял данные. Проверьте заполненные поля.',401:'Нужно войти снова.',403:'Пароль не подошёл.',409:'На сайте уже есть правки с другого устройства.',413:'Фото слишком большое.',429:'Слишком много попыток. Подождите 15 минут.'}
async function api(path,data){
 let r
 try{r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(45000)}:{cache:'no-store',signal:AbortSignal.timeout(20000)})}
 catch{throw Object.assign(Error('Нет связи с сайтом. Правки остались в черновике, попробуйте ещё раз.'),{status:0})}
 if(!r.ok)throw Object.assign(Error(ERRORS[r.status]||'Сервер не ответил. Правки остались в черновике, попробуйте ещё раз.'),{status:r.status})
 return r.json()
}
const take=data=>{rev=data.rev;past=data.history;return complete(data.shop)}
const base64=blob=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(blob)})
// Уже отправленные фото повторно не загружаем
const sent=new Map()
let saving=false
async function save(){
 if(saving)return
 const bad=problem()
 if(bad){go(bad[1],bad[2]??null);say2(bad[0]);return}
 settle();closeBubble()
 saving=true;state()
 const was=last
 try{
  const fresh=[...new Set(was.match(/up:[a-f0-9]{24}/g)||[])]
  for(const [i,id] of fresh.entries()){
   if(sent.has(id))continue
   say2('Отправляю фото '+(i+1)+' из '+fresh.length)
   if(!photos.has(id))throw Error('Одно из фото не нашлось на этом устройстве. Добавьте его ещё раз.')
   sent.set(id,(await api('upload',{image:await base64(photos.get(id).blob)})).photo)
  }
  const swap=t=>t.replace(/up:[a-f0-9]{24}/g,id=>sent.get(id)||id)
  const shop=JSON.parse(swap(was))
  take(await api('save',{base:rev,title:'Грани Шоколада',price:1,page:{brand:'Грани Шоколада',theme:'pine',shop}}))
  // Пока шла отправка, мастер мог продолжить правку
  if(burst)settle()
  dirty=last!==was
  site=JSON.parse(swap(last))
  undo.forEach((t,i)=>{undo[i]=swap(t)})
  settle();refresh()
  if(!panel.hidden&&!panel.contains(document.activeElement))draw()
  sent.clear()
  say2('Сохранено. Правки уже на сайте.')
 }catch(e){
  if(e.status===400)sent.clear()
  if(e.status===401)login()
  if(e.status===409)conflict();else say2(e.message)
 }
 saving=false;state()
}
async function conflict(){
 try{
  const data=await api('editor'),theirs=complete(data.shop)
  ask('Сайт меняли с другого устройства','Можно открыть свежий вариант с сайта или оставить свой. Если оставить свой, следующая кнопка «Сохранить» заменит чужие правки.',[
   ['Открыть с сайта',()=>{take(data);change(()=>{site=theirs},true);dirty=false;settle();state()}],
   ['Оставить мой',()=>{take(data);settle();state()}]])
 }catch(e){if(e.status===401)login();else say2(e.message)}
}
const dialog=make('dialog',{id:'mAsk'})
document.body.append(dialog)
function ask(title,text,options){
 dialog.replaceChildren(make('h2',{textContent:title}),note(text),make('div',{class:'mRow'},options.map(([t,work],i)=>button(t,()=>{dialog.close();work()},i?'':'mMain'))))
 dialog.showModal()
}
/* Вход */
const loginBox=make('dialog',{id:'mLogin','aria-label':'Вход в режим мастера'})
document.body.append(loginBox)
function login(){
 if(loginBox.open)return
 const pw=make('input',{type:'password',name:'password',autocomplete:'current-password',maxLength:128,required:true}),trouble=make('p',{class:'mTrouble',role:'alert'}),enter=make('button',{type:'submit',class:'mBtn mMain mWide',textContent:'Войти'})
 const form=make('form',{},make('h2',{textContent:'Режим мастера'}),make('input',{type:'text',name:'username',value:'master',autocomplete:'username',hidden:true}),make('label',{class:'mField'},make('span',{textContent:'Пароль'}),pw),make('label',{class:'mCheck'},make('input',{type:'checkbox',onchange:e=>{pw.type=e.target.checked?'text':'password'}}),make('span',{textContent:'Показать пароль'})),trouble,enter,button('Вернуться на сайт',leave,'mWide'))
 form.onsubmit=async e=>{
  e.preventDefault()
  enter.disabled=true;trouble.textContent=''
  try{
   await api('login',{pw:pw.value.trim()})
   loginBox.close()
   if(open)say2('Вы снова вошли. Нажмите «Сохранить» ещё раз.');else await enterStudio()
  }catch(err){trouble.textContent=err.status===401?'Пароль не подошёл':err.message;if(!loginBox.open)loginBox.showModal()}
  enter.disabled=false
 }
 loginBox.replaceChildren(form)
 loginBox.oncancel=e=>{e.preventDefault();if(!open)leave();else loginBox.close()}
 loginBox.showModal();pw.focus()
}
function leave(){
 if(burst)settle()
 Promise.race([open?api('logout',{}).catch(()=>{}):0,new Promise(r=>setTimeout(r,4000))]).then(()=>{
  history.replaceState(null,'',location.pathname+location.search)
  location.reload()
 })
}
function setEditing(on){
 editing=on
 document.body.classList.toggle('mEditing',on)
 modeBtn.innerHTML=svg(ICON.eye)+'<span>'+(on?'Просмотр':'Править')+'</span>'
 modeBtn.setAttribute('aria-label',on?'Посмотреть глазами покупателя':'Вернуться к правкам')
 closeBubble()
 if(!on)openPanel(false)
 for(const d of [zoom,modal])if(d.open)d.close()
}
function openPanel(on){
 panel.hidden=!on
 menuBtn.setAttribute('aria-expanded',on)
}
function go(name,value=null,scroll=true){
 closeBubble()
 if(!editing)setEditing(true)
 view=name;arg=value
 openPanel(true)
 draw()
 body.scrollTop=0
 const target=scroll&&PAGE[name]&&$(PAGE[name])
 if(target&&!target.hidden&&innerWidth>740)target.scrollIntoView({block:'start'})
}
function draw(){
 const top=body.scrollTop
 const [title,build]=VIEWS[view]
 panelTitle.textContent=title
 back.hidden=view==='home'
 body.replaceChildren(...[build()].flat().filter(Boolean))
 body.scrollTop=top
}

/* Поля */
function field(label,value,set,{rows,max=600,hint,...rest}={}){
 const input=make(rows?'textarea':'input',{value:value??'',maxLength:max,...(rows?{rows}:{}),...(hint?{'aria-label':label}:{}),...rest})
 input.oninput=()=>change(()=>set(input.value))
 return make('label',{class:'mField'},make('span',{textContent:label}),input,hint&&make('small',{textContent:hint}))
}
function number(label,value,set,opt={}){
 const f=field(label,value,()=>{}, {inputMode:'numeric',max:7,...opt}),input=f.querySelector('input')
 input.oninput=()=>{
  const n=input.value.replace(/\D/g,'')
  if(n!==input.value)input.value=n
  change(()=>set(n===''?-1:Number(n)))
 }
 return f
}
function check(label,value,set){
 const input=make('input',{type:'checkbox',checked:value})
 input.onchange=()=>change(()=>set(input.checked),true)
 return make('label',{class:'mCheck'},input,make('span',{textContent:label}))
}
function select(label,options,value,set){
 const input=make('select',{'aria-label':label},options.map(([v,t])=>new Option(t,v)))
 input.value=String(value)
 input.onchange=()=>change(()=>set(input.value),true)
 return make('label',{class:'mField'},make('span',{textContent:label}),input)
}
function arrows(list,i,remove){
 const swap=j=>change(()=>{[list[i],list[j]]=[list[j],list[i]]},true)
 return make('span',{class:'mTools'},icon('up','Выше',()=>swap(i-1),{disabled:!i}),icon('down','Ниже',()=>swap(i+1),{disabled:i===list.length-1}),remove&&icon('del','Удалить',remove))
}
const drop=(list,i)=>()=>{change(()=>list.splice(i,1),true);say2('Удалено. Вернуть можно стрелкой отмены.')}
const box=(title,tools,...kids)=>make('div',{class:'mBox'},make('div',{class:'mBoxHead'},make('b',{textContent:title}),tools),...kids)
const service=id=>site.services.find(x=>x.id===Number(id))

/* Фотографии */
async function convert(file,fill){
 let image
 try{image=await createImageBitmap(file)}catch{
  const url=URL.createObjectURL(file)
  try{image=new Image;image.src=url;await image.decode()}catch{throw Error('Файл «'+file.name+'» не открылся. Подойдёт фото JPG, PNG или WebP.')}finally{URL.revokeObjectURL(url)}
 }
 const k=Math.min(1,1400/Math.max(image.width,image.height)),canvas=make('canvas',{width:Math.round(image.width*k),height:Math.round(image.height*k)})
 const pen=canvas.getContext('2d')
 pen.drawImage(image,0,0,canvas.width,canvas.height)
 const encode=type=>new Promise(r=>canvas.toBlob(r,type,.85))
 pen.globalCompositeOperation='destination-over';pen.fillStyle=fill;pen.fillRect(0,0,canvas.width,canvas.height)
 const blob=await encode('image/jpeg')
 const id='up:'+Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('')
 await store.addPhoto(id,blob)
 return id
}
function upload(label,done,multiple=false,fill='#fff'){
 const input=make('input',{type:'file',accept:'image/*',multiple})
 input.onchange=async()=>{
  const files=[...input.files],ids=[]
  input.value=''
  say2(files.length>1?'Готовлю фотографии…':'Готовлю фото…')
  let trouble=''
  for(const f of files)try{ids.push(await convert(f,fill))}catch(e){trouble=e.message||'Фото не сохранилось. Проверьте свободное место.'}
  if(ids.length)done(ids)
  say2(trouble||(ids.length>1?'Фотографии добавлены':'Фото добавлено'))
 }
 return make('label',{class:'mBtn mMain mUpload'},label,input)
}
function choosePhoto(title,done,reset,fill){
 const used=d=>[...photos.keys(),...Object.values(d.images),d.map.image,...d.map.flavours.map(f=>f.cut),...d.sections.map(x=>x.image),...d.study.map(x=>x.image),...d.goods.flatMap(g=>[...(g.tastes||[]).map(t=>t.image),...g.pics])]
 const all=new Set([...used(site),...used(base)].filter(Boolean))
 const pick=id=>{picker.close();done(id)}
 picker.replaceChildren(
  make('div',{class:'mHead'},make('h2',{textContent:title}),icon('x','Закрыть',()=>picker.close())),
  make('div',{class:'mRow'},upload('Загрузить своё фото',ids=>pick(ids[0]),false,fill),reset&&button('Вернуть исходное',()=>pick(null))),
  make('div',{class:'mPhotos'},[...all].map((k,i)=>make('button',{type:'button','aria-label':'Фото '+(i+1),onclick:()=>pick(k)},make('img',{src:small(k),alt:'',loading:'lazy'})))))
 picker.showModal()
}
const SPOTS={business:'Фото для компаний',author:'Ваш портрет',award:'Фото рядом с наградами'}
const spot=k=>choosePhoto(SPOTS[k],id=>change(()=>{site.images[k]=id??base.images[k]},true),site.images[k]!==base.images[k])

/* Разделы панели */
const thumb=k=>make('img',{class:'mThumb',src:k?small(k):'mark.svg',alt:'',loading:'lazy'})
const photoLine=(k,title,done,clear)=>make('div',{class:'mRow'},k&&thumb(k),upload(k?'Заменить фото':'Загрузить фото',ids=>done(ids[0])),button('Выбрать с сайта',()=>choosePhoto(title,done)),k&&clear&&button('Убрать',clear))
const uid=p=>p+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36)
const tagOf=id=>Object.values(site.groups).flat().find(t=>t.id===id)
const GROUP={kind:'Вид',event:'Повод',who:'Кому'}
// Необязательные поля товара храним только когда они нужны
const put=(o,k,v)=>{if(v===false||v===''||v==null||Array.isArray(v)&&!v.length)delete o[k];else o[k]=v}
const priceText=n=>n>0?money(n):'Цена не указана'

/* Товары */
let cameFrom=['goods',null]
const seek={q:'',tag:'',limit:40}
const STATES={'':'Все товары','!price':'Без цены','!hidden':'Скрытые','!archive':'Прошлые годы','!photo':'Без фото','!none':'Без категории'}
const matches=()=>{
 const q=normal(seek.q.trim())
 const test={'':()=>true,'!price':x=>!x.archive&&!(x.price>0)&&!x.sizes,'!hidden':x=>x.hidden,'!archive':x=>x.archive,'!photo':x=>!x.pics.length,'!none':x=>!x.tags.length}[seek.tag]||(x=>x.tags.includes(seek.tag))
 return site.goods.filter(x=>test(x)&&(!q||normal(x.name+' '+x.text+' '+x.id).includes(q)))
}
const openItem=(id,scroll)=>{if(view!=='item')cameFrom=[['tag','prices','mixes','map','home'].includes(view)?view:'goods',view==='tag'?arg:null];go('item',id,scroll)}
function addItem(tags=[]){
 const id=uid('n')
 change(()=>site.goods.unshift({id,name:'',text:'',price:0,pics:[],tags}))
 openItem(id);body.querySelector('input')?.focus()
}
function filterBar(redraw){
 const input=make('input',{type:'search',value:seek.q,placeholder:'Название товара','aria-label':'Найти товар'})
 input.oninput=()=>{seek.q=input.value;seek.limit=40;redraw()}
 const pick=make('select',{'aria-label':'Какие товары показать'},Object.entries(STATES).map(([v,t])=>new Option(t,v)),Object.entries(GROUP).map(([g,t])=>make('optgroup',{label:t},site.groups[g].map(x=>new Option(x.name,x.id)))))
 pick.value=seek.tag
 pick.onchange=()=>{seek.tag=pick.value;seek.limit=40;redraw()}
 return make('div',{class:'mPair'},make('label',{class:'mField'},make('span',{textContent:'Поиск'}),input),make('label',{class:'mField'},make('span',{textContent:'Показать'}),pick))
}
function goodsView(){
 const list=make('div',{class:'mList'})
 function fillList(){
  const rows=matches(),part=rows.slice(0,seek.limit)
  list.replaceChildren(note('Найдено: '+rows.length),...part.map(x=>{
   const price=make('input',{value:x.price>0?x.price:'',placeholder:'запрос',inputMode:'numeric',maxLength:7,'aria-label':'Цена, '+x.name})
   price.oninput=()=>{price.value=price.value.replace(/\D/g,'');change(()=>{x.price=Number(price.value)})}
   return make('div',{class:'mGift'+(x.hidden?' off':'')},
    make('button',{type:'button',class:'mOpen',onclick:()=>openItem(x.id,false)},thumb(x.pics[0]),make('span',{textContent:x.name||'Без названия'})),
    x.sizes?make('span',{class:'mPrice',textContent:'от '+money(minimum(x))}):make('label',{class:'mPrice'},price,'₽'),
    make('span',{class:'mTools'},icon(x.hidden?'hidden':'eye',x.hidden?'Показать на сайте':'Скрыть с сайта',()=>change(()=>put(x,'hidden',!x.hidden),true)),icon('up','Поставить первым',()=>{change(()=>{site.goods.splice(site.goods.indexOf(x),1);site.goods.unshift(x)},true);say2('«'+x.name+'» теперь первый в каталоге')},{disabled:site.goods[0]===x})))
  }),...(rows.length>part.length?[button('Показать ещё',()=>{seek.limit+=60;fillList()},'mWide')]:[]))
 }
 fillList()
 return [button('Добавить товар',()=>addItem(tagOf(seek.tag)?[seek.tag]:[]),'mMain mWide'),filterBar(fillList),
  note('Цену можно менять прямо в списке. Пустая цена показывается как «'+say('ask')+'».'),
  button('Изменить цены сразу у многих',()=>go('prices',null,false),'mWide'),list]
}
function pricesView(){
 const count=note(''),percent=make('input',{inputMode:'numeric',maxLength:4,value:'10','aria-label':'На сколько процентов'})
 const chosen=()=>matches().filter(x=>x.price>0||x.sizes)
 const tell=()=>{count.textContent='Изменится товаров: '+chosen().length}
 tell()
 return [note('Выберите товары и на сколько процентов поднять или снизить цену. Для снижения поставьте минус. Итог округляется до 10 ₽.'),filterBar(tell),
  make('label',{class:'mField'},make('span',{textContent:'Процент'}),percent),count,
  button('Пересчитать цены',()=>{
   const n=Number(percent.value.replace(',','.').replace('−','-')),rows=chosen()
   if(!Number.isFinite(n)||!n||n<-90||n>300)return say2('Впишите процент от −90 до 300')
   if(!rows.length)return say2('Товаров с ценой не нашлось')
   const next=v=>Math.min(1000000,Math.max(10,Math.round(v*(1+n/100)/10)*10))
   ask('Пересчитать '+plural(rows.length,'товар','товара','товаров')+'?','Цены изменятся на '+(n>0?'+':'−')+Math.abs(n)+'%. Вернуть можно стрелкой отмены.',[['Пересчитать',()=>{change(()=>{for(const x of rows){if(x.price>0)x.price=next(x.price);x.sizes?.forEach(s=>{s[1]=next(s[1])})}},true);say2('Цены пересчитаны. Проверьте и нажмите «Сохранить».')}],['Отмена',()=>{}]])
  },'mMain mWide')]
}
function photosBox(x){
 return box('Фотографии',null,
  x.pics.length>0&&make('div',{class:'mShots'},x.pics.map((k,i)=>make('div',{},thumb(k),make('span',{class:'mTools'},icon('up','Сделать раньше',()=>change(()=>{[x.pics[i-1],x.pics[i]]=[x.pics[i],x.pics[i-1]]},true),{disabled:!i}),icon('del','Удалить фото',drop(x.pics,i)))))),
  make('div',{class:'mRow'},upload('Загрузить фото',ids=>change(()=>x.pics.push(...ids.slice(0,20-x.pics.length)),true),true),button('Выбрать с сайта',()=>choosePhoto('Фото товара',id=>change(()=>{if(x.pics.length<20&&!x.pics.includes(id))x.pics.push(id)},true)))),
  note('Первое фото видно в каталоге. Можно загрузить сразу несколько.'))
}
function tagsBox(x){
 return box('Категории',null,...Object.entries(GROUP).map(([g,title])=>make('div',{class:'mField'},make('span',{textContent:title}),make('div',{class:'mTags'},
  site.groups[g].map(t=>make('button',{type:'button',class:'mChip','aria-pressed':String(x.tags.includes(t.id)),textContent:t.name,onclick:()=>change(()=>{const i=x.tags.indexOf(t.id);if(i<0)x.tags.push(t.id);else x.tags.splice(i,1)},true)})),
  make('button',{type:'button',class:'mChip mNew',textContent:'+ Новая',onclick:()=>newTag(g,id=>change(()=>x.tags.push(id),true))})))))
}
function newTag(g,done){
 const input=make('input',{maxLength:40,'aria-label':'Название категории',placeholder:g==='kind'?'Например, Карамель':g==='event'?'Например, Свадьба':'Например, Врачу'})
 const add=()=>{
  const name=input.value.trim()
  if(!name)return input.focus()
  if(site.groups[g].some(t=>normal(t.name)===normal(name)))return say2('Такая категория уже есть')
  const id=uid('t');dialog.close()
  change(()=>site.groups[g].push({id,name}),true);done(id)
 }
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}}
 dialog.replaceChildren(make('h2',{textContent:'Новая категория · '+GROUP[g]}),make('label',{class:'mField'},make('span',{textContent:'Название'}),input),make('div',{class:'mRow'},button('Добавить',add,'mMain'),button('Отмена',()=>dialog.close())))
 dialog.showModal();input.focus()
}
const plain=(value,set,opt={})=>{const n=make('input',{value,...opt});n.oninput=()=>change(()=>set(n.value));return n}
const digits=(value,set,label)=>{const n=make('input',{value:value<0?'':value,inputMode:'numeric',maxLength:7,'aria-label':label});n.oninput=()=>{n.value=n.value.replace(/\D/g,'');change(()=>set(n.value===''?-1:Number(n.value)))};return n}
function sizesBox(x){
 const list=x.sizes||[]
 return box('Размеры коробки и цены',null,note(list.length?'Покупатель выберет размер в карточке. Обычная цена при этом не показывается.':'Добавьте, если цена зависит от числа конфет.'),
  ...list.map((s,i)=>make('div',{class:'mLine mSize'},digits(s[0],v=>{s[0]=v},'Сколько штук'),make('span',{textContent:'шт.'}),digits(s[1],v=>{s[1]=v},'Цена коробки'),make('span',{textContent:'₽'}),icon('del','Удалить размер',()=>change(()=>{list.splice(i,1);put(x,'sizes',list)},true)))),
  button('Добавить размер',()=>change(()=>{const l=list.at(-1);put(x,'sizes',[...list,l?[l[0]+1,l[1]]:[4,x.price>0?x.price:1000]])},true)))
}
function tastesBox(x){
 const list=x.tastes||[]
 return box('Начинки в разрезе',null,note('Фото разреза видно в карточке, по нажатию оно открывается крупно. Начинку, которой сейчас нет, снимите с показа.'),
  ...list.map((t,i)=>make('div',{class:'mTaste'+(t.off?' off':'')},thumb(t.image),plain(t.name,v=>{t.name=v},{maxLength:90,placeholder:'Название начинки','aria-label':'Название начинки'}),
   make('span',{class:'mTools'},icon(t.off?'hidden':'eye',t.off?'Вернуть в выбор':'Сейчас нет в наличии',()=>change(()=>put(t,'off',!t.off),true)),icon('up','Выше',()=>change(()=>{[list[i-1],list[i]]=[list[i],list[i-1]]},true),{disabled:!i}),icon('del','Удалить',()=>{change(()=>{list.splice(i,1);put(x,'tastes',list)},true);say2('Удалено. Вернуть можно стрелкой отмены.')})),
   make('div',{class:'mRow'},upload('Заменить фото',ids=>change(()=>{t.image=ids[0]},true)),button('Выбрать с сайта',()=>choosePhoto('Разрез начинки',id=>change(()=>{t.image=id},true)))))),
  upload('Добавить начинки по фото',ids=>change(()=>{x.tastes=[...list,...ids.map((image,i)=>({name:'Новая начинка '+(list.length+i+1),image}))]},true),true),
  list.length>0&&check('Покупатель собирает коробку сам',!!x.build,v=>{put(x,'build',v)}))
}
function itemView(){
 const x=byId(arg)
 if(!x)return note('Этого товара уже нет.')
 const i=site.goods.indexOf(x)
 return [
  field('Название',x.name,v=>{x.name=v},{max:80}),
  !x.sizes&&number('Цена, ₽',x.price>0?x.price:'',v=>{x.price=Math.max(0,v)},{hint:'Если оставить пустой, будет «'+say('ask')+'»'}),
  field('Описание',x.text,v=>{x.text=v},{rows:4,max:1500}),
  field('Пометка мелким шрифтом',x.note||'',v=>put(x,'note',v),{max:200,placeholder:say('terms')}),
  photosBox(x),tagsBox(x),sizesBox(x),tastesBox(x),
  number('Продаётся от, шт.',x.min||'',v=>put(x,'min',v>1?v:null),{max:3,hint:'Например, 5 для макарон. Пусто, если можно взять одну'}),
  check('Скрыть с сайта',!!x.hidden,v=>put(x,'hidden',v)),
  check('Изделие прошлых лет',!!x.archive,v=>put(x,'archive',v)),
  make('div',{class:'mRow'},button('Поставить первым',()=>{change(()=>{site.goods.splice(i,1);site.goods.unshift(x)},true);say2('Товар первый в каталоге')}),
   button('Сделать копию',()=>{const id=uid('n');change(()=>site.goods.splice(i+1,0,{...structuredClone(x),id,name:(x.name+' (копия)').slice(0,80)}));go('item',id,false);say2('Это копия, измените её как нужно')})),
  button('Удалить товар',()=>{change(()=>{site.goods.splice(site.goods.indexOf(x),1);if(site.map.goods===x.id)site.map.goods=''});go(...cameFrom,false);say2('Товар удалён. Вернуть можно стрелкой отмены.')},'mDanger')]
}
/* Категории */
function groupsView(){
 return [note('Категории видны над каталогом. Новую покупатели увидят, когда в ней появится хотя бы один товар.'),
  ...Object.entries(GROUP).map(([g,title])=>{
   const list=site.groups[g]
   return box(title,null,field('Как назвать на сайте',wording('group.'+g),setText('group.'+g,words['group.'+g]),{max:30}),
    ...list.map((t,i)=>make('div',{class:'mGift'+(t.hidden?' off':'')},make('button',{type:'button',class:'mOpen',onclick:()=>go('tag',t.id,false)},make('span',{textContent:t.name+' · '+site.goods.filter(x=>x.tags.includes(t.id)).length})),
     make('span',{class:'mTools'},icon(t.hidden?'hidden':'eye',t.hidden?'Показать':'Скрыть',()=>change(()=>put(t,'hidden',!t.hidden),true)),...arrows(list,i).childNodes))),
    button('Добавить категорию',()=>newTag(g,id=>go('tag',id,false)),'mWide'))
  })]
}
function tagView(){
 const t=tagOf(arg)
 if(!t)return note('Этой категории уже нет.')
 const list=make('div',{class:'mList'}),input=make('input',{type:'search',placeholder:'Найти товар и отметить','aria-label':'Найти товар'})
 let limit=40
 function fillList(){
  const q=normal(input.value.trim()),rows=site.goods.filter(x=>!q||normal(x.name+' '+x.text).includes(q)).sort((a,b)=>b.tags.includes(t.id)-a.tags.includes(t.id))
  list.replaceChildren(...rows.slice(0,limit).map(x=>{
   const c=make('input',{type:'checkbox',checked:x.tags.includes(t.id)})
   c.onchange=()=>change(()=>{const i=x.tags.indexOf(t.id);if(c.checked&&i<0)x.tags.push(t.id);if(!c.checked&&i>=0)x.tags.splice(i,1)})
   return make('label',{class:'mCheck'},c,thumb(x.pics[0]),make('span',{textContent:x.name||'Без названия'}))
  }),...(rows.length>limit?[button('Показать ещё',()=>{limit+=60;fillList()},'mWide')]:[]))
 }
 input.oninput=()=>{limit=40;fillList()};fillList()
 return [field('Название категории',t.name,v=>{t.name=v},{max:40}),check('Скрыть категорию с сайта',!!t.hidden,v=>put(t,'hidden',v)),
  button('Добавить новый товар сюда',()=>addItem([t.id]),'mWide'),
  make('label',{class:'mField'},make('span',{textContent:'Какие товары входят'}),input),list,
  button('Удалить категорию',()=>{change(()=>{for(const g in site.groups)site.groups[g]=site.groups[g].filter(x=>x.id!==t.id);for(const x of site.goods)x.tags=x.tags.filter(k=>k!==t.id)});go('groups',null,false);say2('Категория удалена, товары остались. Вернуть можно стрелкой отмены.')},'mDanger')]
}
/* Карта вкусов */
let point=0
function mapView(){
 const m=site.map,plate=make('div',{class:'mMap'}),im=make('img',{src:src(m.image),alt:'Коробка',draggable:false}),under=make('div')
 point=Math.min(point,m.points.length-1)
 const flavourName=id=>m.flavours.find(f=>f.id===id)?.name
 function place(e){const r=plate.getBoundingClientRect(),k=v=>Math.round(Math.min(98,Math.max(2,v*100))*10)/10;return [k((e.clientX-r.left)/r.width),k((e.clientY-r.top)/r.height)]}
 function paintPoints(){
  plate.querySelectorAll('button').forEach(b=>b.remove())
  plate.append(...m.points.map((p,i)=>{
   const b=make('button',{type:'button',class:'mPoint',textContent:i+1,'aria-label':'Конфета '+(i+1)+', '+flavourName(p.f),'aria-pressed':String(i===point)})
   b.style.left=p.x+'%';b.style.top=p.y+'%'
   b.onpointerdown=e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);point=i
    plate.querySelectorAll('button').forEach((n,j)=>n.setAttribute('aria-pressed',String(i===j)));paintUnder()
    b.onpointermove=e=>{const [x,y]=place(e);b.style.left=x+'%';b.style.top=y+'%';b.at=[x,y]}
   }
   b.onpointerup=b.onpointercancel=()=>{b.onpointermove=null;if(b.at){const [x,y]=b.at;b.at=null;change(()=>{p.x=x;p.y=y});settle()}}
   b.onclick=e=>{e.stopPropagation();if(point!==i){point=i;paintPoints();paintUnder()}}
   b.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();change(()=>{p.x=Math.min(98,Math.max(2,p.x+d[0]));p.y=Math.min(98,Math.max(2,p.y+d[1]))});b.style.left=p.x+'%';b.style.top=p.y+'%'}
   return b
  }))
 }
 function paintUnder(){
  const p=m.points[point]
  under.replaceChildren(...(p?[select('Начинка у конфеты '+(point+1),m.flavours.map(f=>[f.id,f.name]),p.f,v=>{p.f=v}),button('Убрать эту отметку',()=>change(()=>m.points.splice(point,1),true))]:[]))
 }
 plate.append(im)
 im.onload=()=>{if(m.image!=='tree')plate.style.aspectRatio=Math.min(1.7,Math.max(.8,im.naturalWidth/im.naturalHeight))}
 plate.onclick=e=>{
  if(e.target.closest('button'))return
  if(!m.flavours.length)return say2('Сначала добавьте начинку ниже')
  if(m.points.length>=60)return say2('Больше 60 отметок поставить нельзя')
  const [x,y]=place(e);point=m.points.length
  change(()=>m.points.push({x,y,f:m.points.at(-1)?.f||m.flavours[0].id}),true)
 }
 paintPoints();paintUnder()
 const range=make('input',{type:'range',min:40,max:220,step:5,value:m.size,'aria-label':'Размер конфет на фото'})
 range.oninput=()=>change(()=>{m.size=Number(range.value)})
 return [
  note('Нажмите на фото, чтобы поставить отметку. Отметку можно перетащить. Если убрать все отметки, на первом экране останется просто фото.'),
  plate,under,
  photoLine('','Фото коробки',id=>change(()=>{m.image=id},true)),
  m.image!==base.map.image&&button('Вернуть исходное фото',()=>change(()=>{m.image=base.map.image},true)),
  make('label',{class:'mField'},make('span',{textContent:'Размер конфет на фото'}),range),
  select('Какой товар открывает кнопка',[['','Без кнопки'],...site.goods.map(g=>[g.id,g.name||'Без названия'])],m.goods,v=>{m.goods=v}),
  field('Пометка о сезонных начинках',wording('map.note'),setText('map.note',words['map.note']),{rows:2,max:200}),
  make('h3',{class:'mSub',textContent:'Начинки'}),
  ...m.flavours.map((f,i)=>{
   const uses=m.points.filter(p=>p.f===f.id).length,picture=make('div',{class:'mCut',html:f.cut?'':cutSvg(f)})
   if(f.cut)picture.append(make('img',{src:src(f.cut),alt:''}))
   const node=box(f.name||'Начинка',arrows(m.flavours,i,uses?null:drop(m.flavours,i)),picture,
    field('Название конфеты',f.name,v=>{f.name=v},{max:60}),field('Вкус',f.text,v=>{f.text=v},{rows:2,max:200}),
    make('div',{class:'mField'},make('span',{textContent:'Настоящее фото разреза'}),photoLine(f.cut,'Фото разреза',id=>change(()=>{f.cut=id},true),()=>change(()=>{f.cut=''},true))),
    select('Форма конфеты',[['ball','Круглая'],['drop','Сосулька'],['hex','Шестигранник']],f.shape,v=>{f.shape=v}),
    !f.cut&&make('div',{class:'mField'},make('span',{textContent:'Рисунок разреза, слои сверху вниз'}),
     make('div',{class:'mLine'},make('span',{textContent:'Корпус'}),colorInput(f.shell,'Цвет корпуса',v=>{f.shell=v})),
     f.layers.map((l,j)=>make('div',{class:'mLine'},colorInput(l.color,'Цвет слоя',v=>{l.color=v}),plain(l.name,v=>{l.name=v},{maxLength:50,'aria-label':'Название слоя'}),arrows(f.layers,j,()=>change(()=>f.layers.splice(j,1),true)))),
     f.layers.length<6&&button('Добавить слой',()=>change(()=>f.layers.push({name:'Новый слой',color:'#c98748'}),true))),
    uses>0&&note('Отмечена на фото: '+uses+'. Удалить начинку можно после того, как у этих конфет выбрана другая.'))
   node.dataset.row=f.id
   return node
  }),
  button('Добавить начинку',()=>change(()=>m.flavours.push({id:uid('f'),name:'Новая начинка',text:'',shape:'ball',shell:'#7a4326',cut:'',layers:[{name:'Начинка',color:'#c98748'}]}),true),'mWide')]
}
const colorInput=(value,label,set)=>{const n=make('input',{type:'color',value,'aria-label':label});n.oninput=()=>change(()=>set(n.value));n.onchange=()=>change(()=>set(n.value),true);return n}
const rowBox=(i,...a)=>{const n=box(...a);n.dataset.row=i;return n}
const TEXT_GROUPS=[['Шапка и подвал',['brand','nav.','footer']],['Первый экран',['hero.','map.']],['Сборка коробки',['mix.','say.build','say.choice','say.allChoice']],['Каталог и карточки',['goods.','group.','say.ask','say.terms','say.old','say.oldText','say.inside','say.scheme']],['Карта вкусов и QR-код',['say.hint','say.giftText','say.mapText']],['Компаниям',['corp.','say.corpName','say.corpText']],['Обо мне',['author.']],['Отзывы, обучение, доставка',['reviews.','study.','delivery.']]]
const setText=(key,initial)=>v=>{if(v===initial)delete site.texts[key];else site.texts[key]=v}
const NAMES={mix:'Сборка коробки',collection:'Каталог подарков',business:'Для компаний',author:'Обо мне и награды',reviews:'Отзывы',study:'Обучение',delivery:'Заказ и доставка'}
const noPrice=()=>site.goods.filter(x=>!x.archive&&!x.hidden&&!(x.price>0)&&!x.sizes).length
const VIEWS={
 home:['Что поменять',()=>[
  note('Нажмите на текст, фото или товар прямо на странице, и рядом откроется правка. Всё остальное есть в разделах ниже.'),
  noPrice()>0&&button('Товары без цены: '+noPrice(),()=>{Object.assign(seek,{q:'',tag:'!price',limit:40});go('goods')},'mWide'),
  make('nav',{class:'mMenu'},[
   ['goods','Товары и цены','Всего: '+site.goods.length],['groups','Категории',Object.values(site.groups).flat().filter(t=>!t.hidden).map(t=>t.name).join(', ')],
   ['map','Первый экран и карта вкусов',site.map.flavours.map(f=>f.name).join(', ')],['mixes','Начинки для сборки коробки',site.goods.filter(x=>x.build).map(x=>x.name).join(', ')],
   ['awards','Обо мне и награды',site.awards.map(a=>a.title).join(', ')],['reviews','Отзывы',site.reviews.length+' на сайте'],['study','Обучение',site.study.map(s=>s.title).join(', ')],['faq','Заказ и доставка','Вопросов: '+site.faq.length],['contacts','Контакты','ВК, телефон, мессенджеры'],
   ['photos','Фото на странице','Портрет, награды, компаниям'],['look','Цвета, шрифт, объявление','Готовые сочетания'],['sections','Разделы страницы','Порядок, скрытие, свои разделы'],['texts','Все тексты списком','Включая подсказки'],['versions','Прошлые версии','Вернуть сайт как был'],['password','Пароль','Сменить пароль для входа']
  ].map(([k,t,d])=>make('button',{type:'button',onclick:()=>{if(k==='goods')Object.assign(seek,{q:'',tag:'',limit:40});go(k)}},make('b',{textContent:t}),make('small',{textContent:d}),make('i',{html:svg(ICON.go)})))),
  note('После кнопки «Сохранить» правки сразу видят все, кто открывает сайт. До этого они лежат в черновике на вашем устройстве.')]],
 goods:['Товары и цены',goodsView],
 prices:['Пересчёт цен',pricesView],
 item:['Товар',itemView],
 groups:['Категории',groupsView],
 tag:['Категория',tagView],
 map:['Первый экран и карта вкусов',mapView],
 mixes:['Начинки для сборки',()=>[
  note('Откройте вид конфет, чтобы добавить начинку с фото разреза, убрать сезонную или поменять цены коробок.'),
  ...site.goods.filter(x=>x.build).map(x=>make('button',{type:'button',class:'mSpot',onclick:()=>openItem(x.id,false)},thumb(x.pics[0]),make('span',{},make('b',{textContent:x.name}),make('small',{textContent:'Начинок: '+tastesOf(x).length})))),
  button('Добавить вид конфет',()=>{const id=uid('n');change(()=>site.goods.unshift({id,name:'Новый вид конфет',text:'',price:0,pics:[],tags:[],sizes:[[4,1000]]}));go('item',id,false);say2('Добавьте начинки по фото и включите сборку коробки')},'mWide')]],
 awards:['Обо мне и награды',()=>[
  ...['author.kick','author.name','author.one','author.two'].map((k,i)=>field(['Строка над именем','Имя','Первый абзац','Второй абзац'][i],wording(k),setText(k,words[k]),i>1?{rows:4,max:900}:{max:90})),
  button('Поменять портрет',()=>spot('author'),'mWide'),button('Поменять фото наград',()=>spot('award'),'mWide'),
  make('h3',{class:'mSub',textContent:'Награды и события'}),
  button('Добавить награду',()=>change(()=>site.awards.unshift({title:'Новая награда',text:''}),true),'mMain mWide'),
  ...site.awards.map((x,i)=>rowBox(i,x.title||'Награда',arrows(site.awards,i,drop(site.awards,i)),field('Заголовок',x.title,v=>{x.title=v},{max:80}),field('Подробности',x.text,v=>{x.text=v},{rows:3,max:300})))]],
 reviews:['Отзывы',()=>[
  button('Добавить отзыв',()=>change(()=>site.reviews.unshift({name:'',date:'',text:''}),true),'mMain mWide'),
  ...site.reviews.map((x,i)=>rowBox(i,x.name||'Новый отзыв',arrows(site.reviews,i,drop(site.reviews,i)),
   field('Имя',x.name,v=>{x.name=v},{max:60}),field('Дата или откуда отзыв',x.date,v=>{x.date=v},{max:40}),field('Текст',x.text,v=>{x.text=v},{rows:4,max:700})))]],
 study:['Обучение',()=>[
  ...site.study.map((x,i)=>rowBox(i,x.title||'Курс',arrows(site.study,i,drop(site.study,i)),
   field('Название',x.title,v=>{x.title=v},{max:80}),field('Строка над названием',x.small,v=>{x.small=v},{max:60}),field('Описание',x.text,v=>{x.text=v},{rows:4,max:500}),
   field('Цена словами',x.cost,v=>{x.cost=v},{max:90}),field('Надпись на кнопке',x.button,v=>{x.button=v},{max:40}),field('Текст в окне записи',x.about,v=>{x.about=v},{rows:3,max:900}),
   make('div',{class:'mField'},make('span',{textContent:'Варианты участия с ценой'}),x.options.map((o,j)=>make('div',{class:'mLine'},plain(o.name,v=>{o.name=v},{maxLength:60,'aria-label':'Название варианта'}),digits(o.price,v=>{o.price=v},'Цена варианта'),icon('del','Удалить вариант',drop(x.options,j)))),button('Добавить вариант',()=>change(()=>x.options.push({name:'Новый вариант',price:1000}),true))),
   photoLine(x.image,'Фото курса',id=>change(()=>{x.image=id},true),()=>change(()=>{x.image=''},true)))),
  button('Добавить курс',()=>change(()=>site.study.push({id:uid('s'),small:'',title:'Новый курс',text:'',cost:'',image:'',button:'Записаться',about:'',options:[]}),true),'mWide')]],
 faq:['Заказ и доставка',()=>[
  ...site.faq.map((x,i)=>rowBox(i,x.q||'Новый вопрос',arrows(site.faq,i,drop(site.faq,i)),field('Вопрос',x.q,v=>{x.q=v},{rows:2,max:140}),field('Ответ',x.a,v=>{x.a=v},{rows:5,max:1200}))),
  button('Добавить вопрос',()=>change(()=>site.faq.push({q:'Новый вопрос',a:''}),true),'mWide')]],
 contacts:['Контакты',()=>{
  const c=site.contacts
  return [
   field('Группа ВК',c.vk,v=>{c.vk=v.trim()},{max:300,type:'url'}),
   field('Ссылка на сообщения ВК',c.chat,v=>{c.chat=v.trim()},{max:300,type:'url'}),
   field('Телефон, если хотите показать',c.phone,v=>{c.phone=v.trim()},{max:24,type:'tel'}),
   ...c.links.map((x,i)=>box(x.name||'Ссылка',arrows(c.links,i,drop(c.links,i)),field('Название',x.name,v=>{x.name=v},{max:30}),field('Ссылка',x.url,v=>{x.url=v.trim()},{max:300,type:'url',placeholder:'https://'}))),
   button('Добавить мессенджер или ссылку',()=>change(()=>c.links.push({name:'MAX',url:''}),true),'mWide')]
 }],
 photos:['Фото на странице',()=>[...Object.keys(SPOTS).map(k=>make('button',{type:'button',class:'mSpot',onclick:()=>spot(k)},thumb(site.images[k]),make('span',{},make('b',{textContent:SPOTS[k]}),make('small',{textContent:'Заменить'})))),button('Фото на первом экране',()=>go('map'),'mWide')]],
 look:['Цвета, шрифт, объявление',()=>{
  const sets=[['Как сейчас',base.look],['Весна',{pine:'#5b2a4f',gold:'#ffd3dc',wine:'#a63a62',paper:'#fff8f7'}],['Синяя ночь',{pine:'#14284f',gold:'#f5d692',wine:'#7c2b45',paper:'#fbfaf5'}],['Шоколад',{pine:'#40241a',gold:'#f2cf98',wine:'#8a3a24',paper:'#fff9f0'}],['Вишня',{pine:'#5e1226',gold:'#ffd9a0',wine:'#274b3c',paper:'#fffaf4'}],['Море',{pine:'#0c4a57',gold:'#ffe0a8',wine:'#b0463c',paper:'#f9fcfa'}]]
  return [
   field('Объявление над шапкой',site.banner,v=>{site.banner=v},{rows:2,max:160,placeholder:'Заказы к 8 Марта принимаю до 5 числа'}),
   make('div',{class:'mField'},make('span',{textContent:'Готовые сочетания'}),make('div',{class:'mSets'},sets.map(([name,c])=>make('button',{type:'button','aria-pressed':String(COLORS.every(k=>c[k]===site.look[k])),onclick:()=>change(()=>{for(const k of COLORS)site.look[k]=c[k]},true)},make('i',{style:`background:linear-gradient(90deg,${c.pine} 40%,${c.gold} 40% 70%,${c.wine} 70%)`}),name)))),
   make('div',{class:'mColors'},[['pine','Основной тёмный'],['gold','Золото и кнопки'],['wine','Цены и компаниям'],['paper','Светлый фон']].map(([k,t])=>field(t,site.look[k],v=>{site.look[k]=v},{type:'color'}))),
   select('Шрифт заголовков',[['Gar','Изящный, как сейчас'],['Golos','Спокойный'],['Caveat','Рукописный']],site.look.font,v=>{site.look.font=v}),
   field('Название во вкладке и поиске',site.title,v=>{site.title=v},{rows:2,max:110})]
 }],
 sections:['Разделы страницы',()=>[
  ...site.sections.map((x,i)=>box(NAMES[x.id]||x.title||'Свой раздел',arrows(site.sections,i,x.own?drop(site.sections,i):null),
   check('Показывать',x.on,v=>{x.on=v}),
   ...(x.own?[field('Заголовок',x.title,v=>{x.title=v},{max:80}),field('Текст',x.text,v=>{x.text=v},{rows:5,max:1500}),
    field('Надпись на кнопке',x.button,v=>{x.button=v},{max:40}),field('Куда ведёт кнопка',x.url,v=>{x.url=v.trim()},{max:300,placeholder:'https:// или #collection'}),
    make('div',{class:'mRow'},x.image&&thumb(x.image),button(x.image?'Заменить фото':'Добавить фото',()=>choosePhoto('Фото раздела',id=>change(()=>{x.image=id},true))),x.image&&button('Убрать',()=>change(()=>{x.image=''},true)))]:[]))),
  button('Добавить свой раздел',()=>{
   const id='own-'+Date.now().toString(36)
   change(()=>site.sections.push({id,on:true,own:true,title:'Новый раздел',text:'',button:'',url:'',image:''}),true)
   document.getElementById(id).scrollIntoView({block:'center'})
  },'mWide'),
  note('Шапка и первый экран всегда на месте.')]],
 texts:['Все тексты',()=>{
  const keys=[...Object.keys(words),...Object.keys(phrases).map(k=>'say.'+k)],taken=new Set()
  return [...TEXT_GROUPS.map(([name,starts])=>{
   const list=keys.filter(k=>!taken.has(k)&&starts.some(s=>k===s||s.endsWith('.')&&k.startsWith(s)))
   list.forEach(k=>taken.add(k))
   return make('details',{class:'mBox'},make('summary',{textContent:name}),list.map(k=>{
    const phrase=k.startsWith('say.')&&phrases[k.slice(4)],initial=phrase?phrase[1]:words[k],value=site.texts[k]??initial
    return field(phrase?phrase[0]:initial.replace(/\n/g,' ').slice(0,48),value,setText(k,initial),{rows:Math.min(6,Math.ceil(value.length/40)+value.split('\n').length-1)||1,max:900})
   }))
  })]
 }],
 versions:['Прошлые версии',()=>[
  note('Сайт хранит последние 20 сохранений. Возвращённая версия сразу появится у покупателей.'),
  ...past.filter(h=>h.rev!==rev).map(h=>make('div',{class:'mLine'},make('span',{textContent:new Date(h.created*1000).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}),button('Вернуть',()=>ask('Вернуть эту версию?',dirty?'Она заменит сайт, несохранённые правки пропадут.':'Она заменит нынешний сайт. Его тоже можно будет вернуть из этого списка.',[['Вернуть',async()=>{
   try{const next=take(await api('restore',{rev:h.rev,base:rev}));change(()=>{site=next},true);undo.length=0;dirty=false;settle();state();draw();say2('Версия вернулась на сайт.')}
   catch(e){if(e.status===401)login();if(e.status===409)conflict();else say2(e.message)}
  }],['Отмена',()=>{}]])))),
  past.length<2&&note('Прошлые версии появятся после первого сохранения.'),
  button('Открыть исходный сайт',()=>{change(()=>{site=structuredClone(base)},true);say2('Открыт исходный вариант. На сайт он попадёт после кнопки «Сохранить».')},'mWide')]],
 password:['Пароль',()=>{
  const old=make('input',{type:'password',autocomplete:'current-password',maxLength:128}),next=make('input',{type:'password',autocomplete:'new-password',maxLength:128})
  return [make('label',{class:'mField'},make('span',{textContent:'Нынешний пароль'}),old),make('label',{class:'mField'},make('span',{textContent:'Новый пароль'}),next,make('small',{textContent:'Не короче 12 символов'})),
   button('Сменить пароль',async()=>{
    if(next.value.trim().length<12)return say2('Новый пароль короче 12 символов')
    try{await api('password',{current:old.value.trim(),next:next.value.trim()});go('home');say2('Пароль изменён. Войдите с новым.');login()}
    catch(e){if(e.status===401)login();else say2(e.status===400?'Новый пароль должен отличаться от нынешнего':e.message)}
   },'mMain mWide'),
   note('Если забудете пароль, напишите Леонтию, он выдаст новый.')]
 }]
}

/* Правка нажатием на страницу */
function closeBubble(){
 bubble?.remove();bubble=null
 $$('.mNow').forEach(n=>n.classList.remove('mNow'))
}
function editText(target,key){
 closeBubble()
 if(innerWidth<=740)openPanel(false)
 const area=make('textarea',{value:wording(key),maxLength:900,rows:Math.min(7,Math.ceil(wording(key).length/34)+wording(key).split('\n').length-1)||1,'aria-label':'Текст'})
 area.oninput=()=>{change(()=>setText(key,words[key])(area.value));reset.hidden=!(key in site.texts)}
 area.onkeydown=e=>{if(e.key==='Escape')closeBubble()}
 const reset=button('Исходный текст',()=>{change(()=>{delete site.texts[key]});area.value=words[key];reset.hidden=true})
 reset.hidden=!(key in site.texts)
 bubble=make('div',{id:'mBubble',role:'dialog','aria-label':'Правка текста'},area,make('div',{class:'mRow'},button('Готово',closeBubble,'mMain'),reset))
 document.body.append(bubble)
 target.classList.add('mNow')
 if(innerWidth>740){
  const r=target.getBoundingClientRect(),h=bubble.offsetHeight,w=bubble.offsetWidth
  const under=r.bottom+12+h<innerHeight
  bubble.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12-(panel.hidden?0:panel.offsetWidth)))+'px'
  bubble.style.top=Math.max(72,Math.min(under?r.bottom+12:r.top-h-12,innerHeight-h-12))+'px'
 }else target.scrollIntoView({block:'center'})
 area.focus({preventScroll:true})
}
addEventListener('scroll',()=>{if(bubble&&innerWidth>740&&!bubble.contains(document.activeElement))closeBubble()},{passive:true})
document.addEventListener('click',e=>{
 if(!open||!editing||e.target.closest('#mLogin,#mBar,#mPanel,#mBubble,#mPicker,#mToast'))return
 const hit=s=>e.target.closest(s)
 const stop=()=>{e.preventDefault();e.stopPropagation()}
 const text=hit('[data-t]'),card=hit('.card,[data-mix]'),image=hit('[data-img]'),own=hit('[data-section]'),area=hit('[data-panel]'),anchor=hit('a')
 if(text){stop();return editText(text,text.dataset.t)}
 if(hit('#modal,#zoom,.chips,.tools,.results,#more,.turn,#burger'))return
 if(hit('.basket,.like,.share')){stop();return say2('Это работает на обычной странице. Нажмите «Просмотр», чтобы попробовать.')}
 if(card){stop();return openItem(card.dataset.id||card.dataset.mix,false)}
 if(hit('#box')){stop();const p=hit('[data-point]');if(p)point=Number(p.dataset.point);go('map',null,false);return p&&body.querySelector('.mMap').scrollIntoView({block:'center'})}
 if(hit('.taste')){stop();return go('map',null,false)}
 if(hit('#heroPrice')){stop();return openItem(site.map.goods,false)}
 if(image){stop();return spot(image.dataset.img)}
 if(own){stop();return go('sections',null,false)}
 if(area){
  const name=area.dataset.panel
  stop()
  if(['awards','reviews','study','faq'].includes(name))return openRow(name,hit('[data-row]')?.dataset.row)
  return go(name,null,false)
 }
 if(anchor){
  if(anchor.getAttribute('href')==='#master'||!anchor.getAttribute('href')?.startsWith('#'))stop()
 }
},true)
function openRow(name,i,value=null){
 go(name,value,false)
 body.querySelector('[data-row="'+i+'"]')?.scrollIntoView({block:'start'})
}

async function enterStudio(){
 let data
 try{data=await api('editor')}catch(e){
  if(e.status===401)login()
  else ask('Редактор не открылся',e.message,[['Повторить',enterStudio],['Вернуться на сайт',leave]])
  return
 }
 site=take(data)
 let word=''
 try{
  await store.loadPhotos()
  const draft=await store.get('draft')
  if(draft?.site){
   const live=JSON.stringify(site)
   last=live
   site=complete(draft.site);dirty=true
   undo.push(live)
   word=draft.rev===rev?'Открыт черновик с прошлого раза. Стрелка отмены вернёт вариант с сайта.':'Открыт ваш черновик, но сайт с тех пор меняли. Стрелка отмены вернёт свежий вариант с сайта.'
  }
 }catch{word='В приватном окне черновик не сохранится. Откройте сайт в обычном.'}
 last=JSON.stringify(site)
 open=true
 bar.hidden=false
 document.body.classList.add('mReady')
 refresh();setEditing(true);state()
 if(innerWidth>740)go('home');else openPanel(false)
 if(word)say2(word)
}
bar.hidden=true;panel.hidden=true
enterStudio()

}

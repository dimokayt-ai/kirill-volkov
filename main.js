const $=s=>document.querySelector(s), featured=[2,31,7,32,17,0], deck=$('.deck')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const count=featured.length
const wrap=x=>((x%count)+count)%count
let target=0,pos=0,velocity=0,frame=0,last=0,drag=null,suppress=false
deck.replaceChildren()
const cards=featured.map((id,i)=>{
 const [name,,,url,file]=projects[id]
 const link=document.createElement('a'),img=new Image()
 link.href=url;link.target='_blank';link.rel='noopener'
 img.src=file;img.alt='Открыть сайт '+name;img.draggable=false;link.draggable=false
 link.append(img);deck.append(link)
 link.onclick=e=>{
  if(suppress){e.preventDefault();return}
  const offset=Math.round(wrap(i-pos+3)-3)
  if(offset){e.preventDefault();go(Math.round(pos)+offset)}
 }
 return link
})
function paint(){
 cards.forEach((card,i)=>{
  const x=wrap(i-pos+3)-3,a=Math.abs(x),t=Math.min(a,1)
  card.style.transform='translate3d('+x*88+'%,0,0) scale('+(1-.19*t)+')'
  card.style.opacity=Math.max(0,1-.28*t-Math.max(0,a-1)*.92)
  card.style.zIndex=Math.round(100-30*a)
  card.style.pointerEvents=a<1.55?'auto':'none'
  card.tabIndex=i===wrap(target)?0:-1
 })
 const label=$('.controls span'),name=projects[featured[wrap(Math.round(pos))]][0]
 if(label.textContent!==name){
 label.textContent=name
 if(!reduce.matches && (frame || drag))label.animate([{opacity:.25,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:180})
 }
}
function tick(now){
 const dt=Math.min(.05,(now-last)/1000);last=now
 const delta=pos-target,k=14,v=velocity+k*delta,decay=Math.exp(-k*dt)
 pos=target+(delta+v*dt)*decay;velocity=(velocity-k*v*dt)*decay
 if(Math.abs(pos-target)<.001&&Math.abs(velocity)<.02){pos=target;velocity=0;frame=0}
 else frame=requestAnimationFrame(tick)
 paint()
}
function go(next){
 target=next
 if(reduce.matches){cancelAnimationFrame(frame);frame=0;pos=target;velocity=0;paint()}
 else if(!frame){last=performance.now();frame=requestAnimationFrame(tick)}
}
function slide(step){go(target+step)}
paint()
$('.controls button').onclick=()=>slide(-1)
$('.controls button:last-child').onclick=()=>slide(1)
deck.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 suppress=false;drag={id:e.pointerId,x:e.clientX,origin:pos,w:deck.clientWidth*.88}
}
deck.onpointermove=e=>{
 if(!drag||e.pointerId!==drag.id)return
 const dx=drag.x-e.clientX
 if(!suppress&&Math.abs(dx)<7)return
 suppress=true;deck.setPointerCapture(e.pointerId);cancelAnimationFrame(frame);frame=0;velocity=0
 pos=drag.origin+dx/drag.w;paint()
}
deck.onpointerup=deck.onpointercancel=e=>{
 if(!drag||e.pointerId!==drag.id)return
 if(suppress){const d=pos-drag.origin;go(Math.round(pos+Math.sign(d)*.32));setTimeout(()=>suppress=false,0)}
 drag=null
}
window.addEventListener('pointerup',()=>drag=null)
const order=[31,2,7,35,15,32,...projects.map((_,i)=>i)]
let list,limit
function render(){
 if(limit===6)$('#grid').replaceChildren()
 for(const [name,desc,,url,file] of list.slice($('#grid').childElementCount,limit)){
 const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener'
 a.innerHTML='<img loading="lazy" alt=""><strong></strong><i></i><small></small>'
 a.firstChild.src=file;a.children[1].textContent=name;a.lastChild.textContent=desc;$('#grid').append(a)
 }
 $('#more').hidden=list.length<=limit
 $('sup').textContent=list.length
}
for(const [key,label] of Object.entries({all:'Все',beauty:'Красота и здоровье',kids:'Дети и сообщества',sport:'Спорт и отдых',food:'Еда и цветы',home:'Дом и услуги'})){
 const b=document.createElement('button');b.textContent=label;$('#filters').append(b)
 b.onclick=()=>{for(const x of $('#filters').children)x.setAttribute('aria-pressed',x===b)
 list=[...new Set(order)].map(i=>projects[i]).filter(p=>key==='all'||p[2]===key);limit=6;render()}
}
$('#filters button').click()
$('#more').onclick=()=>{limit+=6;render();$('#grid').children[limit-6]?.focus({preventScroll:true})}

$('.controls').onkeydown=e=>{if(e.key==='ArrowRight')slide(1);if(e.key==='ArrowLeft')slide(-1)}


;(()=>{
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d')
 if(!ctx)return
 canvas.id='mesh';canvas.setAttribute('aria-hidden','true')
 document.body.prepend(canvas)
 let w,h,g,id,last=0
 function size(){
  w=document.documentElement.clientWidth;h=innerHeight;g=innerWidth<=760?24:32
  const ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(3000000/(w*h)))
  canvas.width=(w+40)*ratio;canvas.height=(h+40)*ratio
  ctx.setTransform(ratio,0,0,ratio,20*ratio,20*ratio)
  wake()
 }
 function wake(){
  if(!id&&!document.hidden&&!reduce.matches)id=requestAnimationFrame(draw)
 }
 function draw(now){
  id=0
  if(now-last<30){wake();return}
  last=now
  const t=0,offset=0
  ctx.clearRect(-20,-20,w+40,h+40)
  ctx.lineWidth=1.15
  ctx.strokeStyle='rgba(24,32,46,.21)'
  ctx.beginPath()
  function point(a,b,first){
   const wave=Math.sin((a+b*.67)/(g*3.4)-t*.94)
   const cross=Math.sin((b-a*.36)/(g*2.9)+t*.72)
   const u=a+g*(wave*.13+cross*.055)
   const v=b+g*(cross*.15-wave*.06)
   if(first)ctx.moveTo(u,v);else ctx.lineTo(u,v)
  }
  for(let a=w/2-Math.ceil(w/2/g)*g-g;a<w+2*g;a+=g)
   for(let b=-g;b<h+2*g;b+=g/2)point(a,b,b===-g)
  for(let b=-g-offset;b<h+2*g;b+=g)
   for(let a=-g;a<w+2*g;a+=g/2)point(a,b,a===-g)
  ctx.stroke()
 }
 function sync(){
  cancelAnimationFrame(id);id=0
  const run=!reduce.matches&&!document.hidden
  document.body.classList.toggle('moving',run)
  if(run)size()
 }
 window.addEventListener('resize',size)
 reduce.addEventListener('change',sync)
 document.addEventListener('visibilitychange',sync)
 sync()
})()


;(()=>{
 const enabled=matchMedia('(hover:hover) and (pointer:fine) and (forced-colors:none)')
 const lens=document.createElement('span')
 lens.id='glass-pointer'
 lens.setAttribute('aria-hidden','true')
 document.body.append(lens)
 const root=document.documentElement
 function hide(){root.classList.remove('using-mouse');lens.className=''}
 function move(e){
  if(e.pointerType!=='mouse'||!enabled.matches||e.clientX>=root.clientWidth){hide();return}
  lens.style.transform='translate3d('+(e.clientX-11)+'px,'+(e.clientY-11)+'px,0)'
  lens.classList.toggle('pressed',!!e.buttons)
  if(!root.classList.contains('using-mouse'))root.classList.add('using-mouse')
 }
 for(const event of ['pointermove','pointerdown','pointerup'])window.addEventListener(event,move,{passive:true})
 root.addEventListener('pointerleave',hide)
 window.addEventListener('blur',hide)
 document.addEventListener('visibilitychange',hide)
 enabled.addEventListener('change',hide)
})()

;(()=>{
 const plane=document.querySelector('.plane')
 const flight=plane.parentElement
 const modal=$('#order'),draft=$('#draft'),status=$('#order [role=status]')
 const choices=$('.choices'),copy=$('.copy'),telegram=$('.telegram-draft')
 const contact=$('nav .tg').href
 const services=Array.from(document.querySelectorAll('.rates article'),a=>({
  name:a.firstChild.textContent.trim(),price:a.querySelector('b').textContent
 }))
 services.push({name:'Пока не знаю',price:''})
 const drafts=[
  `Здравствуйте, Кирилл! Хочу заказать сайт-визитку.

На сайте нужны услуги с ценами, фотографии работ, карта и кнопка для записи.

У вас указана цена ${services[0].price}. Что в неё входит и сколько займёт разработка? Для первого макета хватит ссылки на сообщество ВК?`,
  `Здравствуйте, Кирилл! Хочу обсудить лендинг.

Задача — рассказать об услуге, показать примеры работ и дать клиенту возможность сразу оставить заявку.

На сайте вижу цену ${services[1].price}. Форма заявки входит в эту сумму? Что прислать для первого макета и когда можно запустить сайт?`,
  `Здравствуйте, Кирилл! Мне нужен сайт с несколькими страницами.

Хочу сделать главную страницу, отдельные разделы для услуг и страницу с контактами. Поможете продумать меню?

У вас указана цена ${services[2].price}. На сколько страниц она рассчитана? Какие материалы подготовить и сколько времени займёт работа?`,
  `Здравствуйте, Кирилл! Хочу заказать сайт по индивидуальному проекту.

Интересует каталог с фильтрами и возможностью отправить заявку со страницы товара. Можно ли уложиться в сумму ${services[3].price}?

Что нужно для оценки проекта и когда получится посмотреть первый макет?`,
  `Здравствуйте, Кирилл! Хочу сделать сайт для своего бизнеса. Пока не знаю, какой формат выбрать.

Важно, чтобы с телефона было удобно посмотреть услуги, узнать цены и связаться со мной.

Какой вариант вы посоветуете? Подскажите примерную стоимость, сроки и что нужно прислать для начала работы.`
 ]
 let current=0,revision=0
 function resetFeedback(){
  revision++
  copy.classList.remove('done')
  if(draft.value.trim()){
   const url=new URL(contact)
   url.searchParams.set('text',draft.value)
   telegram.href=url.href
   telegram.removeAttribute('aria-disabled')
  }else{
   telegram.removeAttribute('href')
   telegram.setAttribute('aria-disabled','true')
  }
  copy.disabled=!draft.value.trim()
  status.textContent=''
 }
 services.forEach(({name,price},index)=>{
  const row=document.createElement('label')
  const radio=document.createElement('input')
  radio.type='radio'
  radio.name='service'
  radio.checked=index===0
  radio.value=name
  const cost=document.createElement('span')
  cost.textContent=price
  row.append(radio,document.createTextNode(name),cost)
  choices.append(row)
  radio.onchange=()=>{
   current=index
   draft.value=drafts[index]
   draft.scrollTop=0
   resetFeedback()
  }
 })
 draft.value=drafts[current]
 resetFeedback()
 draft.oninput=()=>{
  drafts[current]=draft.value
  resetFeedback()
 }
 copy.onclick=async()=>{
  const text=draft.value,version=revision
  if(!text.trim())return
  try{
   await navigator.clipboard.writeText(text)
   if(version!==revision)return
   copy.classList.add('done')

   status.textContent='Текст скопирован.'
  }catch{
   if(version!==revision)return
   draft.focus()
   draft.select()
   status.textContent='Текст выделен. Выберите «Копировать» на устройстве.'
  }
 }
 $('.dismiss').onclick=()=>modal.close()
 let outside=false
 function beyond(e){
  const r=modal.getBoundingClientRect()
  return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
 }
 modal.onpointerdown=e=>outside=beyond(e)
 modal.onclick=e=>{if(outside&&e.target===modal&&beyond(e))modal.close()}
 function openOrder(){
  resetFeedback()
  modal.showModal()
  modal.scrollTop=0
  choices.querySelector(':checked').focus({preventScroll:true})
 }
 plane.onclick=()=>{
  if(flight.classList.contains('launch')||modal.open)return
  flight.classList.add('launch')
  setTimeout(openOrder,reduce.matches?0:805)
 }
 for(const event of ['animationend','animationcancel']){
  plane.addEventListener(event,e=>{
   if(e.target===plane)flight.classList.remove('launch')
  })
 }
})()

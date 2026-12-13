const one = selector => document.querySelector(selector)
const many = selector => [...document.querySelectorAll(selector)]
for (const button of many('[data-open]')) {
  button.addEventListener('click', () => document.getElementById(button.dataset.open).showModal())
}
for (const dialog of many('dialog')) {
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclick=event=>{
    if(event.target!==dialog) return
    const rect=dialog.getBoundingClientRect()
    if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) dialog.close()
  }
}

if(one('.calculator')){
  const amount=one('#amount')
  const fee=one('#fee')
  const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
  function refresh(){
    one('#percent').textContent=fee.value+'%'
    one('#result').textContent=amount.value && amount.validity.valid?usd.format(amount.valueAsNumber*1.1*(1+fee.valueAsNumber/100)):'—'
  }
  amount.oninput=fee.oninput=refresh
  refresh()
}

const products=many('.product')
const frames=many('.film article')
const thumbnails=many('.reel button')
const cinema=one('#cinema')
const scenery=document.createElement('div')
scenery.className='scenery'
scenery.setAttribute('aria-hidden','true')
const layers=frames.map((frame,i)=>{
  const layer=document.createElement('div')
  layer.style.setProperty('--picture','var(--photo-'+i+')')
  scenery.append(layer)
  return layer
})
cinema.prepend(scenery)
let hoverId
const cancelPreview=()=>clearTimeout(hoverId)
one('.reel').addEventListener('pointerleave',cancelPreview)
thumbnails.forEach((button,i)=>{
  button.addEventListener('pointerenter',e=>{
    cancelPreview()
    if(innerWidth>760 && e.pointerType==='mouse')hoverId=setTimeout(()=>slide(i),100)
  })
  button.addEventListener('pointerleave',cancelPreview)
  button.addEventListener('focus',()=>{
    if(button.matches(':focus-visible'))slide(i)
  })
})


let active = frames.findIndex(frame => !frame.hidden)
const homeTitle = document.title || 'Needed It Myself'

// Keep a single primary heading as the visible page or slide changes.
function setHeading(container) {
  const next = container.querySelector('.page-title')
  if (next.tagName === 'H1') return
  const current = one('h1')
  for (const [heading, tag] of [[current, 'h2'], [next, 'h1']]) {
    const replacement = document.createElement(tag)
    replacement.className = heading.className
    replacement.append(...heading.childNodes)
    heading.replaceWith(replacement)
  }
}

function slide(index){
  cancelPreview()
  active=(index+frames.length)%frames.length
  frames.forEach((frame,i)=>{
    frame.hidden=i!==active
    layers[i].classList.toggle("current",i===active)
    thumbnails[i].setAttribute('aria-pressed',i===active)
  })
  if (!cinema.hidden) setHeading(frames[active])
}
thumbnails.forEach((control,i)=>control.onclick=()=>slide(i))
let touch
one('.film').addEventListener('touchstart',event=>{
  touch=event.touches[0]
},{passive:true})
one('.film').addEventListener('touchend',event=>{
  if(!touch) return
  const dx=event.changedTouches[0].clientX-touch.clientX
  const dy=event.changedTouches[0].clientY-touch.clientY
  if(Math.abs(dx)>Math.max(42,Math.abs(dy)))slide(active-Math.sign(dx))
  touch=null
},{passive:true})
document.addEventListener('keydown',event=>{
  if(one('#cinema').hidden||one('dialog[open]'))return
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
    event.preventDefault()
    const focused=thumbnails.includes(document.activeElement)
    slide(active+(event.key==='ArrowRight'?1:-1))
    if(focused)thumbnails[active].focus({preventScroll:true})
  }

})
function showPage(){
  const key=location.hash.slice(1)
  const product=products.find(element=>element.id===key)
  cancelPreview()

  cinema.hidden = Boolean(product)
  for (const element of products) element.hidden = element !== product
  if (product) setHeading(product)
  const index = product
    ? frames.findIndex(frame => frame.querySelector('a').hash === location.hash)
    : active
  slide(index)
  document.title = product
    ? product.querySelector('.identity').textContent + ' · Needed It Myself'
    : homeTitle
  window.scrollTo({top:0,behavior:'instant'})
}
addEventListener('hashchange',showPage)
window.addEventListener('click',event=>{
  if(event.target.closest('dialog a[href="#home"]'))event.target.closest('dialog').close()
})
for(const demo of many('.demo')){
  const choices=[...demo.querySelectorAll('.options button')]
  const panes=[...demo.querySelectorAll('.panel')]
  choices.forEach((choice,index)=>{
    choice.onclick=()=>choices.forEach((button,i)=>{
      button.setAttribute('aria-pressed',i===index)
      panes[i].hidden=i!==index
    })
  })
}
for(const button of many('.reverse')){
  button.onclick=()=>{
    const list=button.previousElementSibling
    list.replaceChildren(...Array.from(list.children).reverse())
  }
}
showPage()

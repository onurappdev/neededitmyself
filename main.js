(() => {
  const cinema = document.querySelector('#cinema')
  const film = cinema.querySelector('.film')
  const frames = [...film.querySelectorAll('article')]
  const thumbs = [...cinema.querySelectorAll('.reel button')]
  const controls = cinema.querySelector('.nim-motion')
  const toggle = controls.querySelector('button')
  const progress = controls.querySelector('progress')
  const count = controls.querySelector('.nim-position')
  const less = matchMedia('(prefers-reduced-motion: reduce)')
  const scenery = document.createElement('div')
  scenery.className='scenery'
  scenery.setAttribute('aria-hidden','true')
  const layers = frames.map((frame,i)=>{
    const layer=document.createElement('div')
    layer.style.setProperty('--picture','var(--photo-'+i+')')
    scenery.append(layer)
    return layer
  })
  cinema.prepend(scenery)
  // Apps without their own page yet keep a section on this page; the rest moved to their own address.
  const products=[...document.querySelectorAll('section.product')]
  const homeTitle=document.title
  const sectionFor=()=>products.find(product=>product.id===location.hash.slice(1))
  function legacyPath() {
    if (sectionFor()) return
    const destination=frames.find(frame=>frame.dataset.slug===location.hash.slice(1))
    const link=destination && destination.querySelector('a')
    if (link && link.pathname!==location.pathname) location.replace(link.href)
  }
  function promote(heading,on) {
    if((heading.tagName==='H1')===on) return
    const el=document.createElement(on?'h1':'h2')
    el.className=heading.className
    el.append(...heading.childNodes)
    heading.replaceWith(el)
  }
  function showPage() {
    legacyPath()
    if(!products.length) return
    const product=sectionFor()
    const changed=cinema.hidden!==Boolean(product) || products.some(item=>item.hidden===(item===product))
    cinema.hidden=Boolean(product)
    for(const item of products){
      item.hidden=item!==product
      promote(item.querySelector('.page-title'),item===product)
    }
    document.title=product?product.querySelector('.identity').textContent.trim()+' · Needed It Myself':homeTitle
    const index=product?frames.findIndex(frame=>frame.dataset.slug===product.id):active
    slide(index<0?active:index)
    if(changed) window.scrollTo({top:0,behavior:'instant'})
  }
  window.addEventListener('hashchange',showPage)
  legacyPath()
  const duration=7000
  let active=frames.findIndex(f=>!f.hidden), timer, hover, touch, start
  let paused=less.matches
  function schedule() {
    clearInterval(timer)
    progress.value=0
    if (paused || cinema.hidden || document.hidden || document.querySelector('dialog[open],.nim-pop[open]') ||
        film.contains(document.activeElement) || touch || cinema.matches('.pointer-hold')) return
    start=performance.now()
    timer=setInterval(()=>{
      progress.value=Math.min(1,(performance.now()-start)/duration)
      if(progress.value>=1) slide(active+1)
    },100)
  }
  function setPaused(next) {
    paused=next
    toggle.toggleAttribute('data-paused',paused)
    toggle.title=paused?'Start slideshow':'Pause slideshow'
    toggle.setAttribute('aria-label',toggle.title)
    film.setAttribute('aria-live',paused?'polite':'off')
    progress.hidden=paused
    schedule()
  }
  function slide(index) {
    clearTimeout(hover)
    active=(index+frames.length)%frames.length
    frames.forEach((frame,i)=>{
      const selected=i===active
      frame.hidden=!selected
      layers[i].classList.toggle('current',selected)
      thumbs[i].setAttribute('aria-pressed',String(selected))
      promote(frame.querySelector('.page-title'),selected && !cinema.hidden)
    })
    count.textContent=String(active+1).padStart(2,'0')+' / '+String(frames.length).padStart(2,'0')
    schedule()
  }
  controls.hidden=false
  toggle.onclick=()=>setPaused(!paused)
  thumbs.forEach((button,i)=>{
    button.onclick=()=>slide(i)
    button.addEventListener('focus',()=>{
      if(button.matches(':focus-visible')){setPaused(true);slide(i)}
    })
    button.addEventListener('pointerenter',event=>{
      clearTimeout(hover)
      if(!less.matches && innerWidth>760 && event.pointerType==='mouse' && !film.contains(document.activeElement))
        hover=setTimeout(()=>slide(i),120)
    })
    button.addEventListener('pointerleave',()=>clearTimeout(hover))
  })
  for(const el of cinema.querySelectorAll('.reel, .pitch a')){
    const hold=flag=>{cinema.classList.toggle('pointer-hold',flag);schedule()}
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hold(true)})
    el.addEventListener('pointerleave',()=>hold(false))
  }
  film.addEventListener('focusin',()=>setPaused(true))
  film.addEventListener('focusout',()=>requestAnimationFrame(schedule))
  film.addEventListener('touchstart',e=>{touch=e.touches[0];schedule()},{passive:true})
  film.addEventListener('touchcancel',()=>{touch=null;schedule()},{passive:true})
  film.addEventListener('touchend',e=>{
    if(!touch)return
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
    touch=null
    if(Math.abs(dx)>Math.max(42,Math.abs(dy)))slide(active-Math.sign(dx))
    else schedule()
  },{passive:true})
  document.addEventListener('keydown',e=>{
    if(cinema.hidden||e.metaKey||e.altKey||e.ctrlKey||document.querySelector('dialog[open],.nim-pop[open]'))return
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault()
      const focused=thumbs.includes(document.activeElement)||film.contains(document.activeElement)
      setPaused(true)
      slide(active+(e.key==='ArrowRight'?1:-1))
      if(focused)thumbs[active].focus({preventScroll:true})
    }
  })
  document.addEventListener('visibilitychange',schedule)
  const observer=new MutationObserver(schedule)
  for (const el of document.querySelectorAll('dialog,.nim-pop')) observer.observe(el,{attributes:true,attributeFilter:['open']})
  window.addEventListener('pageshow',schedule)
  window.addEventListener('pagehide',()=>clearInterval(timer))
  less.addEventListener('change',e=>{if(e.matches)setPaused(true)})
  slide(active)
  setPaused(paused)
  showPage()
})()

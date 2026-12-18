(() => {
  'use strict'
  const header = document.querySelector('.nim-header')
  const studio = header.querySelector('.studio-links')
  const product = header.querySelector('.product-links')
  const menus = [...header.querySelectorAll('details')]
  if (location.protocol === 'file:') {
    for (const link of document.links) {
      if (!link.getAttribute('href').startsWith('#') && link.protocol === 'file:' && link.pathname.endsWith('/')) link.pathname += 'index.html'
    }
  }
  const close = except => {
    for (const menu of menus) if (menu !== except && menu.open) menu.open = false
  }
  let refresh = () => {}
  let opener
  for (const menu of menus) menu.addEventListener('toggle', () => {
    if (menu.open) close(menu)
    else refresh()
  })
  // A window opened from a menu returns focus to that menu, not to a button the menu has hidden again.
  for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('close', () => {
    const focused = document.activeElement
    if (opener && opener.getClientRects().length && (!focused || focused === document.body || !focused.getClientRects().length)) opener.focus({preventScroll:true})
    opener = null
  })
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-open]')
    if (trigger) opener = trigger.closest('.nim-pop')?.querySelector('summary')
    if (!e.target.closest('.nim-pop summary')) close()
    // The letter can only be scrolled once showModal() has made it visible.
    if (e.target.closest('[data-open="about"]')) {
      document.querySelector('#about .about-letter').scrollTop = 0
    }
  })
  document.addEventListener('focusin', e => close(e.target.closest('.nim-pop')))
  document.addEventListener('keydown', e => {
    const current = menus.find(menu => menu.open)
    if (e.key === 'Escape' && current) {
      e.preventDefault()  // the page below must not act on the same key
      close()
      current.querySelector('summary').focus({preventScroll:true})
    }
  })
  window.addEventListener('pageshow', () => close())
  matchMedia('(max-width:840px)').addEventListener('change', () => close())

  const support = document.getElementById('support')
  if (support) {
    const copy = support.querySelector('.support-address button')
    const email = support.querySelector('#support-email')
    const status = support.querySelector('.support-status')
    copy.hidden = false
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(email.textContent)
        status.textContent = 'Email address copied.'
      } catch {
        const range = document.createRange()
        range.selectNodeContents(email)
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        status.textContent = 'Use Copy on the selected address.'
      }
    })
    support.addEventListener('close', () => { status.textContent = '' })
    support.querySelector('.support-faq')?.addEventListener('click', () => support.close())
  }

  const calc = document.querySelector('.fee-tool')
  if (calc) {
    const field = name => calc.querySelector('#'+name)
    const amount=field('amount'), rate=field('exchange'), fee=field('fee')
    const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
    function update(){
      field('percent').textContent=fee.value+'%'
      field('result').textContent=amount.value && rate.value && amount.validity.valid && rate.validity.valid ?
        usd.format(amount.valueAsNumber*rate.valueAsNumber*(1+fee.valueAsNumber/100)):'—'
    }
    calc.addEventListener('input',update)
    window.addEventListener('pageshow',update)
    update()
  }
  if (!product) return
  const root=document.documentElement
  const isOverview=product.dataset.section==='overview'
  const sections=[['features','packing'],['features','wardrobe'],['features','features'],['guides','travel-edit'],['tools','calculator'],['faq','faq']]
    .map(([key,id])=>[key,document.getElementById(id)]).filter(([,node])=>node)
  const tabs=[...product.querySelectorAll('[data-tab], .nim-features summary')]
  let threshold=0, scheduled=false, active=''
  function update() {
    scheduled=false
    const fixed=scrollY>=threshold
    if (fixed!==header.classList.contains('pinned')) {
      // Moving the bar closes the menus, so wait while somebody is tabbing through one.
      if (menus.some(menu=>menu.open && menu.contains(document.activeElement))) return
      header.classList.toggle('pinned',fixed)
      close()
    }
    if(!isOverview) return
    let next='overview'
    for (const [key,el] of sections) {
      const rect=el.getBoundingClientRect()
      if (rect.top<=innerHeight*.36 && (key==='features'||rect.bottom>innerHeight*.36)) next=key
    }
    if (next===active) return
    active=next
    for (const el of tabs) {
      if(el.tagName==='SUMMARY') el.classList.toggle('selected',next==='features')
      else if(el.dataset.tab===next) el.setAttribute('aria-current',next==='overview'?'page':'location')
      else el.removeAttribute('aria-current')
    }
  }
  function measure() {
    threshold=studio.getBoundingClientRect().height
    root.style.setProperty('--product-height',product.getBoundingClientRect().height+'px')
    update()
  }
  function request() {
    if(!scheduled){scheduled=true;requestAnimationFrame(update)}
  }
  refresh=request
  measure()
  if ('ResizeObserver' in window) {
    const size=new ResizeObserver(measure)
    size.observe(studio)
    size.observe(product)
  } else window.addEventListener('resize',measure)
  window.addEventListener('scroll',request,{passive:true})
  window.addEventListener('pageshow',measure)
  window.addEventListener('hashchange',request)
})()

(() => {
  'use strict'
  const one = query => document.querySelector(query)
  const all = query => Array.from(document.querySelectorAll(query))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  // Every group is usable with the keyboard and exposes its selected example.
  function choices(selector, choose) {
    const buttons = all(selector + ' button')
    const show = index => {
      buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(index === i)))
      choose(index, buttons[index])
    }
    buttons.forEach((button,i) => button.addEventListener('click', () => show(i)))
    return show
  }

  const phones = all('.rail .handset')
  const selectScreen = choices('.steps-look', index => {
    phones.forEach((phone,i) => {
      phone.dataset.place = ['center','right','left'][(i-index+3)%3]
    })
  })
  phones.forEach((phone,i) => phone.addEventListener('click', event => {
    if (phone.dataset.place === 'center' || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    selectScreen(i)
  }))

  choices('.sky', (index,button) => {
    one('.forecast').dataset.sky = button.dataset.sky
    for (const selector of ['.forecast-choice','.forecast h2 span','.extra-choice']) {
      all(selector).forEach((sample,i) => sample.hidden = i !== index)
    }
  })
  const share = one('.share-look')
  const layout = one('.rearrange')
  layout.addEventListener('click', () => {
    const alternate = share.classList.toggle('alternate')
    layout.setAttribute('aria-pressed', String(alternate))
  })
  choices('.format', index => {
    share.dataset.format = index ? 'poster' : 'card'
    one('.outfit-face').setAttribute('aria-hidden',String(Boolean(index)))
    one('.trip-face').setAttribute('aria-hidden',String(!index))
  })
  choices('.swatches', (_,button) => {
    share.dataset.fabric = button.dataset.fabric
    one('.swatches span').textContent = button.getAttribute('aria-label')
  })
  document.body.classList.add('interactive')

  // One entrance per composition, without pinning the scroll or continuous timers.
  if (!reduced.matches && 'IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for(const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.remove('waiting')
        reveal.unobserve(entry.target)
      }
    }, {threshold:.14})
    for (const panel of all('[data-reveal]')) {
      panel.classList.add('waiting')
      panel.addEventListener('focusin', () => panel.classList.remove('waiting'), {once:true})
      reveal.observe(panel)
    }
    reduced.addEventListener('change', () => {
      reveal.disconnect()
      all('.waiting').forEach(node => node.classList.remove('waiting'))
    },{once:true})
  }
})()

(() => {
  'use strict'
  const APP_ID = 'DA833C3F-C4DB-4B83-B97D-8A4424EB6557'
  const ENDPOINT = 'https://nom.telemetrydeck.com/v3/w/'
  const APPS = ["dogroutine", "catroutine", "packmylook", "routeshelf", "currency-only"]
  const OPEN = ["packmylook"]
  const GUIDES = ["travel-capsule-wardrobe", "how-to-plan-travel-outfits", "how-to-pack-for-7-days-in-a-carry-on", "what-to-pack-for-paris"]
  const TOOLS = ["builder", "worksheet", "case", "checklist", "calculator"]
  const PAGES = ["/", "/guides/", "/packmylook/", "/packmylook/guides/", "/packmylook/guides/how-to-pack-for-7-days-in-a-carry-on/", "/packmylook/guides/how-to-plan-travel-outfits/", "/packmylook/guides/travel-capsule-wardrobe/", "/packmylook/guides/what-to-pack-for-paris/", "/privacy/", "/tools/"]
  // The canonical address never contains a query, a hash or anything a visitor typed.
  const canonical = document.querySelector('link[rel="canonical"]')
  if (!canonical || location.protocol === 'file:') return

  // Nobody is counted in Europe or Türkiye, with Global Privacy Control, or after
  // pressing the button on /privacy/. The time zone is checked here and never sent.
  const CHOICE = 'nim-counting'
  const NOT_COUNTED = /^(Europe|Arctic)\/|^(Atlantic\/(Azores|Canary|Faeroe|Faroe|Jan_Mayen|Madeira|Reykjavik)|Africa\/Ceuta|Asia\/(Famagusta|Istanbul|Nicosia)|America\/(Cayenne|Guadeloupe|Marigot|Martinique|St_Barthelemy)|Indian\/(Mayotte|Reunion))$/
  let stopped = false
  const counting = () => {
    if (stopped) return 'unsaved'
    if (navigator.globalPrivacyControl) return 'signal'
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
      if (!/^(?!Etc\/)[^/]+\//.test(zone) || NOT_COUNTED.test(zone)) return 'region'
      if (localStorage.getItem(CHOICE) === 'off') return 'off'
      // Browsers without keepalive would lose clicks or send cookies, so they aren't counted.
      return 'keepalive' in Request.prototype ? 'on' : 'old'
    } catch { return 'blocked' }
  }
  const control = document.getElementById('counting')
  if (control) {
    const [text, button] = control.children
    const show = () => {
      const state = counting()
      text.textContent = {
        on: 'Counting is on in this browser.',
        off: 'Counting is off in this browser.',
        signal: 'Your browser sends a Global Privacy Control signal, so your visits aren’t counted.',
        region: 'Your visits aren’t counted in your time zone.',
        unsaved: 'Counting is off on this page. Your browser couldn’t save the choice for other pages.',
        blocked: 'Your browser blocks storage for this site, so your visits aren’t counted.',
        old: 'This browser is too old to be counted safely, so your visits aren’t counted.',
      }[state]
      button.textContent = state === 'off' ? 'Count my visits' : 'Don’t count my visits'
      button.hidden = state !== 'on' && state !== 'off'
    }
    button.addEventListener('click', () => {
      try {
        if (counting() === 'off') localStorage.removeItem(CHOICE)
        else localStorage.setItem(CHOICE, 'off')
      } catch { stopped = true }
      show()
    })
    window.addEventListener('storage', show)
    show()
    control.hidden = false
  }
  if (!APP_ID) return

  const read = path => {
    const [app, kind, guide] = path.split('/').filter(Boolean)
    if (!app) return { kind: 'home' }
    if (!APPS.includes(app)) return { kind: ['guides','tools','privacy'].includes(app) ? app : 'other' }
    if (!kind) return { kind: 'app', app }
    return GUIDES.includes(guide) ? { kind: 'guide', app, guide } : { kind: 'app-guides', app }
  }
  const here = new URL(canonical.href)
  const page = read(here.pathname)

  // Other sites are reduced to their domain. Pages on this site keep their path.
  const referrer = () => {
    try {
      const from = new URL(document.referrer)
      if (from.origin !== location.origin) return from.origin + '/'
      return PAGES.includes(from.pathname) ? here.origin + from.pathname : ''
    } catch { return '' }
  }
  const source = referrer()
  function send(type, details = {}) {
    if (counting() !== 'on') return
    const fields = { page: here.pathname, kind: page.kind, app: page.app, article: page.guide, ...details }
    // Without the namespace the server answers OK but the event never reaches the account.
    const event = { appID: APP_ID, namespace: 'com.portfolio', type, url: here.href, isTestMode: String(location.hostname !== here.hostname) }
    if (source) event.referrer = source
    for (const key in fields) if (fields[key]) event['Site.' + key] = fields[key]
    const body = JSON.stringify(event)
    fetch(ENDPOINT, { method: 'POST', body, mode: 'no-cors', credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer' }).catch(() => {})
  }

  // Prerendered and background tabs count once somebody sees them. Old home page
  // hashes of apps that have their own page are redirected, so only the destination is counted.
  const redirected = page.kind === 'home' && OPEN.includes(location.hash.slice(1))
  function view() {
    if (document.hidden) return
    document.removeEventListener('visibilitychange', view)
    send('pageview')
  }
  if (!redirected) {
    document.addEventListener('visibilitychange', view)
    view()
  }

  const PLACES = [
    ['.nim-apps,.nim-mobile', 'menu'], ['.nim-sidebar,.nim-guide-pop', 'guide-list'], ['.product-links', 'header'],
    ['.trail', 'breadcrumb'], ['.nim-adjacent', 'next-guide'], ['.reader-cta', 'guide-end'], ['.nim-direct,.nim-shortcut,.nim-tool-row', 'tool-link'],
    ['.edit-grid', 'cards'], ['.nim-group', 'directory'], ['#cinema', 'showcase'], ['footer', 'footer'],
  ]
  const placeOf = link => link.dataset.place || PLACES.find(([where]) => link.closest(where))?.[1] || 'text'

  const started = new Set()
  const completed = new Set()
  function toolOf(node) {
    const id = TOOLS.find(tool => node.closest('#' + tool))
    if (id) return id
    return node.matches('[data-switch],[data-walk]') ? TOOLS.find(tool => document.getElementById(tool)) : undefined
  }
  function start(tool) {
    if (started.has(tool)) return
    started.add(tool)
    send('toolStarted', { tool })
  }
  function complete(tool, result) {
    if (completed.has(tool)) return
    start(tool)
    completed.add(tool)
    send('toolCompleted', { tool, result })
  }

  let picked
  function click(event) {
    if (event.type === 'auxclick' && event.button !== 1) return
    const target = event.target.closest('a,button')
    if (!target) return
    if (target.matches('button')) {
      // Only a press on the list counts. Autoplay, hover and swipes never click it.
      const reel = target.closest('#cinema .reel')
      if (reel) {
        const index = [...reel.querySelectorAll('button')].indexOf(target)
        const app = document.querySelectorAll('#cinema [data-slug]')[index]?.dataset.slug
        if (app && app !== picked) send('appSelected', { app: picked = app, place: 'showcase-list' })
        return
      }
      const tool = toolOf(target)
      if (!tool || target.disabled) return
      if (target.matches('[data-print]')) complete(tool, 'printed')
      else if (target.matches('.example,[data-add]')) start(tool)
      return
    }
    if (target.dataset.store) return send('storeClick', { app: target.dataset.store, place: placeOf(target) })
    if (target.closest('.about-invite')) return send('storyClick', { place: 'about' })
    if (target.origin !== location.origin) return
    const next = read(target.pathname)
    // An app without its own page yet opens as a section of the home page.
    const section = target.hash.slice(1)
    if (next.kind === 'home' && APPS.includes(section) && !OPEN.includes(section)) return send('appSelected', { app: section, place: placeOf(target) })
    if (target.pathname === location.pathname) return
    if (next.kind === 'app') send('appSelected', { app: next.app, place: placeOf(target) })
    if (next.kind === 'guide') send('guideOpened', { app: next.app, guide: next.guide, place: placeOf(target) })
  }
  document.addEventListener('click', click, true)
  document.addEventListener('auxclick', click, true)

  // What people type or tick is never read into an event, only the fact that they did.
  document.addEventListener('input', event => {
    const tool = toolOf(event.target)
    if (tool) start(tool)
  })
  document.addEventListener('change', event => {
    const tool = toolOf(event.target)
    if (!tool) return
    start(tool)
    setTimeout(() => {
      const area = document.getElementById(tool)
      if (tool === 'calculator') {
        if (area.querySelector('#result').textContent !== '—') complete(tool, 'calculated')
      } else if (tool === 'worksheet') {
        if (event.target.matches('textarea') && [...area.querySelectorAll('textarea')].filter(day => day.value.trim()).length > 1) complete(tool, 'list-built')
      } else {
        const boxes = [...area.querySelectorAll('.ticks input,.pieces input')].filter(box => !box.closest('[hidden]'))
        if (boxes.length && boxes.every(box => box.checked)) complete(tool, 'all-packed')
      }
    })
  })
  window.addEventListener('beforeprint', () => { for (const tool of started) complete(tool, 'printed') })
})()

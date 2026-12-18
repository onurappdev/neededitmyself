(() => {
  'use strict'
  const tool = document.querySelector('.capsule')
  const fields = [...tool.querySelectorAll('input[type=text]')]
  const pairings = tool.querySelector('.pairings')
  const pieces = tool.querySelector('.pieces')
  const summary = tool.querySelector('h3')

  // Keep the controls in place while the visitor types or tabs through pairs.
  function choice(parent) {
    const label = document.createElement('label')
    const tick = document.createElement('input')
    tick.type = 'checkbox'
    const text = document.createElement('span')
    label.append(tick, text)
    parent.append(label)
    return { label, tick, text }
  }
  const pairs = []
  for (let top = 0; top < 3; top++) {
    for (const bottom of [3,4]) {
      const pair = choice(pairings)
      pair.tick.checked = true
      pairs.push({ ...pair, top, bottom })
    }
  }
  const items = fields.map(() => {
    const row = choice(pieces)
    const count = document.createElement('small')
    row.label.append(count)
    return { ...row, count }
  })
  function render() {
    const seen = new Set()
    let duplicate = false
    const names = fields.map(field => {
      const name = field.value.trim().replace(/\s+/g, ' ')
      if (!name) return ''
      const key = name.toLowerCase()
      if (seen.has(key)) { duplicate = true; return '' }
      seen.add(key)
      return name
    })
    tool.querySelector('.duplicate').textContent = duplicate ?
      'Matching names count once. Give different pieces different names.' : ''
    const times = names.map(() => 0)
    let looks = 0
    for (const { label, tick, text, top, bottom } of pairs) {
      label.hidden = !names[top] || !names[bottom]
      label.classList.toggle('skipped', !tick.checked)
      if (label.hidden) continue
      text.textContent = names[top] + ' + ' + names[bottom]
      if (tick.checked) {
        looks++
        times[top]++
        times[bottom]++
      }
    }
    const unused = []
    items.forEach(({ label, tick, text, count }, i) => {
      label.hidden = !times[i]
      if (label.hidden) {
        tick.checked = false
        if (names[i]) unused.push(names[i])
        return
      }
      text.textContent = names[i]
      count.textContent = times[i] + (times[i] === 1 ? ' look' : ' looks')
    })
    const total = times.filter(Boolean).length
    const hasPair = pairs.some(pair => !pair.label.hidden)
    summary.textContent = looks ? looks + (looks === 1 ? ' outfit' : ' outfits') + ' · ' + total + ' pieces' :
      hasPair ?
      'Choose an outfit to start your list.' : 'Add a top and a bottom to see your outfits.'
    tool.querySelector('.unused').textContent = looks && unused.length ? 'Leave at home — ' + unused.join(', ') + '.' : ''
    tool.querySelector('[data-print]').disabled = !looks
  }
  fields.forEach((field, i) => field.addEventListener('input', () => {
    items[i].tick.checked = false
    for (const pair of pairs) if (pair.top === i || pair.bottom === i) pair.tick.checked = true
    render()
  }))
  pairings.addEventListener('change', render)
  window.addEventListener('pageshow', render)
  render()
  tool.hidden = false
  document.querySelector('.capsule-paper').hidden = true
  document.body.classList.add('capsule-ready')
  // Only the tool's own button prints the tool alone. The browser's Print keeps the whole guide.
  tool.addEventListener('click', event => {
    if (event.target.closest('[data-print]')) document.body.classList.add('printing-capsule')
  }, true)
  window.addEventListener('afterprint', () => document.body.classList.remove('printing-capsule'))
})()

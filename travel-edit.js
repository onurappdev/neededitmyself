(() => {
  'use strict'
  const all = query => Array.from(document.querySelectorAll(query))
  if (!document.body.classList.contains('reader')) return
  const choice = document.querySelector('[data-switch]')
  const walk = document.querySelector('[data-walk]')
  const checklist = document.querySelector('[data-list]')
  const laundry = checklist?.querySelector('[data-laundry]')
  const extras = checklist?.querySelector('#extras')
  const personal = checklist?.querySelector('[data-personal]')
  const keyFor = name => name.trim().replace(/\s+/g, ' ').toLowerCase()
  function personalize() {
    // Keep a checkmark when an item moves or its capitalization changes.
    const previous = new Map([...personal.children].map(label => [keyFor(label.textContent), label]))
    const base = checklist.querySelector('.ticks:not([data-personal])')
    const used = new Set([...base.children].filter(label => !label.hidden).map(label => keyFor(label.textContent)))
    const items = document.createDocumentFragment()
    for (const token of extras.value.split(/[,\n]+/)) {
      const name = token.trim().replace(/\s+/g, ' ')
      const key = keyFor(name)
      if (!key || used.has(key)) continue
      used.add(key)
      const label = previous.get(key) || document.createElement('label')
      const box = label.querySelector('input') || document.createElement('input')
      box.type = 'checkbox'
      label.replaceChildren(box, document.createTextNode(name))
      items.append(label)
    }
    personal.replaceChildren(items)
  }
  function refresh() {
    if (choice) {
      for (const node of all('[data-wet]')) node.hidden = !choice.checked
      for (const node of all('[data-dry]')) node.hidden = choice.checked
    }
    if (laundry) {
      laundry.checked = choice.checked
      personalize()
    }
    if (walk) {
      for (const item of all('[data-evening]')) item.hidden = walk.checked
      for (const day of all('[data-sunday]')) day.hidden = !walk.checked
    }
    if (checklist) countItems()
  }
  function countItems() {
    const active = checklist.querySelectorAll('.ticks label:not([hidden]) input')
    const count = [...active].filter(el => el.checked).length
    const out = checklist.querySelector('output')
    out.value = count === active.length ? 'All packed!' : count + ' of ' + active.length + ' packed'
    checklist.querySelector('[data-reset]').disabled = count === 0
  }
  if (checklist) {
    checklist.addEventListener('change', event => {
      if (event.target === laundry) choice.checked = laundry.checked
      if (event.target.matches('.ticks input')) countItems()
      else refresh()
    })
    extras?.addEventListener('input', refresh)
    checklist.querySelector('[data-reset]').onclick = () => {
      for (const el of all('.ticks input')) el.checked = false
      refresh()
    }
  }
  choice?.addEventListener('change',refresh)
  walk?.addEventListener('change',refresh)
  refresh()
  window.addEventListener('pageshow',refresh)

  const plan = document.querySelector('.planner')
  if (plan) {
    const fields = all('.planner textarea')
    const example = plan.querySelector('.example')
    const clear = plan.querySelector('[data-reset]')
    const list = plan.querySelector('ul')
    const add = plan.querySelector('[data-add]')
    const fieldsInExample = fields.length
    function mirrorField(field) {
      const mirror = document.createElement('span')
      mirror.className = 'print-field'
      field.after(mirror)
      return mirror
    }
    const mirrors = fields.map(mirrorField)
    add.onclick = () => {
      if (fields.length >= 7) return
      const label = document.createElement('label')
      const field = document.createElement('textarea')
      field.rows = 2
      field.maxLength = fields[0].maxLength
      label.append('Day ' + (fields.length + 1),field)
      add.before(label)
      fields.push(field)
      mirrors.push(mirrorField(field))
      add.hidden = fields.length === 7
      field.focus()
      render()
    }
    const render = () => {
      const pieces = new Map()
      fields.forEach((field,i) => {
        mirrors[i].textContent = field.value || '____________________________'
        for (const piece of field.value.split(/[,\n]+/)) {
          const name = piece.trim().replace(/\s+/g,' ')
          if (!name) continue
          const key = name.toLocaleLowerCase('en')
          if (!pieces.has(key)) pieces.set(key,{name,days:new Set()})
          pieces.get(key).days.add(i+1)
        }
      })
      list.replaceChildren()
      for (const piece of pieces.values()) {
        const row = document.createElement('li')
        const day = document.createElement('small')
        row.textContent = piece.name
        day.textContent = (piece.days.size === 1 ? 'Day ' : 'Days ') + [...piece.days].join(', ')
        row.append(day)
        list.append(row)
      }
      example.disabled = fields.some(field => field.value.length > 0)
      clear.disabled = !example.disabled && fields.length === fieldsInExample
      plan.querySelector('.result h3').textContent = pieces.size ?
        pieces.size + (pieces.size === 1 ? ' piece' : ' pieces') + ' to pack' : 'Your packing list'
    }
    plan.addEventListener('input',render)
    example.onclick = () => {
      fields.forEach(field => field.value = field.placeholder)
      render()
      fields[0].focus({preventScroll:true})
    }
    clear.onclick = () => {
      if (example.disabled && !window.confirm('Clear all outfits from your planner?')) return
      for (const field of fields.splice(fieldsInExample)) field.closest('label').remove()
      mirrors.length = fieldsInExample
      add.hidden = false
      fields.forEach(field => field.value = '')
      render()
      fields[0].focus()
    }
    render()
    window.addEventListener('pageshow',render)
  }
  for (const button of all('[data-print]')) button.onclick = () => {
    if (extras) document.body.classList.add('printing-list')
    window.print()
  }
  window.addEventListener('afterprint', () => document.body.classList.remove('printing-list'))
  document.body.classList.add('tools-ready')
})()

// Home page sections of the apps that don't have their own page yet.
// Remove this file once every app page is published.
(() => {
  const many = selector => [...document.querySelectorAll(selector)]
  const calculator = document.querySelector('.product .calculator')
  if (calculator) {
    const amount = calculator.querySelector('#amount')
    const fee = calculator.querySelector('#fee')
    const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
    const refresh = () => {
      calculator.querySelector('#percent').textContent = fee.value + '%'
      calculator.querySelector('#result').textContent = amount.value && amount.validity.valid
        ? usd.format(amount.valueAsNumber * 1.1 * (1 + fee.valueAsNumber / 100)) : '—'
    }
    amount.oninput = fee.oninput = refresh
    refresh()
  }
  for (const demo of many('.product .demo')) {
    const choices = [...demo.querySelectorAll('.options button')]
    const panes = [...demo.querySelectorAll('.panel')]
    choices.forEach((choice, index) => {
      choice.onclick = () => choices.forEach((button, i) => {
        button.setAttribute('aria-pressed', i === index)
        panes[i].hidden = i !== index
      })
    })
  }
  for (const button of many('.product .reverse')) {
    button.onclick = () => {
      const list = button.previousElementSibling
      list.replaceChildren(...Array.from(list.children).reverse())
    }
  }
})()

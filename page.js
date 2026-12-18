if (location.protocol === 'file:') {
  for (const a of document.querySelectorAll('a[href="../packmylook/"]')) a.href += 'index.html'
}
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

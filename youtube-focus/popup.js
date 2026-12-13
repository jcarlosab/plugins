document.querySelector('#version').textContent='v'+chrome.runtime.getManifest().version
const inputs=[...document.querySelectorAll('input')]
const statusEl=document.querySelector('#status')
function show(settings){
  for(const input of inputs) input.checked=settings[input.id]!==false
  const n=inputs.filter(i=>i.checked).length
  statusEl.textContent=n+' de 3 filtros activos · Guardado automático'
  document.querySelector('#reset').disabled=!n
}
async function load(){show(await chrome.storage.local.get(inputs.map(i=>i.id)))}
async function save(){
  const settings=Object.fromEntries(inputs.map(i=>[i.id,i.checked]))
  try {await chrome.storage.local.set(settings);show(settings)}
  catch {await load();statusEl.textContent='No se pudieron guardar los filtros.'}
}
document.querySelector('#reset').onclick=()=>{inputs.forEach(i=>i.checked=false);save()}
inputs.forEach(i=>i.onchange=save)
load()

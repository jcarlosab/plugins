document.querySelector('#version').textContent='v'+chrome.runtime.getManifest().version
const toggle=document.querySelector('#protectionToggle')
const statusEl=document.querySelector('#status')
chrome.storage.local.get({protectionEnabled:true}).then(data=>toggle.checked=data.protectionEnabled)
toggle.onchange=async()=>{
  await chrome.storage.local.set({protectionEnabled:toggle.checked})
  statusEl.textContent='Preferencia guardada'
}
async function display(action){
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    await chrome.scripting.executeScript({target:{tabId:tab.id},files:['src/content.js']})
    const css=await fetch(chrome.runtime.getURL('styles/styles.css')).then(r=>r.text())
    const result=await chrome.tabs.sendMessage(tab.id,{action,enabled:toggle.checked,css})
    if(result.empty) statusEl.textContent='No hay enlaces en esta página.'
    else window.close()
  }catch{statusEl.textContent='Abre una página web normal y vuelve a intentarlo.'}
}
for(const btn of document.querySelectorAll('button')) btn.onclick=()=>display(btn.id)

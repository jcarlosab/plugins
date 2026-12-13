const $=s=>document.querySelector(s)
$('#version').textContent='v'+chrome.runtime.getManifest().version
const colors={Océano:'#2366cc',Iris:'#7542c6',Bosque:'#087b65',Cereza:'#b82958',Ámbar:'#bf590a',Pizarra:'#465972'}
function preview(hex){
  $('#color').value=hex
  $('output').value=hex.toUpperCase()
  const p=makePalette({color:hex,dark:$('#dark').checked})
  for(const [role,value] of Object.entries(p)) $('#preview').style.setProperty('--'+role,value)
  for(const b of $('#palette').children) b.setAttribute('aria-pressed',b.value===hex.toLowerCase())
}
for(const [name,hex] of Object.entries(colors)){
  const b=document.createElement('button'), dot=document.createElement('i')
  dot.style.background=b.value=hex
  b.append(dot,name)
  b.onclick=()=>preview(hex)
  $('#palette').append(b)
}
$('#color').oninput=e=>preview(e.target.value)
$('#dark').onchange=()=>preview($('#color').value)
preview(colors.Océano)
const say=msg=>$('#status').textContent=msg
async function init(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  const url=new URL(tab.url)
  if(!/^https?:$/.test(url.protocol)) return say('Abre AdminCentral en una pestaña web.')
  const key=url.origin+url.pathname.replace(/\/$/,'')
  const host=url.protocol+'//'+url.hostname+'/*'
  const id='mc-'+Array.from(host,c=>c.charCodeAt(0).toString(16)).join('')
  const target={tabId:tab.id}
  $('#url').title=$('#url').textContent=url.host+url.pathname.split('/.magnolia')[0]
  const saved=(await chrome.storage.local.get(key))[key]
  $('#dark').checked=!!saved?.dark
  preview(saved?.color||colors.Océano)
  const valid=await chrome.scripting.executeScript({target,func:()=>/\/\.magnolia\/admincentral(?:\/|$)/i.test(location.pathname)||Array.from(document.styleSheets).some(s=>/\/VAADIN\/themes\/(duckteal|resurface-admincentral|admincentral|resurface)\//i.test(s.href||''))})
  if(!valid[0].result) return say('Abre AdminCentral después de iniciar sesión en Magnolia.')
  $('fieldset').disabled=false
  $('#reset').disabled=!saved
  say('Se aplica automáticamente en este entorno.')
  async function act(reset){
    $('fieldset').disabled=true
    try{
      if(reset){
        await chrome.storage.local.remove(key)
        $('#reset').disabled=true
        const keys=Object.keys(await chrome.storage.local.get(null))
        if(!keys.some(k=>{const u=new URL(k);return u.hostname===url.hostname && u.protocol===url.protocol})){
          const regs=await chrome.scripting.getRegisteredContentScripts({ids:[id]})
          if(regs.length) await chrome.scripting.unregisterContentScripts({ids:[id]})
          if(!chrome.runtime.getManifest().host_permissions?.includes(host)) await chrome.permissions.remove({origins:[host]})
        }
        return say('Colores originales restaurados.')
      }
      const theme={color:$('#color').value,dark:$('#dark').checked}
      if(!await chrome.permissions.request({origins:[host]})) return say('Permite el acceso a este sitio para guardar el tema.')
      const regs=await chrome.scripting.getRegisteredContentScripts({ids:[id]})
      if(!regs.length) await chrome.scripting.registerContentScripts([{id,matches:[host],js:['content.js']}])
      await chrome.scripting.executeScript({target,files:['content.js']})
      const result=await chrome.tabs.sendMessage(tab.id,{mode:'theme',key,theme})
      if(result.failed) return say('No se pudo guardar el tema en Chrome.')
      if(result.invalid) return say('Abre AdminCentral y prueba de nuevo.')
      $('#reset').disabled=false
      say(result.found?'Tema aplicado y guardado.':'Tema guardado. Entra en AdminCentral para verlo.')
    }catch(e){
      say('Recarga AdminCentral y comprueba los permisos de la extensión.')
      console.error(e)
    }finally{$('fieldset').disabled=false}
  }
  $('#apply').onclick=()=>act(false)
  $('#reset').onclick=()=>act(true)
}
init().catch(()=>say('Abre Magnolia AdminCentral y vuelve a intentarlo.'))

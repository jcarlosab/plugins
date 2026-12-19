document.querySelector('#version').textContent='v'+chrome.runtime.getManifest().version
const $=id=>document.getElementById(id)
const say=text=>$('status').textContent=text
let urls=[],tabId,busy=false
const selected=new Set(),pending=new Map(),cache=new Map()
function requestError(status){
  const messages={
    401:'El servidor requiere iniciar sesión (401)',
    403:'El servidor no permite cargar esta imagen (403)',
    429:'El servidor ha limitado las solicitudes (429)'
  }
  return Object.assign(new Error(messages[status]||'El servidor respondió con HTTP '+status),{status})
}
async function getBlob(url){
  if(cache.has(url)) return cache.get(url)
  if(pending.has(url)) return pending.get(url)
  const task=(async()=>{
    try{
      const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000)})
      if(!res.ok) throw requestError(res.status)
      const blob=await res.blob()
      if(!blob.type.startsWith('image/')) throw Error('El servidor no devolvió una imagen')
      return blob
    }catch(error){
      if([401,403,429].includes(error.status)) throw error
      const [result]=await chrome.scripting.executeScript({target:{tabId},args:[url],func:async src=>{
        const res=await fetch(src,{signal:AbortSignal.timeout(15000)})
        if(!res.ok) return {status:res.status}
        const blob=await res.blob()
        if(!blob.type.startsWith('image/')) return {notImage:true}
        const data=await new Promise((resolve,reject)=>{
          const reader=new FileReader()
          reader.onerror=reject
          reader.onload=()=>resolve(reader.result)
          reader.readAsDataURL(blob)
        })
        return {data}
      }})
      if(result?.result?.status) throw requestError(result.result.status)
      if(result?.result?.notImage) throw Error('El servidor no devolvió una imagen')
      if(typeof result?.result?.data!=='string') throw Error('No se pudo acceder a la imagen')
      return (await fetch(result.result.data)).blob()
    }
  })()
  pending.set(url,task)
  try{
    const blob=await task
    if(blob.size<4000000){
      if(cache.size>=20) cache.delete(cache.keys().next().value)
      cache.set(url,blob)
    }
    return blob
  }finally{pending.delete(url)}
}
const queue=[]
let running=0
async function drain(){
  while(running<4 && queue.length){
    const img=queue.shift()
    running++
    try{
      const blob=await getBlob(urls[img.dataset.page])
      const object=URL.createObjectURL(blob)
      try{img.src=object;await img.decode()}
      catch{throw Error('El navegador no pudo leer el formato de imagen')}
      finally{URL.revokeObjectURL(object)}
    }catch(error){
      const reason=error?.name==='TimeoutError'?'La imagen tardó demasiado en responder':
        error?.message||'No se pudo cargar la imagen'
      img.removeAttribute('src')
      img.alt='Sin vista previa'
      img.parentElement.title=reason
      img.parentElement.setAttribute('aria-label','Página '+(Number(img.dataset.page)+1)+': '+reason)
    }
    finally{running--}
  }
}
const previews=new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting){
    previews.unobserve(entry.target)
    queue.push(entry.target)
  }
  drain()
},{root:$('image-grid'),rootMargin:'100px'})
function update(){
  $('countSpan').textContent=selected.size
  $('generateBtn').disabled=busy||!selected.size
  $('toggleAllBtn').textContent=selected.size===urls.length?'Desmarcar todo':'Seleccionar todo'
}
$('extractBtn').onclick=async()=>{
  $('extractBtn').disabled=true
  say('Buscando imágenes…')
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    tabId=tab.id
    const [result]=await chrome.scripting.executeScript({target:{tabId},files:['content.js']})
    urls=result.result||[]
    if(!urls.length) return say('No se encontraron imágenes. Desplázate por la página y vuelve a probar.')
    const list=new DocumentFragment()
    urls.forEach((url,i)=>{
      selected.add(i)
      const tile=document.createElement('button')
      tile.className='tile'
      tile.setAttribute('aria-pressed','true')
      tile.setAttribute('aria-label','Página '+(i+1))
      const img=new Image()
      img.dataset.page=i
      img.alt=''
      const number=document.createElement('span')
      number.textContent=i+1
      tile.append(img,number)
      list.append(tile)
      previews.observe(img)
    })
    $('image-grid').append(list)
    $('total').textContent=urls.length+(urls.length===1?' imagen':' imágenes')
    $('initial-view').hidden=true
    $('gallery-view').hidden=false
    update()
    say('Marca las páginas que quieras guardar.')
  }catch{say('Abre una página web con imágenes y vuelve a intentarlo.')}
  finally{$('extractBtn').disabled=false}
}
$('image-grid').onclick=e=>{
  const tile=e.target.closest('.tile')
  if(!tile||busy) return
  const i=Number(tile.firstChild.dataset.page)
  if(!selected.delete(i)) selected.add(i)
  tile.setAttribute('aria-pressed',selected.has(i))
  update()
}
$('toggleAllBtn').onclick=()=>{
  const all=selected.size!==urls.length
  selected.clear()
  document.querySelectorAll('.tile').forEach((el,i)=>{
    if(all) selected.add(i)
    el.setAttribute('aria-pressed',all)
  })
  update()
}
$('generateBtn').onclick=async()=>{
  if(!selected.size||busy) return
  const format=document.querySelector('input:checked').value
  const archive=format==='pdf'?pdfArchive():comicArchive()
  const items=urls.filter((_,i)=>selected.has(i))
  busy=true
  update()
  const progress=$('progress')
  progress.hidden=false
  progress.max=items.length
  progress.value=0
  $('gallery-view').inert=true
  let success=0
  try{
    for(const [i,url] of items.entries()){
      say('Procesando '+(i+1)+' de '+items.length+' · Mantén abierto el panel')
      try{await archive.add(await getBlob(url));success++}
      catch(e){if(e instanceof RangeError) throw e}
      progress.value=i+1
    }
    if(!success) return say('No se pudieron leer las imágenes seleccionadas.')
    const a=document.createElement('a')
    const object=URL.createObjectURL(archive.finish())
    a.href=object
    a.download='imagenes_web.'+format
    a.click()
    setTimeout(()=>URL.revokeObjectURL(object),30000)
    say('Descarga iniciada · '+success+' de '+items.length+' imágenes incluidas')
  }catch(e){say('No se pudo crear el archivo. '+e.message)}
  finally{
    progress.hidden=true
    $('gallery-view').inert=false
    busy=false
    update()
  }
}

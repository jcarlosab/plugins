(() => {
  if(globalThis.linkViewerReady) return
  globalThis.linkViewerReady=true
  let close=()=>{}, protect=true
  const element=(tag,cls,text)=>{
    const el=document.createElement(tag)
    el.className=cls
    if(text!=null) el.textContent=text
    return el
  }
  chrome.storage.local.onChanged.addListener(data=>{
    if(data.protectionEnabled) protect=data.protectionEnabled.newValue!==false
  })
  chrome.runtime.onMessage.addListener(({action,enabled,css},sender,reply)=>{
    close()
    if(action==='hideAll'){reply({});return}
    const links=Array.from(document.links).filter(a=>a.localName==='a')
    if(!links.length){reply({empty:true});return}
    protect=enabled
    const host=element('div','')
    const root=host.attachShadow({mode:'closed'})
    const controller=new AbortController()
    const signal=controller.signal
    const sheet=new CSSStyleSheet()
    sheet.replaceSync(css)
    root.adoptedStyleSheets=[sheet]
    document.documentElement.append(host)
    let observer,frame,timer
    const notice=element('div','notice')
    notice.role='status'
    root.append(notice)
    function alertUser(text){
      notice.textContent=text
      clearTimeout(timer)
      timer=setTimeout(()=>notice.textContent='',2100)
    }
    async function copy(value){
      try{await navigator.clipboard.writeText(value);alertUser('Copiado al portapapeles')}
      catch{alertUser('No se pudo copiar. Selecciona la URL manualmente.')}
    }
    const previous=document.activeElement
    close=()=>{
      controller.abort()
      observer?.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      host.remove()
      if(previous?.isConnected && action==='showList') previous.focus({preventScroll:true})
      close=()=>{}
    }
    window.addEventListener('keydown',e=>{if(e.key==='Escape') close()},{signal,capture:true})
    document.addEventListener('click',e=>{
      if(!protect || e.target===host || !e.target.closest?.('[data-ad],.ad,.popup-ad,.ad-banner')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      alertUser('Clic en anuncio bloqueado')
    },{signal,capture:true})
    if(action==='showList'){
      const dialog=element('dialog','panel')
      const head=element('header','')
      const title=element('strong','','Enlaces')
      const exit=element('button','exit','Cerrar')
      exit.onclick=()=>close()
      head.append(title,exit)
      const search=element('input','')
      search.type='search'
      search.placeholder='Buscar por texto o dirección'
      search.setAttribute('aria-label',search.placeholder)
      const list=element('div','list')
      const all=element('button','primary')
      const data=links.map((a,i)=>({url:a.href,name:a.textContent.trim()||a.getAttribute('aria-label')||'Sin texto',i}))
      let filtered,offset
      const next=element('button','more','Mostrar más')
      function chunk(){
        const fragment=new DocumentFragment()
        for(const item of filtered.slice(offset,offset+80)){
          const row=element('div','entry')
          const info=element('div','info')
          info.append(element('b','',item.i+1+' · '+item.name),element('span','',item.url))
          const btn=element('button','','Copiar')
          btn.dataset.index=item.i
          row.append(info,btn)
          fragment.append(row)
        }
        offset+=80
        list.append(fragment,next)
        next.hidden=offset>=filtered.length
      }
      function render(){
        const q=search.value.toLowerCase().trim()
        filtered=data.filter(x=>!q || x.url.toLowerCase().includes(q) || x.name.toLowerCase().includes(q))
        title.textContent='Enlaces · '+filtered.length
        all.textContent='Copiar resultados ('+filtered.length+')'
        all.disabled=!filtered.length
        list.replaceChildren()
        offset=0
        if(!filtered.length) list.append(element('p','','No hay coincidencias.'))
        chunk()
        list.scrollTop=0
      }
      list.onclick=e=>{const item=data[e.target.dataset.index];if(item) copy(item.url)}
      search.oninput=render
      next.onclick=chunk
      all.onclick=()=>copy(filtered.map(x=>x.url).join('\n'))
      dialog.append(head,search,list,all,notice)
      dialog.onclick=e=>{
        const box=dialog.getBoundingClientRect()
        if(e.target===dialog && (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom)) close()
      }
      dialog.oncancel=()=>close()
      root.append(dialog)
      render()
      dialog.showModal()
      search.focus()
    }else{
      const visible=new Map()
      function layout(){
        frame=0
        for(const [a,btn] of visible){
          const rect=a.getBoundingClientRect()
          btn.style.left=Math.max(4,Math.min(innerWidth-254,rect.left))+'px'
          btn.style.top=Math.max(2,rect.top-29)+'px'
        }
      }
      function request(){if(!frame) frame=requestAnimationFrame(layout)}
      const numbers=new Map(links.map((a,i)=>[a,i+1]))
      observer=new IntersectionObserver(entries=>{
        for(const {target:a,isIntersecting} of entries){
          if(!isIntersecting){visible.get(a)?.remove();visible.delete(a);continue}
          if(visible.has(a)) continue
          const btn=element('button','tag',numbers.get(a)+' · '+a.href)
          btn.title='Copiar '+a.href
          btn.onclick=()=>copy(a.href)
          visible.set(a,btn)
          root.append(btn)
        }
        request()
      })
      links.forEach(a=>observer.observe(a))
      window.addEventListener('scroll',request,{capture:true,passive:true,signal})
      window.addEventListener('resize',request,{signal})
      const exit=element('button','dismiss','Cerrar etiquetas  ×')
      exit.onclick=()=>close()
      root.append(exit)
    }
    reply({})
  })
})()

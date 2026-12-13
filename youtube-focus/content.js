(() => {
  const options={blockShorts:true,hideComments:true,hideSecondary:true}
  const targets='ytd-rich-shelf-renderer span#title,ytd-guide-entry-renderer .title,ytd-mini-guide-entry-renderer .title,ytm-pivot-bar-item-renderer,ytd-pivot-bar-item-renderer'
  let moved, anchor, scheduled=0, scan=false
  const roots=new Set()
  function label(node){
    const group=node.closest('ytd-rich-section-renderer,ytd-guide-entry-renderer,ytd-mini-guide-entry-renderer') || node.closest('ytd-rich-shelf-renderer') || node
    group.classList.toggle('yf-marked-shorts-shelf',/^(shorts|cortos)$/i.test(node.textContent.trim()))
  }
  function restore(){
    if(anchor?.isConnected && moved?.isConnected) anchor.replaceWith(moved)
    anchor?.remove()
    moved=null
    anchor=null
  }
  function playlist(){
    if(!options.hideSecondary || document.fullscreenElement){restore();return}
    const below=document.querySelector('#below')
    if(moved && (!moved.isConnected || !anchor?.isConnected || moved.parentElement!==below)) restore()
    const source=document.querySelector('#secondary #playlist')
    if(!below || !source || source===moved) return
    if(moved) restore()
    anchor=document.createComment('YouTube Focus')
    source.before(anchor)
    moved=source
    below.insertBefore(source,below.querySelector(':scope > #comments'))
  }
  function flush(){
    scheduled=0
    if(options.blockShorts){
      if(scan) document.querySelectorAll(targets).forEach(label)
      else for(const node of roots){
        if(!node.isConnected) continue
        if(node.matches(targets)) label(node)
        node.querySelectorAll(targets).forEach(label)
      }
    }
    roots.clear()
    scan=false
    playlist()
  }
  function schedule(full=false){
    scan ||= full
    if(!scheduled) scheduled=requestAnimationFrame(flush)
  }
  const observer=new MutationObserver(records=>{
    for(const record of records){
      for(const node of record.addedNodes){
        if(options.blockShorts && !scan && node.nodeType===1) roots.add(node)
        if(options.blockShorts && node.nodeType===3 && record.target.matches?.(targets)) roots.add(record.target)
        if(options.hideSecondary && !scheduled && node.nodeType===1 &&
           (node.matches('#playlist,#below,#secondary') || node.querySelector('#playlist,#below,#secondary'))) schedule()
      }
    }
    if(roots.size) schedule(roots.size>100)
  })
  function update(){
    const body=document.body
    body.classList.toggle('yf-block-shorts',options.blockShorts)
    body.classList.toggle('yf-hide-comments',options.hideComments)
    body.classList.toggle('yf-hide-secondary',options.hideSecondary && !document.fullscreenElement)
    body.classList.toggle('yf-fullscreen-active',!!document.fullscreenElement)
    observer.disconnect()
    if(options.blockShorts || options.hideSecondary) observer.observe(body,{childList:true,subtree:true})
    schedule(true)
  }
  chrome.storage.local.get(options).then(data=>{Object.assign(options,data);update()})
  chrome.storage.local.onChanged.addListener(changes=>{
    for(const key of Object.keys(options)) if(changes[key]) options[key]=changes[key].newValue!==false
    update()
  })
  document.addEventListener('fullscreenchange',update)
  document.addEventListener('yt-navigate-finish',()=>schedule(true))
})()

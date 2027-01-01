(() => {
  const urls=new Set()
  const normalize=src=>{
    if(!src || /^data:image\/svg\+xml(?:[;,]|$)/i.test(src.trim())) return null
    try{
      const url=new URL(src.trim(),document.baseURI)
      if(!src.trim() || !['http:','https:','blob:','data:','file:'].includes(url.protocol)) return null
      if(url.protocol==='data:' && !/^data:image\//i.test(url.href)) return null
      return url.href
    }catch{return null}
  }
  for(const img of document.images){
    const lazy=[img.dataset.src,img.dataset.lazySrc,img.dataset.original]
      .map(normalize).find(Boolean)
    const current=normalize(img.currentSrc)
    const declared=normalize(img.getAttribute('src'))
    const width=img.naturalWidth,height=img.naturalHeight
    const small=width>0 && height>0 && width<50 && height<50
    const inlinePlaceholder=current?.startsWith('data:') && lazy && lazy!==current
    const decoded=img.complete && width>0 && height>0 && !small
    // Prefer the browser's selected image (including picture/srcset) when loaded.
    // If it is a placeholder or not loaded yet, prefer the lazy-load URL.
    const url=decoded && current && !inlinePlaceholder ? current
      : lazy || (!small && (current || declared))
    if(url) urls.add(url)
  }
  return [...urls]
})()

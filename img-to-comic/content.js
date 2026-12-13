(() => {
  const urls=new Set()
  for(const img of document.images){
    const src=img.dataset.src||img.currentSrc||img.src
    if(!src || src.startsWith('data:image/svg+xml')) continue
    const width=img.naturalWidth||img.width,height=img.naturalHeight||img.height
    if(width && height && width<50 && height<50) continue
    try{
      const url=new URL(src,document.baseURI)
      if(['http:','https:','blob:','data:','file:'].includes(url.protocol)) urls.add(url.href)
    }catch{}
  }
  return [...urls]
})()

// Stored ZIP entries keep compressed image bytes intact.
const crcTable=Uint32Array.from({length:256},(_,value)=>{
  for(let i=0;i<8;i++) value=(value>>>1)^((value&1)?0xedb88320:0)
  return value
})
function binary(fields){
  const bytes=new Uint8Array(fields.reduce((n,[size])=>n+size,0))
  const view=new DataView(bytes.buffer)
  let offset=0
  for(const [size,value] of fields){
    if(size===2) view.setUint16(offset,value,true)
    else view.setUint32(offset,value,true)
    offset+=size
  }
  return bytes
}
function comicArchive(){
  const files=[],directory=[]
  let offset=0,count=0
  return {
    async add(blob){
      const ext=({'image/jpeg':'jpg','image/png':'png','image/gif':'gif','image/webp':'webp','image/avif':'avif','image/bmp':'bmp'})[blob.type]
      if(!ext) throw Error('Formato no compatible')
      const name=String(count+1).padStart(5,'0')+'.'+ext
      const bytes=new Uint8Array(await blob.arrayBuffer())
      let crc=0xffffffff
      for(let i=0;i<bytes.length;i++) crc=crcTable[(crc^bytes[i])&255]^(crc>>>8)
      const common=[[2,20],[2,0],[2,0],[2,0],[2,33],[4,~crc],[4,blob.size],[4,blob.size],[2,name.length],[2,0]]
      const header=binary([[4,0x04034b50],...common])
      if(offset+header.length+name.length+blob.size>0xff000000 || count>=65534) throw RangeError('El CBZ es demasiado grande. Selecciona menos imágenes.')
      files.push(header,name,blob)
      directory.push(binary([[4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,offset]]),name)
      offset+=header.length+name.length+blob.size
      count++
    },
    finish(){
      const dir=new Blob(directory)
      const end=binary([[4,0x06054b50],[2,0],[2,0],[2,count],[2,count],[4,dir.size],[4,offset],[2,0]])
      return new Blob([...files,dir,end],{type:'application/vnd.comicbook+zip'})
    }
  }
}

// A4 pages with a JPEG image stream and an explicit cross-reference table.
function pdfArchive(){
  const parts=['%PDF-1.4\n'],offsets=[0],kids=[]
  let offset=parts[0].length
  function object(id,...content){
    offsets[id]=offset
    for(const part of [id+' 0 obj\n',...content,'\nendobj\n']){
      parts.push(part)
      offset+=typeof part==='string'?part.length:part.size
    }
  }
  return {
    async add(blob){
      const image=await createImageBitmap(blob)
      const ratio=Math.min(1,4096/Math.max(image.width,image.height))
      const w=Math.max(1,Math.round(image.width*ratio)),h=Math.max(1,Math.round(image.height*ratio))
      const canvas=new OffscreenCanvas(w,h)
      const ctx=canvas.getContext('2d',{alpha:false})
      ctx.fillStyle='white'
      ctx.fillRect(0,0,w,h)
      try{ctx.drawImage(image,0,0,w,h)}finally{image.close()}
      const jpeg=await canvas.convertToBlob({type:'image/jpeg',quality:.94})
      const id=3+kids.length*3
      const scale=Math.min(595/w,842/h)
      const width=(w*scale).toFixed(3),height=(h*scale).toFixed(3)
      const command='q '+width+' 0 0 '+height+' '+((595-width)/2).toFixed(3)+' '+((842-height)/2).toFixed(3)+' cm /Im Do Q\n'
      object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>')
      object(id+1,'<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.size+' >>\nstream\n',jpeg,'\nendstream')
      object(id+2,'<< /Length '+command.length+' >>\nstream\n'+command+'endstream')
      kids.push(id+' 0 R')
    },
    finish(){
      object(1,'<< /Type /Catalog /Pages 2 0 R >>')
      object(2,'<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>')
      const rows=offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')
      parts.push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+rows+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n')
      return new Blob(parts,{type:'application/pdf'})
    }
  }
}

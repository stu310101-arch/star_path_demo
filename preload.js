// Hold compressed media for the lifetime of this page. The browser releases
// its object URLs on unload. No video elements or playback are needed here.
window.tourMedia=(()=>{
  'use strict'
  const urls=new Map()
  const url=file=>urls.get(file)||file
  const types={webp:'image/webp',ogg:'audio/ogg',mp4:'video/mp4'}
  const state=document.documentElement.dataset
  const ui=document.querySelector('#preload')
  const label=ui.querySelector('[role=status]'),bar=ui.querySelector('progress')
  const percent=ui.querySelector('.percent'),options=ui.querySelector('.preload-options')
  const retryButton=ui.querySelector('#retry-media')
  const files=window.tourFiles||[]
  const total=files.reduce((n,item)=>n+item.bytes,0)
  const done=new Set(),counts=new Map()
  let cache,paint

  function report(item,bytes){
    counts.set(item,Math.min(item.bytes,bytes))
    if(paint)return
    paint=requestAnimationFrame(()=>{
      paint=0
      let loaded=0
      for(const value of counts.values())loaded+=value
      const value=Math.min(99,Math.floor(loaded*100/total))
      if(bar.value!==value){
        bar.value=value
        percent.textContent=value+'%'
      }
    })
  }
  async function valid(item,blob){
    if(blob.size!==item.bytes)return false
    if(!crypto.subtle)return true
    const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===item.hash
  }
  async function download(item,src,retry){
    const controller=new AbortController()
    // Reset the deadline whenever data arrives, even on slow connections.
    let timer
    function reset(){
      clearTimeout(timer)
      timer=setTimeout(()=>controller.abort(),25000)
    }
    reset()
    try{
      const response=await fetch(src,{signal:controller.signal,cache:retry?'reload':'default'})
      if(!response.ok)throw Error('HTTP '+response.status)
      if(!response.body)return await response.blob()
      const reader=response.body.getReader(),chunks=[]
      let bytes=0
      for(;;){
        const {done,value}=await reader.read()
        if(done)break
        reset()
        chunks.push(value)
        bytes+=value.byteLength
        report(item,bytes)
      }
      return new Blob(chunks)
    }finally{clearTimeout(timer)}
  }
  async function load(item,retry){
    const src=item.images?item.file:item.file+'?v='+item.hash.slice(0,20)
    let blob
    if(cache){
      try{
        const hit=await cache.match(src)
        if(hit){
          const saved=await hit.blob()
          if(await valid(item,saved))blob=saved
          else retry=true
        }
      }catch{ /* Storage may be unavailable in a private tab. */ }
    }
    if(!blob){
      blob=await download(item,src,retry)
      if(!await valid(item,blob))throw Error('Media verification failed')
      if(cache){
        try{await cache.put(src,new Response(blob))}catch{ /* Session URLs still work. */ }
      }
    }
    let offset=0
    for(const [file,bytes] of item.images||[[item.file,item.bytes]]){
      const type=types[file.split('.').pop()]
      urls.set(file,URL.createObjectURL(blob.slice(offset,offset+bytes,type)))
      offset+=bytes
    }
    done.add(item)
    report(item,item.bytes)
  }
  async function fill(retry){
    const queue=files.filter(item=>!done.has(item))
    async function worker(){
      while(queue.length){
        const item=queue.shift()
        try{await load(item,retry)}
        catch(error){
          report(item,0)
          console.warn('Media unavailable',item.file,error)
        }
      }
    }
    await Promise.all(Array.from({length:Math.min(queue.length,6)},worker))
  }
  async function prepare(){
    if(location.protocol==='file:')return
    if(!total)throw Error('Missing media manifest')
    try{cache=await caches.open('star-path-voyage-media-v1')}catch{}
    let retry=false
    for(;;){
      state.mediaState='loading'
      options.hidden=true
      label.textContent='下載中 · 圖片、影片與音樂'
      await fill(retry)
      if(done.size<files.length&&!retry){
        label.textContent='下載中 · 正在重試未完成的檔案'
        await fill(true)
      }
      if(done.size===files.length){
        cancelAnimationFrame(paint)
        label.textContent='載入中 · 正在準備導覽畫面'
        bar.value=100
        percent.textContent='100%'
        return
      }
      state.mediaState='error'
      label.textContent='下載中斷，請檢查網路連線。'
      options.hidden=false
      await new Promise(resolve=>retryButton.addEventListener('click',resolve,{once:true}))
      retry=true
    }
  }
  return {url,prepare}
})()

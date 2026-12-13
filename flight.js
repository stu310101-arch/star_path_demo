// Each direction is a contiguous, silent take. Keep a bounded window for
// lookahead and immediate backtracking. Local files play without fetch.
window.createFlight=function(video){
  if(!video.canPlayType('video/mp4; codecs="avc1.64002a"'))return null
  const local=location.protocol==='file:'
  const clips=new Map()
  let objectURL
  function prepare(from,to,priority='auto'){
    const file='media/flight/'+from+'-'+to+'.mp4'
    if(local)return Promise.resolve(file)
    const src=file+'?v=2'
    const cached=clips.get(src)
    if(cached){
      clips.delete(src)
      clips.set(src,cached)
      return cached.data
    }
    if(clips.size===4){
      const oldest=clips.keys().next().value
      clips.get(oldest).controller.abort()
      clips.delete(oldest)
    }
    const controller=new AbortController()
    const limit=setTimeout(()=>controller.abort(),15000)
    const data=fetch(src,{signal:controller.signal,priority}).then(response=>response.ok?response.blob():null)
      .catch(()=>null).then(blob=>{
        clearTimeout(limit)
        if(!blob&&clips.get(src)?.controller===controller)clips.delete(src)
        return blob
      })
    clips.set(src,{controller,data})
    return data
  }
  function release(){
    if(!video.hasAttribute('src'))return
    video.pause()
    video.removeAttribute('src')
    video.load()
    if(objectURL)URL.revokeObjectURL(objectURL)
    objectURL=null
  }
  async function play(from,to,signal,onFrame){
    const data=await prepare(from,to,'high')
    if(signal.aborted||!data)return false
    release()
    video.muted=true
    video.preload='auto'
    video.src=local?data:(objectURL=URL.createObjectURL(data))
    // Use presented frames as the clock for the globe and the letterbox.
    // Keep the departure image visible until the decoder has a real frame.
    return new Promise(resolve=>{
      let callback,startFrame,done=false,started=false
      const timed=!!video.requestVideoFrameCallback
      const fallback=setTimeout(start,500)
      const limit=setTimeout(finish,6000)
      function finish(event){
        if(done)return
        done=true
        clearTimeout(fallback)
        clearTimeout(limit)
        cancelAnimationFrame(startFrame)
        if(timed)video.cancelVideoFrameCallback(callback)
        else cancelAnimationFrame(callback)
        video.removeEventListener('canplay',start)
        video.removeEventListener('playing',show)
        video.removeEventListener('ended',finish)
        video.removeEventListener('error',finish)
        signal.removeEventListener('abort',finish)
        video.pause()
        resolve(event?.type==='ended')
      }
      function show(){onFrame(0,true)}
      function start(){
        if(done||started)return
        started=true
        // Let the browser paint the first frame and promote the video layer
        // before its clock advances, including on a cold start.
        if(video.readyState>=2)show()
        else video.addEventListener('playing',show,{once:true})
        startFrame=requestAnimationFrame(()=>{
          startFrame=requestAnimationFrame(()=>{
            callback=timed?video.requestVideoFrameCallback(tick):requestAnimationFrame(tick)
            video.play().catch(finish)
          })
        })
      }
      function tick(now,info){
        if(done)return
        if(video.readyState>=2&&Number.isFinite(video.duration)){
          const time=info?.mediaTime??video.currentTime
          // The last frame starts one sample before the end of the stream.
          const t=Math.min(1,time/(video.duration-1/60))
          onFrame(t,false)
        }
        callback=timed?video.requestVideoFrameCallback(tick):requestAnimationFrame(tick)
      }
      signal.addEventListener('abort',finish,{once:true})
      video.addEventListener('canplay',start)
      video.addEventListener('ended',finish)
      video.addEventListener('error',finish)
    })
  }
  return {prepare,play,release}
}

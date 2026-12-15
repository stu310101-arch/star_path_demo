;(async () => {
  'use strict'
  const $ = s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
  if(location.protocol==='file:')document.querySelector('.download-entry').href='download/index.html'
  const media=window.tourMedia
  if(!window.mapPoints||!window.studyGroups||!window.makeVisits||!window.createFlight){
    throw Error('Missing tour scripts')
  }
  // Register navigation only once every file is available. No queued clicks,
  // keyboard shortcuts or swipes can move the camera behind the loading screen.
  await media.prepare()
  const names=['興趣輔導室','落點分析所','選校研究所','大學展覽館','校園生活誌','練功區']
  const planet=$('.planet'), orbit=$('.orbital'), spin=$('#spin')
  const pins=names.map((name,i)=>{
    const pin=document.createElement('button')
    pin.dataset.room=i
    pin.setAttribute("aria-label","飛往"+name)
    pin.innerHTML='<i></i><span>'+name+'</span>'
    $('#pins').append(pin)
    return pin
  })
  function place(n){
    window.mapPoints[n].forEach(([x,y,z],i)=>{
      const pin=pins[i]
      pin.hidden=z<.33
      pin.className='pin '+(y<-.3?'north':x<0?'west':'east')
      pin.style.left=(50+100*x)+'%'
      pin.style.top=(50+100*y)+'%'
    })
    planet.setAttribute('aria-valuenow',n*2)
    planet.setAttribute('aria-valuetext',n*2+' 度')
  }
  place(0)
  const story=$('#story'), music=$('#music'), panel=$('#panel'), body=$('#panel-body')
  const lens=$('#flight'),orbitImage=$('.exposure'),sky=$('.stars')
  const intro=$('.intro'),ending=$('.ending'),locationCard=$('.location'),voice=$('.voice')
  const next=$('.scroll'),prev=$('.rewind'),black=$('.backstage')
  let still=$('#still'),photo=black.querySelector('img')
  const announce=$('#announcement'), visit=$('#visit'), trips=window.makeVisits(names)
  for(const trip of trips)for(const item of trip.entries){
    item.src=media.url(item.src)
    if(item.back)item.back=media.url(item.back)
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const touch=matchMedia('(pointer:coarse)')
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
  const mix=(a,b,t)=>a+(b-a)*t
  const smooth=t=>t*t*(3-2*t)
  const stops=[
    {f:0,t:'星球上空'},
    {f:138,r:0,p:'不知道以後想讀什麼？從湖畔的兩張書桌開始，看看自己的興趣能帶你去哪裡。'},
    {f:245,r:6,t:'跨海大橋',p:'橋面如何承重，岸邊的步道又該怎麼設計？同一座橋，連起工程與建築設計兩個學群。'},
    {f:346,r:2,p:'土木工程和景觀設計都喜歡？走進紅磚拱廊，讓星圖羅盤帶你找到科系，再攤開來比較。'},
    {f:502,r:1,p:'沿著燈塔走進港口。帶一份模擬考成績，試試它在不同學年度能通過哪些篩選門檻。'},
    {f:658,r:4,p:'「讀景觀設計，真的常去戶外嗎？」走進林間的交流花園，看看大家怎麼聊科系和大學生活。'},
    {f:814,r:5,p:'水車旁的工坊裡，可以練單字、下圍棋，也能在梵谷的《星夜》前停一會兒。'},
    {f:970,r:3,p:'如果每天來這裡上課呢？走進雙尖塔下的展覽館，從校園縮景、交通和校風想像未來的一天。'},
    {f:970,b:'area-3-3',t:'從鐘面到玫瑰窗',p:'湖畔鐘樓的十二道刻度，到了學院，變成分隔三色玻璃的黃銅輻條。團隊在 Godot 量好地塊，用 Blender 和 Python 建模，再把 GLB 模型放回街區。'},
    {f:970,b:'area-3-0',t:'滿血版的正午',p:'留意尖塔、窗框和腳下的樹影。滿血版保留完整模型與細緻材質，抗鋸齒最高可開至 8 倍。適合效能充足的電腦。',size:'滿血 · 約 943 MiB'},
    {f:970,b:'high',t:'同一座塔，換成高階',p:'保留場館、角色、亮窗與陰影，改用較小的貼圖和預先建好的遊戲攤。一般電腦可以從這裡開始。高階與滿血會先備齊街區、室內和音樂。',size:'高階 · 約 467 MiB'},
    {f:970,b:'low',t:'把星球裝進手機',p:'低階版把明暗預先畫進模型，關閉即時陰影。先準備約 58 MiB 的世界與角色，室內與音樂在背景下載。六館和十款遊戲攤都在。',size:'低階 · 約 125 MiB'},
    {f:970,b:'area-3-4',t:'十分鐘，過完一天',p:'回到滿血版，陽光退去，街燈與窗光接手。走進室內，戶外時鐘暫停。選星語法師，站穩後長按跳躍鍵 0.85 秒就能切換正午與午夜。'},
    {f:1080,t:'走到星球背面，怎麼沒掉下去？',p:'在 Godot 4.7.2 裡，GDScript 會從球心算出腳下的方向。每走一步，角色的上方跟著改變，重力始終指向球心。靠近街區時才載入細節。'},
    {f:1134,t:'星途怎麼跑進瀏覽器？',p:'Godot 把遊戲匯出成網頁版。WebAssembly 執行遊戲邏輯，WebGL 2 畫出 3D 世界。從 GitHub Pages 進站後，大型素材由 Cloudflare 傳送，驗證後留在瀏覽器裡重用。'},
    {f:1134,t:'星夜'}
  ]
  const last=stops.length-1,labels=stops.map(s=>s.t||names[s.r])
  const locate=n=>stops.findIndex(s=>s.r===n)
  const source=s=>media.url(s.b?'media/atlas/'+s.b+'.webp':'media/flight/key'+String(s.f).padStart(4,'0')+'.webp')
  let active=0,pos=0,rotation=0,grab,rotationId,rotationGoal=0,angle=0,spinOK=true
  let dims,busy=false,journey,noticeTimer
  const note=text=>{
    const el=$('.notice');el.textContent=text;el.hidden=false
    clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,4000)
  }
  const engine=window.createFlight?.(lens)
  const canFly=()=>engine&&!reduce.matches&&!navigator.connection?.saveData
  const images=new Map()
  function prime(src){
    if(!images.has(src)){
      const img=new Image()
      img.src=src
      images.set(src,img.decode().then(()=>img,()=>null))
      if(images.size>5)images.delete(images.keys().next().value)
    }
    return images.get(src)
  }
  music.src=media.url('media/orbit.ogg')
  still.src=source(stops[0])
  await Promise.all([still.decode(),prime(source(stops[1])),document.fonts.ready])
  function measure(){
    const r=planet.getBoundingClientRect(),{width:w,height:h}=$('.hero').getBoundingClientRect()
    dims={x:r.left+r.width/2,y:r.top+r.height/2,wh:r.width,w,h,
      fy:h*(w<=h?.455:.50),fh:w<=h?Math.max(h*.87,w/1.81132):Math.max(h*1.01,w*1.01/1.81132)}
  }
  const framing=frame=>smooth(clamp(Math.min(frame/65,(1134-frame)/72)))
  function point(frame){
    pos=frame
    const dive=framing(frame)
    const {x,y,wh,w,fy,fh}=dims
    orbitImage.style.transform='translate3d(calc(-50% + '+((w/2-x)*dive)+'px),calc(-50% + '+((fy-y)*dive)+'px),0) scale('+(mix(wh,fh,dive)/wh)+')'
    sky.style.opacity=1-smooth(clamp(Math.min(frame,1134-frame)/57))
    document.body.style.setProperty('--travel',dive)
    document.body.classList.toggle('on-ground',frame>36&&frame<1106)
  }
  function display(image){
    const s=stops[active], end=active===last
    const title=labels[active]
    point(s.f)
    // Install the actual decoded node, not just its URL. Updating the old
    // img.src can leave its previous pixels on screen for another paint.
    if(image){
      if(s.b){photo.replaceWith(image);photo=image}
      else{still.replaceWith(image);still=image}
    }
    lens.style.opacity='0'
    black.hidden=!s.b
    if(s.b)photo.alt=title
    else still.alt=title
    orbit.inert=active!==0;orbit.style.opacity=active===0?1:0
    intro.hidden=active!==0;ending.hidden=!end
    locationCard.hidden=active===0||end
    locationCard.className='location'+(active===last-1?' credits':'')+(s.b?' craft':'')
    locationCard.querySelector('h2').textContent=title
    locationCard.querySelector('p').textContent=s.p||''
    const c=locationCard.querySelector('.place-actions')
    c.replaceChildren()
    if(s.r!==undefined){
      c.innerHTML='<button class="door" data-enter-room="'+s.r+'">'+(s.r===6?'登上星灣號':'進入場館')+icon('next')+'</button>'+
        ([0,2,6].includes(s.r)?'<button class="more" data-open="study">探索 18 個學群</button>':'')
    }else if(s.size){
      c.innerHTML='<span class="weight">'+s.size+'<small>完整資源解壓後估算</small></span>'
    }else if(active===12){
      c.innerHTML='<button class="more" data-power="1">'+icon('play')+'看星語法師施法</button>'
    }
    prev.hidden=active===0
    next.dataset.step=end?String(-last):'1'
    next.querySelector('use').setAttribute('href',end?'#back':'#descend')
    const hint=end?'重返星空':active===0?(touch.matches?'向上滑動，飛入星途':'向下捲動，飛入星途'):active===7?'繼續看製作幕後':active===last-1?'準備降落':''
    next.querySelector('span').textContent=hint
    next.setAttribute('aria-label',hint||'繼續前往'+labels[active+1])
    next.style.setProperty('--hint',1)
    $('.track span').style.transform='scaleX('+(active/last)+')'
    announce.textContent=title+'。'+(s.p||'')
    document.body.classList.toggle('at-end',end)
    if(!navigator.connection?.saveData&&active<last)prime(source(stops[active+1]))
    if(!navigator.connection?.saveData&&s.r!==undefined)prime(trips[s.r].entries[0].src)
  }
  function pause(){
    journey?.abort()
    lens.getAnimations().forEach(a=>a.cancel())
    engine?.release()
    busy=false
    document.body.classList.remove('moving','loading-view')
    if(dims)display()
  }
  async function go(dest){
    postbox.hidden=true
    if(visit.open||visitBusy)return
    dest=clamp(dest,0,last)
    if(busy)pause()
    if(dest===active)return
    const current=stops[active],target=stops[dest],from=current.f,to=target.f
    const travel=canFly()&&Math.abs(dest-active)===1&&from!==to
    journey=new AbortController()
    const {signal}=journey
    busy=true
    lens.getAnimations().forEach(a=>a.cancel())
    if(active===0)resetSpin()
    if(document.activeElement.closest('.copy,.orbital'))story.focus({preventScroll:true})
    const image=(target.b?photo:still).cloneNode(false)
    image.src=source(target)
    const loaded=image.decode().then(()=>true,()=>false)
    const warn=()=>document.body.classList.add('loading-view')
    let loadNotice=setTimeout(warn,460)
    function progress(){clearTimeout(loadNotice);document.body.classList.remove('loading-view')}
    signal.addEventListener('abort',progress,{once:true})
    let completed=false
    if(travel){
      const reframe=framing(from)!==framing(to)
      completed=await engine.play(from,to,signal,(time,first)=>{
        if(first){
          progress()
          document.body.classList.add('moving')
          if(current.b){
            const fade=black.animate([{opacity:1},{opacity:0}],{duration:160,easing:'ease-out'})
            fade.onfinish=()=>{if(journey.signal===signal&&!signal.aborted)black.hidden=true}
            signal.addEventListener('abort',()=>fade.cancel(),{once:true})
          }
          lens.style.opacity='1'
        }
        // Between street stops the frame and sky do not move.
        if(reframe){
          const ramp=.18,edge=Math.min(time,1-time)
          const distance=edge<ramp?edge*edge/(2*ramp):edge-ramp/2
          const t=distance/(1-ramp)
          point(mix(from,to,time<.5?t:1-t))
        }
      })
    }
    if(signal.aborted)return
    progress()
    loadNotice=setTimeout(warn,460)
    let limit
    const timeout=new Promise(resolve=>{limit=setTimeout(()=>resolve(false),6000)})
    const ready=await Promise.race([loaded,timeout])
    clearTimeout(limit)
    if(signal.aborted)return
    if(!ready){
      pause()
      note('這一站的圖片暫時無法載入，請再試一次。')
      return
    }
    progress()
    active=dest
    display(image)
    if(completed&&!reduce.matches&&!target.b){
      // Keep the last frame on top as the full resolution photo takes over.
      const fade=lens.animate([{opacity:1},{opacity:0}],{duration:120,easing:'ease-out'})
      fade.onfinish=()=>{if(journey.signal===signal)engine.release()}
    }else if(travel)engine.release()
    if(locationCard.contains(document.activeElement)||document.activeElement.closest('[hidden]'))story.focus({preventScroll:true})
    document.body.classList.remove('moving')
    busy=false
  }
  function step(dir){if(!busy)go(active+dir)}
  window.addEventListener('resize',()=>{measure();point(pos)})
  reduce.addEventListener('change',()=>{if(busy&&reduce.matches)pause()})
  window.addEventListener('pagehide',()=>music.pause())
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){music.pause();panel.querySelector('video')?.pause()}
  })
  // The globe has 180 individually photographed angles with projected venue locations.
  let cache=new Map()
  function resetSpin(){
    cancelAnimationFrame(rotationId);rotationId=0;grab=null
    rotationGoal=rotation=angle=0
    spin.style.opacity=0;place(0)
  }
  function loadAngle(n){
    if(cache.has(n))return cache.get(n)
    const image=new Image()
    image.decoding='async'
    image.src=media.url('media/turn/'+String(n).padStart(3,'0')+'.webp')
    const decoded=image.decode().then(()=>image,()=>null)
    cache.set(n,decoded)
    if(cache.size>14)cache.delete(cache.keys().next().value)
    return decoded
  }
  function spinTo(n){
    if(!spinOK)return
    rotationGoal=n
    if(!rotationId)rotate()
  }
  function rotate(){
    const d=rotationGoal-rotation
    rotation=reduce.matches||Math.abs(d)<.12?rotationGoal:rotation+d*.34
    const index=((Math.round(rotation)%180)+180)%180
    if(angle!==index){
      angle=index
      loadAngle(index).then(img=>{
        if(angle!==index||pos>.001)return
        if(!img){
          spinOK=false;resetSpin()
          $('.drag-hint').textContent='點選地標查看場館'
          note('星球暫時無法旋轉，仍可從六大場館進入。')
          return
        }
        spin.src=img.src
        spin.style.opacity=index?'1':'0'
        place(index)
      })
      loadAngle((index+(d>0?1:179))%180)
    }
    rotationId=rotation===rotationGoal?0:requestAnimationFrame(rotate)
  }
  planet.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!spinOK||busy)return
    planet.setPointerCapture(e.pointerId)
    grab={x:e.clientX,y:e.clientY,start:rotation,id:e.pointerId}
  })
  planet.addEventListener('pointermove',e=>{
    if(e.pointerId!==grab?.id)return
    const dx=grab.x-e.clientX,dy=grab.y-e.clientY
    if(!grab.axis&&Math.max(Math.abs(dx),Math.abs(dy))>5)grab.axis=Math.abs(dx)>Math.abs(dy)?'spin':'down'
    if(grab.axis==='spin')spinTo(grab.start+dx*82/dims.wh)
  })
  planet.addEventListener('lostpointercapture',()=>grab=null)
  planet.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault();e.stopPropagation()
    spinTo(rotationGoal+(e.key==='ArrowLeft'?-5:5))
  })
  // A visit never advances the outdoor camera. Its entire state is a local
  // page number within the selected building. Escape returns to its own door.
  const displayArea=$('#display'), screen=$('.enlarge')
  let wall=$('.still-life img'),print=screen.querySelector('img')
  const titleInside=$('#where'), prior=$('.prior'), later=$('.later'), caption=$('.narration')
  let inside=null, page=0, visitBusy=false, requestId=0
  function zoom(value){
    visit.classList.toggle('zoom',value)
    screen.setAttribute('aria-pressed',String(value))
    screen.setAttribute('aria-label',value?'還原遊戲畫面':'放大遊戲畫面')
    screen.querySelector('use').setAttribute('href',value?'#min':'#expand')
  }
  async function look(at,first=false){
    if(!inside||visitBusy||at<0||at>=inside.entries.length)return
    const pair=inside.entries[at],id=++requestId
    visitBusy=true
    const bg=pair.wide||inside===trips[6]?pair.src:pair.back||inside.entries[0].src
    const plain=at===0||pair.wide||inside===trips[6]
    // Paint the old view until both replacement nodes can be installed in one frame.
    const backdrop=new Image(),picture=new Image()
    backdrop.alt=''
    backdrop.src=bg
    if(!plain)picture.src=pair.src
    try{
      await Promise.all([backdrop.decode(),plain?null:picture.decode()])
    }catch{
      if(id!==requestId)return
      visitBusy=false
      if(first){inside=null;note('無法開啟場館，請再試一次。')}
      else caption.querySelector('small').textContent='圖片無法顯示，請再試一次。'
      return
    }
    if(id!==requestId)return
    zoom(false)
    page=at
    wall.replaceWith(backdrop);wall=backdrop
    if(!plain){
      picture.alt=inside.name+'，'+pair.label
      print.replaceWith(picture);print=picture
    }
    visit.classList.toggle('panorama',plain)
    screen.hidden=plain
    caption.querySelector('h3').textContent=pair.label
    caption.querySelector('p').textContent=pair.caption+(pair.note&&pair.more?' '+pair.more:'')
    caption.querySelector('small').textContent=pair.note||pair.more||''
    caption.querySelector('small').classList.toggle('sample',!!pair.note)
    titleInside.textContent=inside.name+(pair.street?' · 遊戲攤':'')
    $('.visit-number').textContent=(page+1)+' / '+inside.entries.length
    $('.ticks').innerHTML=inside.entries.map((s,i)=>'<button aria-label="'+s.label+'" data-view="'+i+'"'+(i===page?' aria-current="step"':'')+'></button>').join('')
    prior.disabled=page===0
    later.querySelector('span').textContent=page===inside.entries.length-1?(inside===trips[6]?'回到橋上':'回到門口'):'下一幕'
    displayArea.scrollTop=0
    displayArea.scrollLeft=0
    caption.scrollTop=0
    if(first)visit.showModal()
    visitBusy=false
    const nextPage=inside.entries[page+1]
    if(nextPage&&!navigator.connection?.saveData){
      prime(nextPage.src)
      if(nextPage.back)prime(nextPage.back)
    }
  }
  function enter(index){
    if(busy||visitBusy||panel.open||visit.open||index!==stops[active].r)return
    inside=trips[index];page=0
    titleInside.textContent=inside.name
    $('.leave').lastChild.textContent=index===6?'回到橋上':'回到門口'
    $('.visit-number').textContent=''
    $('.ticks').replaceChildren()
    look(0,true)
  }
  function leave(){
    if(!visit.open||visit.classList.contains('departing'))return
    ++requestId;visitBusy=true;zoom(false)
    visit.classList.add('departing')
    setTimeout(()=>{
      visit.close();visit.classList.remove('departing','panorama')
      inside=null;visitBusy=false
      lockUntil=performance.now()+490
      $('.door')?.focus({preventScroll:true})
    },reduce.matches?0:165)
  }
  visit.addEventListener('cancel',e=>{e.preventDefault();if(visit.classList.contains('zoom'))zoom(false);else leave()})
  visit.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(!button)return
    if(button===screen)zoom(!visit.classList.contains('zoom'))
    else if(button===prior)look(page-1)
    else if(button===later){if(page===inside.entries.length-1)leave();else look(page+1)}
    else if('leave' in button.dataset)leave()
    else if('view' in button.dataset)look(+button.dataset.view)
  })

  // One uninterrupted trackpad gesture can cross at most one threshold.
  // Swipes stop at the end of each room, even when there is residual inertia.
  let lockUntil=0,wheelTime=0,wheelSum=0,held=false,pan=null
  function direct(dir){
    if(visit.open){if(!visitBusy)look(page+dir)}
    else step(dir)
  }
  window.addEventListener('wheel',e=>{
    if(panel.open||e.ctrlKey||e.metaKey||visit.classList.contains('zoom'))return
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return
    if(visit.open&&caption.contains(e.target)&&caption.scrollHeight>caption.clientHeight+4&&
      (e.deltaY>0?caption.scrollTop+caption.clientHeight<caption.scrollHeight-2:caption.scrollTop>2))return
    if(visit.open&&displayArea.scrollHeight>displayArea.clientHeight+4&&
      (e.deltaY>0?displayArea.scrollTop+displayArea.clientHeight<displayArea.scrollHeight-2:displayArea.scrollTop>2))return
    e.preventDefault()
    const now=performance.now()
    if(now-wheelTime>160){wheelSum=0;held=false}
    wheelTime=now
    if(held||busy||visitBusy||now<lockUntil)return
    wheelSum+=e.deltaY*(e.deltaMode===1?20:e.deltaMode===2?600:1)
    if(Math.abs(wheelSum)<28)return
    held=true;lockUntil=now+360
    direct(Math.sign(wheelSum))
  },{passive:false})
  document.addEventListener('pointerdown',e=>{
    if(panel.open||!e.isPrimary||e.button!==0||busy||visitBusy||visit.classList.contains('zoom'))return
    if(e.target.closest('a,button:not(.enlarge)')&&e.pointerType==='mouse')return
    pan={id:e.pointerId,y:e.clientY,x:e.clientX,room:visit.open,scroll:displayArea.scrollTop}
  })
  let noClick=false
  document.addEventListener('pointercancel',()=>pan=null)
  document.addEventListener('pointerup',e=>{
    if(pan?.id!==e.pointerId)return
    const swipe=pan;pan=null
    const dy=swipe.y-e.clientY,dx=swipe.x-e.clientX
    if(panel.open||busy||visitBusy||swipe.room!==visit.open||Math.abs(dy)<38||Math.abs(dx)>Math.abs(dy))return
    if(visit.open&&Math.abs(swipe.scroll-displayArea.scrollTop)>6)return
    noClick=true;setTimeout(()=>noClick=false,260)
    direct(Math.sign(dy))
  })
  document.addEventListener('click',e=>{if(noClick){e.preventDefault();e.stopImmediatePropagation()}},true)
  const topics=[
    '寫程式、設計演算法，讓電腦處理資料，解決生活中的問題。',
    '把物理和數學用在機器、電路或結構上，反覆製作和測試。',
    '透過推理、計算與實驗，解釋數量、物質和能量如何變化。',
    '認識人體與疾病，學習照護、治療及促進健康的方法。',
    '從基因、細胞到生物個體，用觀察和實驗研究生命現象。',
    '研究作物、動物與森林，思考如何兼顧生產和生態。',
    '從天氣、地形和海洋的資料中，研究地球與環境的變化。',
    '從使用者需求出發，用圖面與模型規劃建築、室內或戶外空間。',
    '用聲音、影像、肢體或其他媒材創作，表達感受與觀點。',
    '從人的想法、行為和社會關係出發，研究個人與群體的互動。',
    '學習查證、採訪和影像敘事，理解媒體如何影響觀眾。',
    '練習跨語言溝通、翻譯與文本閱讀，理解各地的文化。',
    '從文學作品、歷史材料或哲學論證，理解不同時代的思想與選擇。',
    '理解不同學生如何學習，設計教材與教學方法，觀察學習成果。',
    '從法律、政治和公共政策，探討權利、制度及公共決策。',
    '安排人力與資源、改善流程，研究團隊和企業如何達成目標。',
    '從數據理解市場、資金和風險，分析個人或企業的財務決策。',
    '設計運動、休閒和旅遊活動，研究如何兼顧體驗與安全。'
  ]
  const title=$('#panel-title'), homeButton=$('.hamburger')
  const powers=[
    ['dragon','小焰龍','展翼飛行','在戶外長按空白鍵或跳躍鍵，展開翅膀飛越水面。放開按鍵就會下降。'],
    ['spell','星語法師','切換晝夜','在戶外長按空白鍵或跳躍鍵 0.85 秒，讓白天變成夜晚。再次施法就能迎接日出。'],
    ['robot','米洛','旋轉推進','長按空白鍵或跳躍鍵，落地後米洛會旋轉前進。用方向鍵或搖桿轉向，放開跳躍鍵減速。']
  ]
  let power=0
  function powerView(){
    const [id,name,skill,how]=powers[power]
    return '<div class="powers tabs">'+tabRow(powers.map(item=>item[1]),'power',power)+'</div>'+
      '<article class="room demo"><div class="clip"><video playsinline muted preload="auto" poster="'+media.url('media/'+id+'.webp')+'" aria-label="'+name+skill+'實機示範" src="'+media.url('media/'+id+'.mp4')+'"></video><button class="start-clip" aria-label="播放'+skill+'">'+icon('play')+'</button></div>'+
      '<div><h3>'+name+'的'+skill+'</h3><p>'+how+'</p><p class="fine">選擇角色後，點影片上的播放鍵觀看實機示範。</p></div></article>'
  }
  let group=0,opener=null,panelMode=''
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
  function tabRow(items,attr,current){
    return items.map((text,i)=>'<button data-'+attr+'="'+i+'" aria-pressed="'+(i===current)+'">'+text+'</button>').join('')
  }
  function roomView(){
    return '<nav class="destination" aria-label="飛往場館">'+stops.filter(s=>s.r!=null&&s.r<6).map(s=>
      '<button data-jump="'+locate(s.r)+'"><img src="'+source(s)+'" alt=""><span>'+names[s.r]+'<small>'+trips[s.r].area+' · '+(s.r===stops[active].r?'目前位置':'飛往門口')+'</small></span>'+icon('next')+'</button>').join('')+'</nav>'
  }
  function studyView(){
    const data=window.studyGroups,item=data[group]
    return '<div class="study"><div class="tabs subjects" aria-label="選擇學群">'+
      tabRow(data.map(g=>g.name),'subject',group)+'</div>'+
      '<article class="reflection" aria-live="polite"><div class="signal">'+icon('gem')+'</div><h3>'+item.name+
      '</h3><p class="question">'+item.question+'</p><p>'+topics[group]+'</p><h4>相關科系舉例</h4><p class="examples">'+
      item.majors.join('、')+'</p><button class="secondary" data-room="2">飛往選校研究所</button></article></div>'
  }
  const address=$('.mail-link').getAttribute('href')
  const mailText=address.slice(7)
  const postbox=$('#postbox')
  const training=[
    ['start',[.01,.143,.168,.118],'星球總覽左上方的開始漫遊按鈕','從星球上開始漫遊',
      '手機第一次玩，建議先選「低階」。依畫面提示登入或建立帳號、選擇身分。準備好後點「進入遊戲」。',
      '看到星球時，點左上方「開始漫遊」。想看清兩側的按鈕，可以把手機橫過來。'],
    ['movement',[.015,.55,.214,.43],'左下方的圓形移動搖桿','左手走路，右手看四周',
      '按住左下搖桿往想走的方向推。用另一隻手指在畫面空白處滑動，就能改變視角。',
      '把搖桿推到顯示「2×」再放手，角色會自動往前跑。再碰一下搖桿就能停下來。'],
    ['movement',[.865,.725,.115,.23],'右下角的跳躍鍵','短按跳躍，長按發動能力',
      '在戶外短按右下的「跳躍」。長按時，小焰龍會展翼飛行，放手下降。米洛會在落地後旋轉前進，放手減速。',
      '選星語法師時，站穩再長按約 0.85 秒，就能在正午和午夜間切換。'],
    ['map',[.18,.825,.64,.122],'世界地圖裡的搜尋欄、星光導航與傳送','找到你的第一座場館',
      '點畫面上方的摺疊地圖圖示「世界地圖」，搜尋「選校研究所」。右上角的小地圖用來查看全圖。',
      '點選搜尋結果，選「星光導航」跟著路線走，或按「傳送」直接抵達。部分地點僅能傳送。'],
    ['movement',[.01,.143,.346,.12],'靠近興趣輔導室後，左上方出現進入提示','靠近門口，等提示出現',
      '走近建築，點畫面上出現的「進入」和場館名稱。走到書桌、展位或電腦旁，再點當下出現的提示。',
      '想回街上時，先關掉正在使用的工具，再點「返回世界」或「返回」。戶外卡住時，關閉地圖，回到漫遊後點「脫離卡點」。'],
    ['menu',[.222,.47,.557,.123],'選單中的玩家中心','更換角色和資源包',
      '點左上「選單」進入「玩家中心」。打開「個人名片」，點「選擇同行角色」，預覽後點「使用此角色」。',
      '要換畫質，在「畫面與資源」開啟「遊戲資源包管理」，選好後重新啟動。窄螢幕會把頁籤簡寫成「名片」和「畫面」。']
  ]
  let lesson=0
  function teach(n){
    lesson=clamp(n,0,training.length-1)
    const [picture,rect,alt,heading,a,b]=training[lesson]
    const frame=$('.manual-frame')
    const photo=frame.querySelector('img')
    photo.alt=alt
    photo.src=media.url('media/phone/'+picture+'.webp')
    const marker=frame.querySelector('i')
    ;['left','top','width','height'].forEach((key,i)=>marker.style[key]=(rect[i]*100)+'%')
    const [title,line1,line2]=$('.lesson-copy').children
    title.textContent=heading
    line1.textContent=a
    line2.textContent=b
    all('[data-lesson]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===lesson)))
    const back=$('.lesson-back')
    back.disabled=lesson===0
    const forward=$('.lesson-next')
    forward.firstChild.textContent=lesson===training.length-1?'回到第一步':'下一步'
    if(back.disabled&&document.activeElement===back)forward.focus({preventScroll:true})
  }
  function chooseGuide(which){
    all('[data-manual]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.manual===which)))
    all('[data-chapter]').forEach(el=>el.hidden=el.dataset.chapter!==which)
    if(which==='phone')teach(lesson)
  }
  function setupGuide(){
    lesson=0
    chooseGuide(touch.matches||innerWidth<=740?'phone':'desktop')
  }
  body.addEventListener('click',e=>{
    const control=e.target.closest('button')
    if(!control)return
    if(control.dataset.manual)chooseGuide(control.dataset.manual)
    if('lesson' in control.dataset)teach(+control.dataset.lesson)
    if(control.matches('.lesson-back'))teach(lesson-1)
    if(control.matches('.lesson-next'))teach((lesson+1)%training.length)
  })
  let statusTimer
  async function copyAddress(btn){
    const text=btn.querySelector('span')
    const link=btn.closest('.address').querySelector('a')
    let copied=false
    try{await navigator.clipboard.writeText(mailText);copied=true}catch{
      const range=document.createRange(), selection=getSelection()
      range.selectNodeContents(link)
      selection.removeAllRanges();selection.addRange(range)
      try{copied=document.execCommand('copy')}catch{}
      if(copied)selection.removeAllRanges()
    }
    text.textContent=copied?'已複製':'請手動複製'
    clearTimeout(statusTimer)
    statusTimer=setTimeout(()=>{text.textContent='複製'},3500)
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('.mail-link')){
      postbox.hidden=false
      return
    }
    const button=e.target.closest('.copy-mail')
    if(button)copyAddress(button)
    if(e.target.closest('.hide-mail')||!e.target.closest('#postbox'))postbox.hidden=true
  })
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!postbox.hidden){
      postbox.hidden=true
      $('.mail-link').focus({preventScroll:true})
    }
  })
  function openPanel(mode,index){
    if(visitBusy)return
    const first=!panel.open
    if(first){if(busy)pause();opener=document.activeElement}
    if(mode==='study'&&index!=null)group=index
    if(mode==='powers'&&index!=null)power=index
    body.querySelector('video')?.pause()
    const same=panelMode===mode&&!first
    panelMode=mode
    panel.dataset.mode=mode
    title.textContent={venues:'六大場館',study:'探索 18 個學群',powers:'遇見角色',help:'新手指南',nav:'探索星途'}[mode]
    const markup={
      venues:roomView,study:studyView,powers:powerView,help:()=>$('#help').innerHTML,
      nav:()=>'<div class="directory"><nav class="compact" aria-label="鏡頭位置"><h3>飛往</h3>'+
        labels.slice(0,8).map((label,i)=>'<button data-jump="'+i+'" '+(active===i?'aria-current="location"':'')+'>'+label+'</button>').join('')+
        '</nav><nav class="compact" aria-label="遊戲內容"><h3>深入探索</h3><button data-jump="8">建築美術</button><button data-jump="9">三種資源包</button><button data-jump="13">技術架構</button><button data-open="study">18 個學群</button><button data-open="powers">遇見角色</button><button data-open="help">新手指南</button>'+
        (document.fullscreenEnabled?'<button class="fullscreen">'+(document.fullscreenElement?'退出全螢幕':'全螢幕')+'</button>':'')+
        '<a href="https://shsh-tw.github.io/proj-13/" target="_blank" rel="noopener">進入遊戲</a><a href="'+(location.protocol==='file:'?'download/index.html':'download/')+'">下載 Windows 版</a></nav></div>'
    }
    body.innerHTML=markup[mode]()
    if(mode==='help')setupGuide()
    if(mode==='nav'){
      const footer=document.createElement('div')
      footer.className='mail-footer'
      footer.innerHTML='<strong lang="en">Contact Us</strong>'
      footer.append(postbox.querySelector('.address').cloneNode(true))
      body.append(footer)
    }
    homeButton.setAttribute('aria-expanded',mode==='nav')
    if(first){panel.showModal();document.documentElement.classList.add('overlay')}
    if(same){
      body.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})
      const section=body.querySelector('article')
      if(section)announce.textContent=section.innerText
    }else{panel.scrollTop=0;panel.querySelector('[data-dismiss]').focus({preventScroll:true})}
    if(mode==='study'&&innerWidth<=740){
        const list=$('.subjects')
        const choice=list.querySelector('[aria-pressed="true"]')
        list.scrollLeft=choice.offsetLeft-list.offsetLeft-(list.clientWidth-choice.offsetWidth)/2
    }
  }
  panel.addEventListener('close',()=>{
    body.querySelector('video')?.pause()
    body.replaceChildren()
    document.documentElement.classList.remove('overlay')
    homeButton.setAttribute('aria-expanded','false')
    if(opener?.isConnected)opener.focus({preventScroll:true})
  })
  panel.addEventListener('click',e=>{if(e.target===panel)panel.close()})
  music.volume=.38
  function sound(){
    const on=!music.paused
    const btn=$('.audio')
    btn.title=on?'關閉音樂':'開啟音樂'
    btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',on)
  }
  music.addEventListener('play',sound)
  music.addEventListener('pause',sound)
  function toggleSound(){
    if(!music.paused)music.pause()
    else music.play().catch(()=>note('無法播放背景音樂，仍可繼續導覽。'))
  }
  async function full(){
    if(panelMode==='nav'&&panel.open)panel.close()
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{note('此瀏覽器無法切換全螢幕，可使用瀏覽器的全螢幕功能。')}
  }
  if(!document.fullscreenEnabled)$('.bar .fullscreen').hidden=true
  document.addEventListener('fullscreenchange',()=>{
    const b=$('.bar .fullscreen')
    b.title=document.fullscreenElement?'退出全螢幕':'全螢幕'
    b.setAttribute('aria-label',b.title)
    b.innerHTML=icon(document.fullscreenElement?'min':'expand')
  })
  document.addEventListener('click',e=>{
    const el=e.target.closest('a,button')
    if(!el)return
    const d=el.dataset
    if('jump' in d){
      e.preventDefault()
      if(panel.open)panel.close()
      go(+d.jump)
    }else if('step' in d)step(+d.step)
    else if('power' in d)openPanel('powers',+d.power)
    else if(el.classList.contains('start-clip')){
      const clip=body.querySelector('video')
      clip.controls=true;el.hidden=true
      clip.play().catch(()=>{if(!clip.isConnected)return;el.hidden=false;clip.controls=false;body.querySelector('.fine').textContent='影片無法播放，請確認展示檔案已完整解壓縮。'})
    }
    else if('enterRoom' in d)enter(+d.enterRoom)
    else if('open' in d)openPanel(d.open,d.open==='study'&&active===2?1:undefined)
    else if('dismiss' in d)panel.close()
    else if('room' in d){
      if(panel.open)panel.close()
      const dest=locate(+d.room)
      if(dest===active)enter(+d.room)
      else go(dest)
    }
    else if('subject' in d)openPanel('study',+d.subject)
    else if(el.classList.contains('audio'))toggleSound()
    else if(el.classList.contains('fullscreen'))full()
    else if(el.target==='_blank'){music.pause()}
  })
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||panel.open)return
    if(e.code==='Space'&&e.target.closest('button,a'))return
    const dir={ArrowRight:1,ArrowLeft:-1,ArrowDown:1,ArrowUp:-1,PageDown:1,PageUp:-1,Space:e.shiftKey?-1:1}[e.code]
    if(dir){e.preventDefault();if(!e.repeat)direct(dir);return}
    if(e.code==='KeyF'&&!e.repeat)full()
    if(visit.open)return
    if(e.code==='Enter'&&!e.repeat&&!e.target.closest('button,a')&&stops[active].r!==undefined)enter(stops[active].r)
    if(e.code==='Home')go(0)
    if(e.code==='End')go(last)
    if(e.code==='Escape'&&busy)pause()
  })
  history.scrollRestoration='manual'
  measure();display()
  document.documentElement.dataset.mediaState='ready'
})().catch(window.tourStartupError)

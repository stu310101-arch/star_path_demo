(() => {
  'use strict'
  const $ = s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
  const names=['興趣輔導室','落點分析所','選校研究所','大學展覽館','校園生活誌','練功區']
  const planet=$('.planet'), orbit=$('.orbital'), spin=$('#spin')
  const pins=names.map((name,i)=>{
    const pin=document.createElement('button')
    pin.dataset.room=i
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
  const scene=all('.scene'),lens=$('#terrain'), still=$('#still')
  const story=$('#story'), music=$('#music'), panel=$('#panel'), body=$('#panel-body')
  const stops=[0,138,245,346,556,720], last=stops.at(-1)
  const labels=['星球上空','湖畔鐘樓','跨海大橋','選校研究所','黃昏的校園','星夜']
  const landmarks=['白天的星途小星球','湖畔興趣輔導室與鐘樓','跨越海面的橋與兩岸步道','紅瓦屋頂的選校研究所','黃昏的大學展覽館','燈火亮起的星途小星球']
  const next=$('.scroll'), nextLabel=next.querySelector('span'), voice=$('.voice')
  const touch=matchMedia('(pointer:coarse)')
  const line=$('#discovery'), shared=line.textContent
  const bridge=$('#bridge'),answer=$('#answer'),launch=$('.bar .game')
  function clearChoice(){
    line.textContent=shared
    bridge.hidden=false;answer.hidden=true
  }
  // Subtitle windows use positions along the camera path. They run equally well in reverse.
  const interludes=[
    [33,100,'「你以後想讀什麼？」'],
    [389,463,'如果每天都走這條路去上課⋯⋯'],
    [607,680,'天黑了，還有好多地方沒去。']
  ]
  const windows=[[0,0,11,38],[98,115,164,187],[189,211,272,294],[295,316,369,389],[475,504,580,606],[675,702,720,720]]
  function fade(n,lo,a,b,hi){
    if(n<a)return smooth(clamp((n-lo)/(a-lo)))
    if(n>b)return smooth(clamp((hi-n)/(hi-b)))
    return 1
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const portrait=matchMedia('(max-aspect-ratio:1/1)')
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
  const mix=(a,b,t)=>a+(b-a)*t
  const smooth=(t)=>t*t*(3-2*t)
  const stills=stops.map(n=>'media/key'+String(n).padStart(4,'0')+'.webp')
  const announce=$('#announcement')

  let pos=0,active=0,goal=0,failed=false
  let dims,space,paintId,anim,justScrolled=-1
  let rotation=0,grab,rotationId,rotationGoal=0,angle=0,spinOK=true
  let noticeTimer
  function note(text){
    const el=$('.notice')
    el.textContent=text; el.hidden=false
    clearTimeout(noticeTimer)
    noticeTimer=setTimeout(()=>el.hidden=true,4500)
  }
  function measure(){
    const r=planet.getBoundingClientRect(), stage=$('.hero').getBoundingClientRect()
    const {width:w,height:h}=stage, tall=portrait.matches
    const height=tall ? Math.max(h*.87,w/1.81132) : Math.max(h*1.01, w*1.01/1.81132)
    dims={x:r.left+r.width*.5,y:r.top+r.height*.5,wh:r.width,
      fx:w*.5,fy:h*(tall?.455:.50),fh:height}
    space=Math.round(Math.max(570,h*(touch.matches?1.32:1.67)))
    story.style.height=(5*space+h)+'px'
  }
  function frameAt(p){
    let i=Math.min(4,Math.floor(p))
    return mix(stops[i],stops[i+1],p-i)
  }
  function syncScroll(){
    justScrolled=Math.round(pos*space)
    window.scrollTo({top:justScrolled,behavior:'instant'})
    justScrolled=window.scrollY
  }
  const engine=window.createTerrain(lens,()=>{
    failed=true
    paint(pos)
    note('無法使用 3D 運鏡，仍可滑動瀏覽各站實景。')
  })
  if(!engine)failed=true
  engine?.resize()
  const warm=()=>{if(!reduce.matches&&!failed)engine.warm()}
  const preloads=new Map()
  function preloadStill(index){
    if(preloads.has(index))return
    const shot=new Image()
    shot.src=stills[index];preloads.set(index,shot)
  }
  still.addEventListener('load',()=>{
    if(still.getAttribute('src')===stills[active]&&(reduce.matches||failed||Math.abs(pos-active)<.0001)){
      lens.style.opacity='0';still.style.opacity='1'
    }
  })
  const rail=$('.track span'), exposure=$('.exposure'), sky=$('.stars'), veil=$('.veil')
  function paint(p){
    pos=clamp(p,0,5)
    const idx=Math.round(pos)
    if(active!==idx){
      const focus=scene[active].contains(document.activeElement)
      scene[active].hidden=true
      active=idx;scene[idx].hidden=false
      if(focus)story.focus({preventScroll:true})
      still.alt=landmarks[idx]
      announce.textContent=labels[idx]+'。'+scene[idx].textContent.trim()
    }
    const f=frameAt(pos)
    const staticMode=reduce.matches||failed
    const frame=staticMode?stops[idx]:f
    const dive=smooth(clamp(Math.min(frame/65,(720-frame)/72)))
    const out=start=>clamp(Math.min(frame,720-frame)/start)
    const {x,y,wh,fx,fy,fh}=dims
    const height=mix(wh,fh,dive)
    const px=mix(x,fx,dive),py=mix(y,fy,dive)
    exposure.style.transform='translate3d(calc(-50% + '+(px-x)+'px),calc(-50% + '+(py-y)+'px),0) scale('+(height/wh)+')'
    sky.style.opacity=1-smooth(out(57))
    veil.style.opacity=dive
    document.body.style.setProperty('--travel',dive)
    launch.hidden=dive>.87||idx===5
    const strength=staticMode?1:fade(frame,...windows[idx])
    const opening=idx===0?strength:0
    orbit.style.opacity=opening
    orbit.inert=opening<.7
    scene[idx].style.opacity=strength
    scene[idx].style.transform='translateY('+((1-strength)*(frame<stops[idx]?12:-12))+'px)'
    if(strength<.2&&scene[idx].contains(document.activeElement))story.focus({preventScroll:true})
    scene[idx].inert=strength<.2
    const cue=!staticMode&&interludes.find(([a,b])=>frame>a&&frame<b)
    if(cue){
      const [a,b,text]=cue
      if(voice.textContent!==text)voice.textContent=text
      voice.style.opacity=fade(frame,a,a+15,b-15,b)
    }else voice.style.opacity=0
    rail.style.transform='scaleX('+(pos/5)+')'
    const end=idx===5&&strength>.5
    const beginning=idx===0&&strength>.5
    next.dataset.step=end?'-5':'1'
    const hint=end?'重返星空':beginning?(touch.matches?'向上滑動，飛入星途':'向下捲動，飛入星途'):''
    if(nextLabel.textContent!==hint)nextLabel.textContent=hint
    next.setAttribute('aria-label',hint||'繼續飛行')
    next.querySelector('use').setAttribute('href',end?'#back':'#descend')
    next.style.setProperty('--hint',beginning||end?strength:0)
    if(pos>0){
      if(rotation!==0||rotationGoal!==0)resetSpin()
    }
    if(pos<.001&&!answer.hidden)clearChoice()
    const rest=staticMode || Math.abs(idx-pos)<.0001
    if(!staticMode&&pos>0)engine.draw(f)
    if(idx>0&&!navigator.connection?.saveData)preloadStill(idx)
    if(rest && still.getAttribute('src')!==stills[idx])still.src=stills[idx]
    const sharp=staticMode||(rest&&still.complete&&still.naturalWidth>0)
    lens.style.opacity=sharp?'0':'1'
    still.style.opacity=sharp||!lens.classList.contains('live')?'1':'0'
  }
  function pause(){
    cancelAnimationFrame(anim);cancelAnimationFrame(paintId)
    anim=paintId=0
  }
  function go(dest,instant=false){
    pause()
    goal=clamp(dest,0,5)
    const from=pos
    if(goal===0){resetSpin();clearChoice()}
    if(instant||reduce.matches||failed||Math.abs(from-goal)<.002){
      paint(goal);syncScroll();return
    }
    let lastPaint=performance.now(), elapsed=0
    preloadStill(Math.round(goal))
    const distance=Math.abs(frameAt(goal)-frameAt(from))
    const duration=Math.min(6700,1050+Math.min(2900,distance*24)+Math.max(0,distance-145)*5)
    function glide(now){
      if(failed||reduce.matches){paint(goal);syncScroll();anim=0;return}
      const nextTime=elapsed+Math.min(64,Math.max(0,now-lastPaint))
      lastPaint=now
      const k=clamp(nextTime/duration)
      const dest=mix(from,goal,smooth(k))
      if(k<1&&!engine.ready(frameAt(dest))){
        anim=requestAnimationFrame(glide)
        return
      }
      elapsed=nextTime
      paint(dest);syncScroll()
      anim=k<1?requestAnimationFrame(glide):0
    }
    anim=requestAnimationFrame(glide)
  }
  function step(n){
    const at=anim?goal:pos
    if(n===-5){go(0);return}
    go((n>0?Math.floor(at+.18):Math.ceil(at-.18))+n)
  }
  function coast(){
    const delta=goal-pos
    paint(Math.abs(delta)<.0008||reduce.matches?goal:pos+delta*.17)
    paintId=pos!==goal?requestAnimationFrame(coast):0
  }
  window.addEventListener('scroll',()=>{
    if(Math.abs(justScrolled-window.scrollY)<1 || panel.open)return
    if(anim)pause()
    justScrolled=-1
    goal=clamp(scrollY/space,0,5)
    if(!paintId)paintId=requestAnimationFrame(coast)
  },{passive:true})
  function interrupt(){if(!panel.open&&anim)pause()}
  window.addEventListener('wheel',interrupt,{passive:true})
  window.addEventListener('touchstart',e=>{if(!e.target.closest('button,a'))interrupt()},{passive:true})
  let previousSize=innerWidth
  window.addEventListener('resize',()=>{
    if(previousSize===innerWidth&&matchMedia('(pointer:coarse)').matches&&!document.fullscreenElement){
      const oldSpace=space;measure();space=oldSpace;story.style.height=5*space+innerHeight+'px'
    }else{previousSize=innerWidth;measure();engine?.resize()}
    paint(pos);syncScroll()
  })
  reduce.addEventListener('change',()=>go(active,true))
  window.addEventListener('pagehide',()=>{pause();music.pause()})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pause();music.pause();panel.querySelector('video')?.pause()}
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
    image.src='media/turn/'+String(n).padStart(3,'0')+'.webp'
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
  // On touch screens the browser owns the vertical pan. Mouse drags work too.
  let pan=null
  $('.hero').addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||!e.isPrimary||e.button!==0||e.target.closest('button,a,.planet'))return
    pause()
    pan={id:e.pointerId,y:e.clientY,start:pos}
    e.currentTarget.setPointerCapture(e.pointerId)
  })
  $('.hero').addEventListener('pointermove',e=>{
    if(pan?.id!==e.pointerId)return
    paint(pan.start+(pan.y-e.clientY)/(innerHeight*.65));syncScroll()
  })
  $('.hero').addEventListener('lostpointercapture',()=>pan=null)
  planet.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!spinOK)return
    pause()
    if(pos>0){paint(0);syncScroll()}
    planet.setPointerCapture(e.pointerId)
    grab={x:e.clientX,y:e.clientY,start:rotation,id:e.pointerId}
  })
  planet.addEventListener('pointermove',e=>{
    if(e.pointerId!==grab?.id)return
    const dx=grab.x-e.clientX,dy=grab.y-e.clientY
    if(!grab.axis&&Math.max(Math.abs(dx),Math.abs(dy))>4)grab.axis=Math.abs(dx)>Math.abs(dy)?'spin':'down'
    if(grab.axis==='spin')spinTo(grab.start+dx*82/dims.wh)
    if(grab.axis==='down'&&e.pointerType==='mouse'&&dy>3){
      const target=$('.hero')
      pan={id:e.pointerId,y:grab.y,start:0}
      target.setPointerCapture(e.pointerId)
    }
  })
  planet.addEventListener('lostpointercapture',()=>grab=null)
  planet.addEventListener('keydown',e=>{
    const n={ArrowLeft:-5,ArrowRight:5,ArrowDown:-5,ArrowUp:5,Home:-rotationGoal,End:179-rotationGoal}[e.key]
    if(n!==undefined){e.preventDefault();e.stopPropagation();spinTo(rotationGoal+n)}
  })
  const venues=[
    ['counseling_room','在兩張書桌前，可以分別記錄高一興趣量表和高三學系探索量表的結果。登入後儲存草稿，之後能把已完成的紀錄用於選校推薦。','有興趣量表結果，就從左邊的書桌開始。沒有也能先到選校研究所自選學類。'],
    ['admissions_room','整理已經拿到的成績，查看不同入學管道的校系資料。你可以在一般大學、特殊招生和 APCS 等入口之間探索。','新增一筆成績，或選用已有的紀錄。歷年門檻只供參考，無法預測錄取機率。'],
    ['recommendation_room','在星圖羅盤室挑選感興趣的學類，也可以帶入已經記錄的量表結果。選一個校系看推薦依據，再把想多了解的選項收藏起來。','登入後先試著選兩個感興趣的校系，加入比較，找出它們的差異。最多可以同時比較三個。'],
    ['university_hall','從北部、中部、南部、東部或離島展區出發，找一所你想認識的大學。每個展位都有校園縮景和學校介紹。','走近展位看交通、校園風氣和周邊生活。若每天都到這裡上課，你會住校還是通勤？'],
    ['discussion_garden','到交流花園走走，從大學、科系、未來就業、高中生發問和校園討論等主題，了解學生在意的事。','想像自己已經入學。你最想先問學長姐修課、住宿，還是社團生活？'],
    ['training_room','走到單字王練習英文，或到圍棋電腦前試試看。想休息一下，也能坐下讀書、欣賞畫作。','先走近中央的單字王裝置，依照遊戲內的互動提示開始挑戰。']
  ]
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
      '<article class="room demo"><div class="clip"><video playsinline muted preload="none" poster="media/'+id+'.webp" aria-label="'+name+skill+'實機示範" data-src="media/'+id+'.mp4"></video><button class="start-clip" aria-label="播放'+skill+'">'+icon('play')+'</button></div>'+
      '<div><h3>'+name+'的'+skill+'</h3><p>'+how+'</p><p class="fine">選擇角色後，點影片上的播放鍵觀看實機示範。</p></div></article>'
  }
  let room=0,group=0,opener=null,panelMode=''
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
  function tabRow(items,attr,current){
    return items.map((text,i)=>'<button data-'+attr+'="'+i+'" aria-pressed="'+(i===current)+'">'+text+'</button>').join('')
  }
  function roomView(){
    const [photo,what,action]=venues[room]
    return '<div class="rooms tabs">'+tabRow(names,'room',room)+'</div>'+
      '<article class="room"><img src="media/'+photo+'.webp" alt="小焰龍走進'+names[room]+'" width="1440" height="810" data-source="client" data-kind="product">'+
      '<div><h3>'+names[room]+'</h3><p>'+what+'</p><p>'+action+'</p>'+
      (room===3?'<button class="secondary" id="inside">查看展區內部</button>':
      '<button class="secondary" data-open="study">探索 18 個學群</button>')+'</div></article>'
  }
  function studyView(){
    const data=window.studyGroups,item=data[group]
    return '<div class="study"><div class="tabs subjects" aria-label="選擇學群">'+
      tabRow(data.map(g=>g.name),'subject',group)+'</div>'+
      '<article class="reflection" aria-live="polite"><div class="signal">'+icon('gem')+'</div><h3>'+item.name+
      '</h3><p class="question">'+item.question+'</p><p>'+topics[group]+'</p><h4>相關科系舉例</h4><p class="examples">'+
      item.majors.join('、')+'</p><button class="secondary" data-room="2">看看怎麼選校</button></article></div>'
  }
  function openPanel(mode,index){
    const first=!panel.open
    if(first){pause();opener=document.activeElement}
    if(mode==='venues'&&index!=null)room=index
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
        labels.map((label,i)=>'<button data-jump="'+i+'" '+(active===i?'aria-current="location"':'')+'>'+label+'</button>').join('')+
        '</nav><nav class="compact" aria-label="遊戲內容"><h3>深入探索</h3><button data-open="venues">六大場館</button><button data-open="study">18 個學群</button><button data-open="powers">遇見角色</button><button data-open="help">新手指南</button>'+
        (document.fullscreenEnabled?'<button class="fullscreen">'+(document.fullscreenElement?'退出全螢幕':'全螢幕')+'</button>':'')+
        '<a href="https://shsh-tw.github.io/proj-13/" target="_blank" rel="noopener">進入遊戲</a></nav></div>'
    }
    body.innerHTML=markup[mode]()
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
      clip.controls=true;el.hidden=true;clip.src=clip.dataset.src
      clip.play().catch(()=>{if(!clip.isConnected)return;el.hidden=false;clip.controls=false;body.querySelector('.fine').textContent='影片無法播放，請確認展示檔案已完整解壓縮。'})
    }
    else if('study' in d){
      line.textContent=d.study==='1'?'想知道橋能承受多大的重量？土木工程系就在研究這件事。':'想讓人願意在岸邊多走一會兒？去景觀學系看看吧。'
      group=+d.study
      const reply=answer.querySelector('h2')
      reply.textContent=group===1?'一輛車駛上橋，重量怎麼傳到橋墩？這是工程學群會追問的事。':'坐在哪裡能看見海，又能躲開西曬？這是建築設計學群會想的事。'
      bridge.hidden=true;answer.hidden=false
      reply.focus({preventScroll:true})
    }else if(el.id==='rethink'){
      clearChoice()
      bridge.querySelector('button').focus({preventScroll:true})
    }
    else if('open' in d)openPanel(d.open)
    else if('dismiss' in d)panel.close()
    else if('room' in d)openPanel('venues',+d.room)
    else if('subject' in d)openPanel('study',+d.subject)
    else if(el.id==='inside'){
      const img=$('.room img'),inside=img.src.includes('university_gallery')
      img.src='media/'+(inside?'university_hall':'university_gallery')+'.webp'
      img.alt=inside?'大學展覽館入口':'北部大學的校園縮景展位'
      el.textContent=inside?'查看展區內部':'返回展覽館入口'
    }else if(el.classList.contains('audio'))toggleSound()
    else if(el.classList.contains('fullscreen'))full()
    else if(el.target==='_blank'){pause();music.pause()}
  })
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||panel.open)return
    if(e.code==='Space'&&e.target.closest('button,a'))return
    const fn={ArrowRight:()=>step(1),ArrowLeft:()=>step(-1),ArrowDown:()=>step(1),ArrowUp:()=>step(-1),PageDown:()=>step(1),PageUp:()=>step(-1),Home:()=>go(0),End:()=>go(5),Space:()=>step(e.shiftKey?-1:1),KeyF:full,Escape:pause}[e.code]
    if(fn){e.preventDefault();if(!e.repeat)fn()}
  })
  history.scrollRestoration='manual'
  measure();paint(0);syncScroll()
  if(!navigator.connection?.saveData)warm()

})()

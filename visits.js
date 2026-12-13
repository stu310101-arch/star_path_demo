// Each still belongs to one real, user-selectable part of the visit.
// Captions identify native interfaces, the embedded query client and sample-only data.
window.makeVisits = function(names){
  const shot=(file,label,caption,note='')=>({src:'media/atlas/'+file+'.webp',label,caption,note})
  const main=(file,label,caption)=>({src:'media/'+file+'.webp',label,caption})
  const outside=(n,time,label,caption)=>shot('area-'+n+'-'+time,label,caption)
  const regions=['湖畔','海港','陶藝街','學院','林園','濕地']
  const architecture=[
    '抬頭看圓頂下的鐘面，十二道刻度圍成一圈。柱廊下方就是興趣輔導室的入口。',
    '紅白燈塔旁掛著信號旗。沿著岩岸看過去，就能認出港口的落點分析所。',
    '瓶形磚窯、紅磚牆與青綠色拱廊，是陶藝街上的選校研究所。',
    '在針葉林旁找尖塔。兩塔間的玫瑰窗用黃銅輻條分隔三種顏色的玻璃。',
    '循著秋色走進木造迴廊，穿過一排植栽，就會來到交流花園。',
    '蘆葦和水槽旁的水車有二十四片槳板。沿著回水管找過去，就是練功區。'
  ]
  const games=[
    ['池塘釣魚',0,'點魚拋竿，等驚嘆號出現再收線。釣到三條魚就過關。'],
    ['湖畔投環場',0,'準星移到木鴨上時點一下。用手上的六個環套中三隻木鴨。'],
    ['航道領航',1,'左右拖曳掌舵，閃開礁石與河岸，穿過至少六道浮標。'],
    ['港口疊貨場',1,'等吊箱和下層貨櫃對齊再點一下。試著把貨櫃疊到七層，落空三次就結束。'],
    ['彩釉配對',2,'翻開兩塊彩釉，記住花色和位置。在機會用完前找出六對。'],
    ['星圖記憶',3,'記住星光閃爍的順序，燈暗後依序點亮。每輪多一顆星，共三輪。'],
    ['鼴鼠快打',4,'點冒頭的鼴鼠，累積十分。看清楚再下手，打到紅菇會扣分。'],
    ['林間接果園',4,'左右移動果籃，接住水果累積十二分。小心別讓松果掉進來。'],
    ['水道連線',5,'轉動水管，把左側水源接到右側的蓮池。留意剩下的旋轉次數。'],
    ['風帆競速台',5,'拖曳金色帆標追著綠色風帶跑，讓白帆比紅帆早一步過終點。']
  ]
  const sample='離線操作示例。校名與推薦內容為虛構，未使用個人成績。'
  const history='使用遊戲內建範例成績。歷年回測僅供參考，實際結果以當年度官方公告為準。'
  const rooms=[
    {
      image:'counseling_room',title:'量表做完了，那一串分數能做什麼？',
      text:[
        '進入暖窗書房，兩張書桌分別對應高一興趣量表和高三學系探索量表。把手邊已有的結果拿出來，坐下和輔導員一題一題整理。',
        '高一記下六種興趣傾向，高三可以整理 33 項知識興趣與學群適配度。登入後能留存草稿，填完再從「我的紀錄」選一份帶去選校。',
        '還沒做過量表也能逛。直接到選校研究所，自選一兩個好奇的學類，就能開始。'
      ],
      shots:[
        shot('interest','選擇量表','選擇手邊的量表，從高一的六種興趣或高三的學系探索開始。','空白量表介面'),
        shot('riasec','高一興趣','第一題問「你的『實用型 R』是幾分？」照量表逐項輸入，接著再看其餘五型。','空白量表介面'),
        shot('fit','高三學群','在「最適合的學群與學類」對話裡，依自己的量表結果選取學群。','空白量表介面')
      ]
    },
    {
      image:'admissions_room',title:'手上只有模擬考成績，也能試嗎？',
      text:[
        '到「我的成績」選一筆模擬考紀錄，或在一般大學工作台試用範例。先選學年度、填入級分，再決定要用類組或十八學群挑科系。',
        '這裡沿著橋上的問題，勾選工程學群和土木工程學系。回測會列出符合條件的校系，再對照該年度學測檢定與倍率篩選門檻。',
        '有程式檢測成績，可以再到 APCS 工作桌。想找獨立招生管道，請到特殊招生桌查閱。'
      ],
      shots:[
        shot('general','工作桌','走近「一般大學」工作桌按 E，或點互動按鈕，進入學測工作台。'),
        shot('sample','填入級分','點「帶入範例」就能練習查詢。英聽和 APCS 成績有各自的欄位。',history),
        shot('filters','篩選學群','在 115 學年度選「依十八學群篩選」，勾選工程學群，再從清單選土木工程學系。',history),
        shot('results','回測結果','範例找到 10 筆校系，其中 8 筆達到該年度的學測門檻。還要查看各系的特殊檢定與其他資格。',history),
        shot('apcs','APCS','想查採計程式檢測的校系，到 APCS 桌看觀念題和實作題的要求。'),
        shot('special','特殊招生','一般大學申請入學以外的管道，從這裡查詢各校獨立招生資訊。'),
        shot('scores','我的成績','登入後可以儲存不同次的模擬考與練習紀錄，之後再帶入比較。')
      ]
    },
    {
      image:'recommendation_room',title:'土木和景觀，我都喜歡怎麼辦？',
      text:[
        '橋面的受力、河岸的風景可能同樣吸引你。走進星圖羅盤室，把土木工程放進優先探索，再把景觀設計列為也想看看。',
        '可以帶入完成的量表，或自選學類、勾「暫不帶成績」。等有了成績，還能在興趣較重、均衡和成績較重之間切換，看順序為什麼會變。',
        '打開推薦理由，把最想了解的校系加入比較。一次最多並排三個，從興趣、歷年門檻一路看到校園生活。'
      ],
      shots:[
        shot('choice','推薦依據','先決定想探索的學類和優先順序。沒有分數時也能從興趣開始。',sample),
        shot('schools','校系推薦','搜尋校系，從結果裡找出推薦依據，再挑出值得多看一眼的選項。',sample),
        shot('compare','並排比較','同時攤開兩個校系，讀完兩邊的理由，再想想最想去的是哪個校園。',sample)
      ]
    },
    {
      image:'university_hall',title:'如果每天來這裡上課呢？',
      text:[
        '在展覽館按 M 打開導覽地圖。除了完整校名，也可以輸入簡稱、校區或學校特色，再直接前往展位。',
        '試著走近國立臺灣大學的展位，拖曳與縮放校園縮景，看看建築怎麼排列。接著翻開校園印象，從交通、美食和校風想像上課的一天。',
        '按 J 開啟收藏手冊，留下想再訪的學校。下次比較時，可以多問自己一句，這樣的通勤和生活我喜歡嗎？'
      ],
      shots:[
        shot('directory','導覽地圖','館內有 138 個探索條目。從搜尋結果選一個展位，直接前往想看的校園。'),
        main('university_gallery','北部展區','沿著展位間的走道，找校名牌和桌上的校園縮景。'),
        shot('model','縮景近觀','國立臺灣大學的藝術化校園縮景。旋轉視角、拉近模型，觀察建築和綠地。'),
        shot('campus','校園印象','從學校介紹切換到校風、交通或生活情報，把看校園時的疑問一個個釐清。')
      ]
    },
    {
      image:'discussion_garden',title:'讀景觀設計，會常常去戶外嗎？',
      text:[
        '有些疑問，讀完校系介紹還是會想問人。交流花園分成大學、科系、未來就業、高中生發問和校園討論五個區域。',
        '先選一個主題，靠近留言裝置按 E 或點互動。登入後可以在空白裝置寫下問題，也能打開已有話題閱讀和回覆。',
        '試著把「這個系好嗎」換成「第一次做基地調查，要在現場觀察哪些事？」把問題問得更具體，也更容易聽到實際經驗。'
      ],
      shots:[
        shot('garden','五區導覽','從中央廣場出發，依照想聊的主題走向不同區域。'),
        shot('blank','發問入口','在高中生發問區找到空白裝置，互動後可以開始留言。這裡展示的是進入留言頁前的提示。'),
        shot('reply','閱讀與回覆','科系交流區的裝置已經有一則提問，可以從這裡開啟話題。','本機示範留言，未公開送出。')
      ]
    },
    {
      image:'training_room',title:'背幾個單字，還是先下一盤棋？',
      text:[
        '走進濕地工坊，中央藍色裝置就是星途單字王。靠近它按 E 或點互動，登入並完成身分設定後就能開始練習。',
        '想換個節奏，走到 1 號圍棋電腦的椅子前，按 E 坐下，再按 F 或 Enter 進入圍棋。離開對局後會回到座位。',
        '也可以抬頭看看牆上的畫。走近梵谷的《星夜》，開啟賞畫介面，近看天空裡的筆觸。'
      ],
      shots:[
        shot('wordking','單字王','靠近裝置會出現互動提示。登入並完成身分設定後，才能開始挑戰。','單字王入口'),
        shot('goseat','圍棋座位','找到 1 號電腦，先坐下再按 F 或 Enter。進入對弈需要登入並完成身分設定。','圍棋入口'),
        shot('starry','欣賞畫作','開啟梵谷 1889 年的《星夜》，在畫作和解說之間停留一下。')
      ]
    }
  ]
  rooms.forEach((r,i)=>{
    r.name=names[i]
    r.shots.push(main(r.image,'館內全景',names[i]+'的入口視角。'+r.text[0].split('。')[0]+'。'), outside(i,0,'街區地標',architecture[i]))
  })

  // A visit always keeps one facade and one room. No links to another district.
  const voyages=rooms.map((room,i)=>{
    const detail=room.shots.slice(0,-2)
    const entries=[{...room.shots.at(-2),label:room.title,caption:room.text[0]}]
    detail.forEach((s,j)=>{
      const explanation=j===0?room.text[1]:j===detail.length-1?room.text[2]:''
      entries.push({...s,more:explanation})
    })
    const sub=games.map(([name,area,rules],idx)=>({name,area,rules,idx})).filter(g=>g.area===i)
    sub.forEach(({name,rules,idx})=>{
      entries.push({...shot('play-'+idx,name,rules),back:'media/atlas/court-'+idx+'.webp',more:'離館後，打開地圖搜尋「'+name+'」。靠近攤位按 E，再按空白鍵或點「開始挑戰」。',street:true})
    })
    const dusk=outside(i,3,regions[i]+'的建築細節',architecture[i])
    entries.push({...dusk,wide:true})
    return {name:room.name,area:regions[i],entries}
  })
  voyages.push({name:'星灣號',area:'跨海航線',entries:[
    shot('ship-2','在碼頭等一艘船','六座港口之間都有航線。到碼頭呼叫客輪，沿棧橋走到末端，互動就能登上星灣號。'),
    shot('ship-4','把船開到另一座島','登船後從「自動駕駛」選一座目的港，或按 H 自己掌舵。靠近岸邊可以按 F 輔助靠岸，再從船尾右側下船。'),
    shot('ship-5','等一座橋升起來','十二座跨區橋都能升降。客輪接近時，橋會等行人與公車離開才升起。等船駛過，橋面再降回原位。')
  ]})
  return voyages
}

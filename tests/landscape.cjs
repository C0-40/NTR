const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,"..");
const server=http.createServer((request,response)=>{
  try{
    const filename=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
    if(!path.resolve(root,filename).startsWith(root+path.sep))return response.writeHead(404).end();
    response.setHeader('Content-Type',filename.endsWith('.png')?'image/png':'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root,filename)));
  }catch{response.writeHead(404);response.end()}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try {
    const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});p.setDefaultTimeout(10000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const url='http://127.0.0.1:'+server.address().port+'/xiaoying-tongju-riji.html?test=1';
    const wide=()=>p.evaluate(()=>document.documentElement.hasAttribute('data-wide'));
    const mode=choice=>p.locator('#displayMode').selectOption(choice);
    const closeSettings=()=>p.locator('#gameSettings .settingsClose').click();
    async function visibleControls(css){
      const problems=await p.evaluate(css=>{
        const nodes=[...document.querySelectorAll(css)];
        if(!nodes.length)return [css];
        return nodes.filter(e=>{
          const r=e.getBoundingClientRect();
          return r.width<=0||r.height<=0||r.left<0||r.top<0||r.right>innerWidth+.1||r.bottom>innerHeight+.1||
            !e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }).map(e=>e.id||e.className||e.textContent);
      },css);
      assert.deepEqual(problems,[],css+' should be on screen and clickable');
    }
    async function resize(width,height,expected){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
      assert.equal(await wide(),expected);
    }
    await p.goto(url);
    assert(await wide());
    await p.locator('#titleSettings').click();
    await mode('portrait');
    await closeSettings();
    await p.reload();
    assert.equal(await wide(),false);
    await p.locator('#titleSettings').click();
    if(await p.evaluate(()=>document.fullscreenEnabled)){
      await p.locator('#displayFull').click();
      await p.waitForFunction(()=>!!document.fullscreenElement);
      await p.locator('#displayFull').click();
      await p.waitForFunction(()=>!document.fullscreenElement);
    }
    await mode('auto');
    await closeSettings();
    await p.clock.install();
    await p.clock.pauseAt(new Date(Date.now()+1000));
    await require("./open-with-greetings.cjs")(p,url);
    async function fixture(aff=78){await p.evaluate(aff=>{
    cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
    document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));
    $('gameUI').inert=false;S=def();Object.assign(S,{day:24,uncleStep:6,uncleStarted:true,m:30,unease:35,aff,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
    S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));S.memSeen=MEMORIES.map(x=>x[0]);S.memPending=[];tab='';mq=[];busy=backLock=mbLock=dayLock=0;
      S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
    Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();
    },aff)}
    await fixture();
    await p.clock.runFor(1200);
    // P8. Check the smallest desktop, 4:3, 16:10, 16:9, ultrawide and a short window.
    const desktops=[[960,540],[1024,768],[1280,800],[1920,1080],[2560,1440],[2560,1080],[1536,560],[1366,768]];
    for(const [width,height] of [[959,540],[960,539],[1024,800]])await resize(width,height,false);
    for(const [w,h] of desktops){
      await resize(w,h,true);
      const frame=await p.locator('#gameUI .gameFrame').boundingBox();
      const scale=Math.min(w/1920,h/1080);
      assert(Math.abs(frame.width-1920*scale)<1&&Math.abs(frame.height-1080*scale)<1);
      assert(Math.abs(frame.x*2+frame.width-w)<1&&Math.abs(frame.y*2+frame.height-h)<1);
      const date=await p.locator('#dayClock').boundingBox();
      assert(Math.abs(date.x+date.width/2-w/2)<1);
      await visibleControls('#settingsBtn,#dlg,.dock button:nth-child(-n+3)');
      assert(await p.locator('#dlg').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
    }
    await p.locator('#settingsBtn').click();
    await mode('portrait');
    assert.equal(await wide(),false);
    await mode('wide');
    await closeSettings();
    await resize(900,600,true);
    await p.locator('#settingsBtn').click();
    await mode('auto');
    await closeSettings();
    await resize(390,844,false);
    await resize(1280,720,true);
    assert.deepEqual(await p.evaluate(()=>[S.day,S.aff,S.m]),[24,78,30]);
    await p.locator('.dock button').first().click();
    assert(await p.locator('#pane').isVisible());
    await p.evaluate(()=>closePane());
    // Scene controls remain on the same reading baseline across the three players.
    async function checkStage(skip,dialogue){
      await visibleControls(skip+','+dialogue);
      const next=await p.locator(dialogue).boundingBox(),button=await p.locator(skip).boundingBox();
      const {width,height}=p.viewportSize();
      assert(button.x>width*.75&&button.height>=44&&button.y+button.height<next.y);
      assert(Math.abs(next.x+next.width/2-width/2)<1&&next.width>width*.65);
      assert(next.y>height*.57&&next.height>height*.17);
    }
    await p.evaluate(()=>startCohabEvent(30));
    await p.locator('#cohabOfferPlay').click();
    await checkStage('#cohabSkip','#cohabDialogue');
    await p.locator('#cohabDialogue').click();
    assert.equal(await p.evaluate(()=>S.cohabScene.index),1);
    await resize(390,844,false);
    assert.equal((await p.locator('#cohabDialogue').boundingBox()).height,104);
    await resize(960,540,true);
    await checkStage('#cohabSkip','#cohabDialogue');
    assert.equal(await p.evaluate(()=>S.cohabScene.index),1);
    await p.locator('#cohabSkip').click();
    await p.clock.runFor(1200);
    await fixture();
    await p.evaluate(()=>showMemoryReading(20,'replay'));
    await checkStage('#memoryStageSkip','#memoryStageNext');
    await p.locator('#memoryStageNext').click();
    assert.equal(await p.evaluate(()=>S.memoryReading.index),1);
    for(const [width,height] of [[1280,800],[1920,1080]]){
      await resize(width,height,true);
      await checkStage('#memoryStageSkip','#memoryStageNext');
      const poses=await p.evaluate(()=>[0,8,15].map(index=>{
        S.memoryReading.index=index;paintMemoryStage();
        const stage=$('memoryStage'),edge=$('memoryStageNext').getBoundingClientRect().top;
        const actors=[...stage.querySelectorAll('.memoryChild')].filter(img=>{
          const style=getComputedStyle(img);
          return style.display!=='none'&&Number(style.opacity)>0;
        });
        return [stage.dataset.group,actors.length,
          getComputedStyle(stage.querySelector('.memoryChildAlu')).transform.startsWith('matrix(-1'),
          actors.every(img=>{
            const r=img.getBoundingClientRect(),fraction=(edge-r.top)/r.height;
            return fraction>.36&&fraction<.48;
          })];
      }));
      assert.deepEqual(poses,[['class',3,false,true],['class',4,true,true],['',2,false,true]]);
    }
    await resize(390,844,false);
    await resize(1280,720,true);
    assert.equal(await p.evaluate(()=>S.memoryReading.index),15);
    await p.locator('#memoryStageSkip').click();
    await p.clock.runFor(1200);
    await fixture();
    await p.evaluate(()=>showNstoryScene(nstoryById(1),S.nstory.active={id:1,kind:'home',index:0}));
    await checkStage('#nstorySkip','#cohabDialogue');
    await p.locator('#cohabDialogue').click();
    await resize(390,844,false);
    await resize(1280,720,true);
    assert.equal(await p.evaluate(()=>S.nstory.active.index),1);
    await p.locator('#nstorySkip').click();
    await p.clock.runFor(1200);
    await fixture();
    await p.evaluate(()=>{
      S.uncleStep=10;S.stormStay={phase:'night',nightShown:false};render();
      const rain=nstoryById(100),index=nstoryTurns(rain).findIndex(t=>t.message);
      showNstoryScene(rain,S.nstory.active={id:100,kind:'night',index});
    });
    await checkStage('#nstorySkip','#cohabDialogue');
    assert.equal(await p.locator('#cohabSpeaker').innerText(),'小紅的訊息');
    assert(await p.locator('#cohabText').evaluate(e=>e.scrollHeight<=e.clientHeight+1));
    await p.locator('#nstorySkip').click();
    await p.clock.runFor(1200);
    assert(await p.evaluate(()=>S.stormStay.nightShown&&!S.nstory.active));
    console.log('PASS landscape diary, childhood groups and staging, chapter and storm controls, reading continuity');
    await fixture();
    await resize(960,540,true);
    await fixture(100);
    await p.clock.runFor(1200);
    await p.locator('#settingsBtn').click();
    await visibleControls('#displayMode,#saveMenuButton,#ambientVolume');
    await p.locator('#saveMenuButton').click();
    assert.equal(await p.locator('#saveSlots .saveSlot').count(),7);
    await visibleControls('#saveMenuClose,#saveSlots .saveSlotActions button:not([hidden])');
    await p.locator('#saveMenuClose').click();
    await closeSettings();
    await p.locator('.dock button').first().click();
    const actions=p.locator('#pane [data-home-act]');
    await visibleControls('#pane [data-home-act]');
    const rows=await actions.evaluateAll(nodes=>nodes.map(n=>Math.round(n.getBoundingClientRect().top)));
    assert.equal(rows.length,6);
    assert.deepEqual(rows,[rows[0],rows[0],rows[0],rows[3],rows[3],rows[3]]);
    assert(rows[3]>rows[0]);
    await p.locator('[data-home-act=hair]').click();
    await visibleControls('#homeQte .qte-key,#homeQte .qte-close');
    assert.equal(await p.locator('.qte-step').count(),8);
    const seq=()=>p.evaluate(()=>homeDirectionQte.run.sequence);
    const before=await seq();
    await p.locator('.qte-key[data-dir='+before[0]+']').click();
    await resize(390,844,false);
    await resize(1280,720,true);
    assert.deepEqual(await seq(),before);
    assert.equal(await p.evaluate(()=>homeDirectionQte.run.index),1);
    await p.locator('.qte-close').click();
    await p.evaluate(()=>{closePane();S.cards={version:2,flowers:3,black:4,bonus:0}});
    await resize(960,540,true);
    await p.locator('.dock [data-t="go"]').click();
    const cards=p.locator('#outingCards'),action=a=>cards.locator('[data-action="'+a+'"]');
    await action('pick1').click();
    await p.clock.runFor(800);
    assert.equal(await cards.locator('.tray .face').count(),6);
    const hand=await cards.locator('.card').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
    assert.equal(hand.length,4);
    assert(hand.every((r,i)=>!i||r.x>=hand[i-1].right));
    for(const selector of ['.tray','.info']){
      const r=await cards.locator(selector).boundingBox();
      assert(r.y+r.height<=Math.min(...hand.map(c=>c.y)));
    }
    await resize(390,844,false);
    await resize(1280,720,true);
    assert.equal(await action('pick1').getAttribute('aria-pressed'),'true');
    await action('offer').click();
    const dice=await cards.boundingBox();
    assert(dice.x>1280*.6 && dice.x+dice.width<=1280);
    await cards.locator('.stage').press('Enter');
    await p.clock.runFor(2300);
    assert(await cards.isHidden());
    await p.locator('#dlg').click();
    await p.clock.runFor(1500);
    assert.equal(await p.evaluate(()=>S.trip.id),1);
    console.log('PASS landscape settings, seven save slots, interactive grid, QTE and card continuity, dice and departure');
    await fixture();
    await p.evaluate(()=>{goNow(3);S.trip.clock={now:1050,arrival:1160};paintRoomTrip()});
    await p.clock.runFor(1600);
    await visibleControls('#roomContact,#roomClean,#roomBathroom,#navChat,#roomSurprise,#roomNap');
    const card=p.locator('#tripInspect');
    const initial=await card.boundingBox();
    await p.locator("#roomSurprise").click();
    await visibleControls("#surprisePanel .giftActions button");
    await p.locator("#giftBack").click();
    await p.locator('#roomClean').click();
    await visibleControls('#cleaningChoices button');
    assert.deepEqual(await card.boundingBox(),initial);
    await p.evaluate(()=>closeOutingCleaningWindow());
    await resize(390,844,false);
    await resize(1280,720,true);
    assert.equal(await p.locator('#roomTripClock').textContent(),'17:30');
    await p.locator('#roomNap').click();
    assert((await p.locator('#outingNapQte').boundingBox()).x>=initial.x+initial.width);
    await p.evaluate(()=>$('outingNapQte').close());
    await p.locator('#roomBathroom').click();
    await p.clock.runFor(500);
    const actionPanel=p.locator('#roomActionDialogue');
    const readingState=()=>p.evaluate(()=>[S.trip.clock.now,roomActionReading.index,$('roomActionText').textContent]);
    const firstAction=await readingState();
    assert.equal(firstAction[0],1065);
    assert.equal(firstAction[1],0);
    for(const [w,h] of desktops){
      await resize(w,h,true);
      await visibleControls('#roomActionDialogue');
      const plaque=await card.boundingBox(),panel=await actionPanel.boundingBox();
      const dock=await p.locator('#roomBathroom').boundingBox();
      assert(plaque.y+plaque.height<panel.y&&panel.x+panel.width<dock.x&&panel.y+panel.height<=h);
      assert(await p.locator('#roomActionText').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
      assert((await p.locator('#roomActionNext').boundingBox()).height>=18);
    }
    assert.deepEqual(await readingState(),firstAction);
    await actionPanel.press('Enter');
    const secondAction=await readingState();
    assert.equal(secondAction[1],1);
    await resize(390,844,false);
    assert.deepEqual(await readingState(),secondAction);
    await resize(1280,720,true);
    for(let i=0;i<8&&await actionPanel.isVisible();i++){
      await actionPanel.click();
      await p.clock.runFor(250);
    }
    assert(await actionPanel.isHidden());
    assert.equal(await p.evaluate(()=>S.trip.clock.now),1065);
    console.log('PASS desktop aspect ratios, letterboxing, layout thresholds and one action charge across reading and resize');
    // P7. The index stays fixed while the selected notebook page scrolls.
    await fixture(48);
    await resize(960,540,true);
    await p.evaluate(()=>{
      Object.assign(S,{day:10,seen:[30,40],memSeen:[20,35],cleaningFound:['hair-tie','lip-balm']});
      render();
    });
    await p.locator('#navStory').click();
    const book=p.locator('#notebook'),tabs=book.locator('nav button');
    for(let i=0;i<4;i++){
      await tabs.nth(i).click();
      await visibleControls('#notebook nav button,#notebook [data-close]');
      assert(await book.evaluate(el=>{
        const page=el.querySelector('article'),index=el.querySelector('nav');
        return index.getBoundingClientRect().right<=page.getBoundingClientRect().left+1&&page.scrollWidth===page.clientWidth;
      }));
      if(i>0)assert(await book.locator('article').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
    }
    await book.locator('[data-object="hair-tie"]').click();
    await visibleControls('#notebook .object button');
    await resize(390,844,false);
    assert.match(await book.innerText(),/沙發旁/);
    await resize(1366,768,true);
    await book.locator('.object button').click();
    assert.equal(await book.locator('.seal').count(),7);
    await book.locator('[data-close]').click();

    // No rewards, a locked fragment with a full recap, and an early departure.
    await resize(960,540,true);
    const summaryFits=()=>p.locator('.daySummary-card').evaluate(el=>el.scrollHeight===el.clientHeight&&el.scrollWidth===el.clientWidth);
    await fixture();
    await p.evaluate(()=>showDaySummary(false,{aff:0,uncle:0}));
    await visibleControls('#daySummaryContinue');
    assert(await summaryFits());
    assert(await p.locator('#daySummaryKicker').isHidden());
    await p.evaluate(()=>hideDaySummary());
    await fixture(60);
    await p.evaluate(()=>{
      Object.assign(S,{day:14,uncleStep:4,unease:1,uneaseIntroduced:true});
      const night=makeNightFragment({id:0},{thought:"test"},uncleArcByStep(4));
      S.dEv=[{id:0,night,bloom:{met:false,payout:{count:5,aff:8,extra:true}}}];
      S.sleepRun={day:S.day,phase:'ready',queued:[]};
      showDaySummary(false,{aff:6,uncle:5});
    });
    assert(await p.locator('#daySummaryUnease').isVisible());
    assert(await summaryFits());
    await visibleControls('#daySummaryContinue');
    await p.evaluate(()=>hideDaySummary());
    await fixture();
    await p.evaluate(()=>{
      S.day=38;S.uncleStep=10;S.trip=makeOutingTrip(0,false);S.trip.leftEarly=true;S.outToday=true;
      S.trip.morningIntro="call";render(false);resumeMorningOuting();
    });
    const cue=p.locator('#morningCue'),speech=await cue.boundingBox();
    assert(speech.width>650&&speech.y+speech.height<=540);
    assert(await cue.locator('b').isVisible());
    await p.evaluate(()=>{S.trip.morningIntro="notice";resumeMorningOuting()});
    assert.deepEqual(await cue.boundingBox(),speech);
    assert(await cue.locator('b').isHidden());
    assert(await p.locator('#tripInspect').isHidden());
    await fixture(60);
    await p.evaluate(()=>{
      Object.assign(S,{day:14,uncleStep:4,unease:50,uneaseIntroduced:true});
      const night=makeNightFragment({id:0},{thought:"test"},uncleArcByStep(4));
      S.dEv=[{id:0,night,bloom:{met:true,lost:4}}];
      S.sleepRun={day:S.day,phase:'ready',queued:[]};
      showDaySummary(false,{aff:6,uncle:5});
    });
    await visibleControls('#daySummaryContinue');
    assert(await summaryFits());
    await p.locator('#daySummaryContinue').click();
    await p.clock.runFor(200);
    for(const [w,h,isWide] of [[960,540,true],[390,844,false],[1280,800,true]]){
      await resize(w,h,isWide);
      await visibleControls('#nightEnter,#nightContinue');
      if(isWide){
        const door=await p.locator('.peekDoor').boundingBox(),enter=await p.locator('#nightEnter').boundingBox();
        assert(door.x+door.width<enter.x&&enter.height>=44);
        assert(enter.y+enter.height<(await p.locator('#nightContinue').boundingBox()).y);
      }
    }
    const sheet=await p.locator('#nightSheet').boundingBox();
    await p.locator('#nightEnter').click();
    await p.clock.runFor(2200);
    assert.deepEqual(await p.locator('#nightSheet').boundingBox(),sheet);
    assert(await p.evaluate(()=>nightReading()&&S.day===14));
    await p.locator('#nightContinue').click();
    await p.clock.runFor(100);
    assert(await p.locator('#dayFade.on .dayCalendar').isVisible());
    await p.clock.runFor(1500);
    assert.equal(await p.evaluate(()=>S.day),15);
    await resize(1280,720,true);
    console.log('PASS landscape notebook, discovery, summary, doorway, fragment and single calendar advance');
    await fixture();
    async function open(step){
      await p.evaluate((step)=>{
        cancelScenePresentation();resetMomReading();mq=[];busy=backLock=mbLock=dayLock=0;
        S=def();Object.assign(S,{day:14,momIntroSeen:true,uncleStep:step||4,unease:50});
        S.nstory.read[1]=true;
        const night=makeNightFragment({id:0},{thought:"test"},step?uncleArcByStep(step):null);
        S.dEv=[{id:0,night}];
        S.sleepRun={day:S.day,phase:"ready",nightReading:true,queued:[]};
        S.pendingDayEnd={day:S.day,phase:"night-peek",queued:[]};
        save();showNightPeek();
      },step);
    }
    await open(4);
    await p.clock.runFor(1600);
    await visibleControls('#nightContinue,#nightVoice,.privateThoughtChoices button');
    const windowBox=await p.locator('#nightWindow').boundingBox();
    assert(windowBox.width>900 && windowBox.height===720);
    const line=p.locator('#nightLine'),first=await line.innerText();
    await p.locator('#nightVoice').click();
    const second=await line.innerText();
    assert.notEqual(first,second);
    await p.locator('[data-thought-topic=alu]').click();
    await resize(390,844,false);
    assert(await p.locator('#privateThoughtView').isVisible());
    await resize(1600,900,true);
    assert.equal(await line.innerText(),second);
    await visibleControls('#privateThoughtBack,#nightContinue');
    await p.locator('#privateThoughtBack').click();
    await open(0);
    assert(await p.locator('#nightOther').isHidden());
    // Start on the title with an existing save. Exercise both the smallest desktop and a wider laptop.
    await resize(960,540,true);
    await p.goto(url+'&menu=1');
    await visibleControls('#titleScreen nav button:not([hidden]),.title-credits');
    const box=selector=>p.locator(selector).boundingBox();
    const menu=await box('#titleScreen nav'),portrait=await box('.title-hero');
    assert(menu.x+menu.width<portrait.x+portrait.width*.2);
    await p.locator('#titleStart').click();
    await p.locator('#titleConfirmStart').click();
    await visibleControls('#playerName,#nameStart,#nameBack');
    await p.locator('#nameStart').click();
    await p.evaluate(()=>setOpeningPhase('notice'));
    assert(await p.locator('#titleScreen').isHidden());
    await visibleControls('#momOpen');
    await p.locator('#momOpen').click();
    await p.evaluate(()=>{S.opening.messageIndex=2;resumeOpening()});
    assert.equal(await p.locator('#momBubbles .msgBubble:not([hidden])').count(),3);
    assert(await p.locator('#momBubbles').evaluate(e=>e.scrollHeight<=e.clientHeight+1));
    const sender=await box('#momPhone .chromeTitle');
    assert(sender.x+sender.width<=(await box('#momBubbles')).x);
    await resize(390,844,false);
    await resize(1366,768,true);
    assert.equal(await p.evaluate(()=>S.opening.messageIndex),2);
    await p.evaluate(()=>{presentationPrefs.textSpeed=0;setOpeningPhase('narration')});
    assert(await p.locator('#nm').isHidden());
    await visibleControls('#dlg');
    await p.evaluate(()=>setOpeningPhase('first-line'));
    await visibleControls('#dlg');
    assert(await p.locator('#nm').isVisible());
    await p.evaluate(()=>skipOpening());
    await fixture(100);
    await p.clock.runFor(1200);
    await p.evaluate(()=>{goNow(3);S.trip.clock={now:900,arrival:1220};paintRoomTrip()});
    await p.clock.runFor(1500);
    await p.locator('#navChat').click();
    const feed=p.locator('#chatFeed');
    assert((await box('#chatRoom .chatPanel')).width>760);
    assert(await feed.evaluate(e=>e.scrollWidth<=e.clientWidth));
    await p.locator('[data-thread-index]').first().click();
    await p.clock.runFor(300);
    const thread=await p.evaluate(()=>S.chatOpenStep);
    assert.notEqual(thread,null);
    await resize(390,844,false);
    await resize(960,540,true);
    assert.equal(await p.evaluate(()=>S.chatOpenStep),thread);
    await visibleControls('#forumBack,#chatClose');
    assert(await feed.evaluate(e=>e.scrollWidth<=e.clientWidth));
    await p.locator('#chatClose').click();
    await p.clock.runFor(1500);
    await p.locator('#roomContact').click();
    const avatar=await box('.callPortrait'),reply=await box('#roomActionBody');
    assert(avatar.width>=150&&avatar.x+avatar.width<reply.x);
    await resize(390,844,false);
    await resize(1280,720,true);
    await p.clock.runFor(9000);
    assert.equal(await p.evaluate(()=>S.trip.acts.filter(id=>id==='call').length),1);
    const paragraphs=await p.evaluate(()=>roomActionReading.paragraphs.length);
    for(let i=1;i<paragraphs;i++)await p.locator('#roomActionDialogue').click();
    // The close glyph is decorative. Its full panel handles the tap.
    const hangup=await box("#roomActionNext");
    assert(hangup.height>=44 && hangup.y+hangup.height<=720);
    await p.mouse.click(hangup.x+hangup.width/2,hangup.y+hangup.height/2);
    await p.clock.runFor(900);
    assert(await p.locator('#roomActionDialogue').isHidden());
    console.log('PASS landscape menu, three opening messages, room arrival, thread selection and single call across resize');

    async function finale(stage,route,index=0){
      await fixture(100);
      await p.evaluate(({stage,index,route})=>{
        clearEndingScene();
        S.endingFlow={version:1,stage,index,route};
        render();showEndingScene();
      },{stage,index,route});
    }
    await resize(960,540,true);
    await finale('prelude',null);
    await checkStage('#endingSkip','#cohabDialogue');
    for(const stage of ['prelude','confession-choice']){
      await finale(stage,null,999);
      const choices=await box('#endingActions'),line=await box('#cohabDialogue');
      assert.equal(await p.locator('#endingActions button').count(),2);
      assert(choices.y+choices.height<line.y);
      await visibleControls('#endingActions button');
      await resize(390,844,false);
      await resize(960,540,true);
      assert.equal(await p.evaluate(()=>S.endingFlow.stage),stage);
    }
    await finale('gift-invite','gift');
    await p.evaluate(()=>{S.endingFlow.index=endingTurns().findIndex(t=>t.message);showEndingScene()});
    await visibleControls('#endingPhoneSkip,#endingPhoneNext');
    await finale('gift-invite','gift',999);
    const giftLine=await box('#cohabDialogue');
    assert((await box('#endingActions')).y>giftLine.y+giftLine.height);
    await visibleControls('#endingActions button');
    for(const [index,route] of ['confess','gift','truth','early'].entries()){
      await finale('prelude',route);
      await p.evaluate(n=>finishEnding(n),index+1);
      await visibleControls('#reviewEndingFour,#restartEndingFour,#navChat');
      await p.locator('#reviewEndingFour').click();
      await visibleControls('#mb');
      assert((await box('#mask .box')).width>500);
      await p.locator('#mb').click();
    }
    console.log('PASS both final decisions, gift phone and action, review controls for all four endings');
    assert.deepEqual(errors,[]);
    console.log('PASS title and room preferences, fullscreen, auto layout, outing actions and fragment continuity');
  }finally{await b.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

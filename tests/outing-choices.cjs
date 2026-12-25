const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const server=http.createServer((request,response)=>{
  const name=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
  try{response.end(fs.readFileSync(path.join(root,name)));}
  catch{response.writeHead(404);response.end();}
});

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:320,height:640},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.clock.install({time:new Date("2026-12-10T12:00:00Z")});
    await page.clock.pauseAt(new Date("2026-12-10T12:00:01Z"));
    await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:'+server.address().port+'/?test=1');

    async function fixture(day,step,random=.99,extra={}){
      await page.evaluate(({day,step,random,extra})=>{
        cancelScenePresentation();resetMomReading();closePane();hideSqOpts();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(el=>el.classList.remove('on'));
        S=def();Object.assign(S,{day,uncleStep:step,momIntroSeen:true,aff:100,cohabToday:true,...extra});
        S.seen=STORY.map(event=>event[0]);S.memSeen=MEMORIES.map(event=>event[0]);
        S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
        S.nstory.milestones['10-return']=true;
        S.outingNotes={day,slots:[0,3],chosen:null,risk:[0,0]};
        mq=[];tab='';busy=backLock=mbLock=dayLock=0;
        Math.random=()=>random;ensureDailyBase();render();save();
      },{day,step,random,extra});
    }
    async function returnHome(){
      await page.locator('#roomNap').click();await page.locator('#outingNapSkip').click();
      await page.clock.runFor(1100);
      assert.equal(await page.locator('#bloomArrival').count(),0);
      assert(await page.locator('#flowerReport').isHidden());
      const chapter=page.locator('#nstorySkip');
      if(await chapter.isVisible())await chapter.click();
      else if(await page.locator('#mask.return-window').isVisible())await page.locator('#mb').click();
      else assert(await page.evaluate(()=>!S.trip&&!S.pendingObs&&!S.roomTransit));
      await page.clock.runFor(350);
    }
    async function nextDay(){
      if(await page.locator('#automaticReview').isVisible())await page.locator('#automaticReviewContinue').click();
      if(await page.locator('#daySummary').isVisible())await page.locator('#daySummaryContinue').click();
      if(await page.locator('#nightPeek').isVisible())await page.locator('#nightContinue').click();
      await page.clock.runFor(450);
    }
    async function sleep(){
      await page.locator('#sleepBtn').click();
      await page.clock.runFor(900);
    }
    async function unlockLateOnDay29(){
      await fixture(29,10,.1,{m:90,uncleStarted:true});
      await sleep();
      assert(await page.evaluate(()=>S.uncleStep===11&&maskOpen()&&!S.lateOutingCompleted));
      await page.locator('#mb').click();
      await page.clock.runFor(350);
    }

    const screen=page.locator('#outingCards'),action=a=>screen.locator('[data-action="'+a+'"]');
    const start=async()=>{
      await page.locator('.dock [data-t="go"]').click();
      assert(await screen.isVisible());
    };
    const notes=screen.locator('.card');
    const initial={version:2,flowers:0,black:1,bonus:0};
    await page.emulateMedia({reducedMotion:'no-preference'});
    for(const roll of [0,.99]){
      await fixture(27,9,roll,{m:70,cards:{...initial,black:3}});
      await start();await action('pick2').click();await action('offer').click();
      await page.evaluate(()=>{
        window.beats=[];
        if(window.beatsHook)return;
        window.beatsHook=true;
        const cue=sceneCue,duck=duckDiceMusic;
        sceneCue=(name,level)=>{beats.push([name,level||1,performance.now()]);cue(name,level)};
        duckDiceMusic=()=>{beats.push(['duck',1,performance.now()]);duck()};
      });
      await screen.locator('.stage').press('Enter');
      await page.clock.runFor(1800);
      assert.equal(await page.evaluate(()=>S.roomTransit.trip.metUncle),roll>0);
      assert.deepEqual(await page.evaluate(()=>beats.map(([name,level,time])=>[name,level,time-beats[0][2]])),[
        ['throw',1,0],['impact',1,832],['impact',.64,1344],['impact',.4,1600],['duck',1,1600]
      ]);
      assert(await screen.isHidden());
    }
    console.log('PASS both dice outcomes share identical contact times, volume decay and final music dip');
    await page.emulateMedia({reducedMotion:'reduce'});
    await fixture(12,3);
    const reports=await page.evaluate(()=>{
      const host=$('flowerReport');
      return [['normal',false],['normal',true],['lesson',false],['quiet',false],['intro',true],['storm',true],['reconnect',true],['scheduled',true]].map(([mode,metUncle])=>{
        S.cards={version:2,flowers:2,black:2,bonus:0};
        const trip={id:3,metUncle,roll:{mode,before:2,payout:null}};
        const result=outingDeck.settle(trip);
        outingDeck.settle(JSON.parse(JSON.stringify(trip)));
        outingDeck.displayResult(host,result);
        if(S.cards.flowers!==(metUncle?0:3))throw Error('double settlement');
        return host.hidden?'':host.textContent;
      });
    });
    assert.match(reports[0],/平安外出.*雛菊＋1.*下一趟一般外出/);
    assert.match(reports[1],/遇見強叔.*失去 2 朵.*重置/);
    for(const report of reports.slice(2,4))assert.match(report,/安全日・黑面不增加/);
    assert.deepEqual(reports.slice(4),['','','','']);
    console.log('PASS day-end receipts, saved settlement and fixed days');
    await fixture(1,0,0,{aff:0,cards:{...initial,flowers:3}});
    await start();
    assert.equal(await notes.count(),4);
    assert.equal(await notes.locator('svg.place').count(),4);
    assert.equal(await screen.locator('.face.dark').count(),0);
    assert.equal(await action('draw').count(),0);
    await action('rules').click();assert.match(await screen.locator('section').innerText(),/親密度＋10/);
    await action('back').click();await action('pick1').click();
    assert.match(await screen.locator('.preview').innerText(),/5 朵/);
    await action('offer').click();
    const diceWindow=await screen.boundingBox();
    assert(diceWindow.y>640*.44&&diceWindow.y+diceWindow.height<=640);
    assert(await page.locator('#av').isVisible());
    assert(await page.locator('#dlg').isHidden());
    const box=await screen.locator('.stage').boundingBox();
    const session=await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled',{enabled:true});
    for(const [type,h] of [['touchStart',160],['touchMove',60],['touchEnd',0]]){
      await session.send('Input.dispatchTouchEvent',{type,touchPoints:h?[{x:160,y:box.y+h}]:[]});
    }
    await page.clock.runFor(200);
    assert(await page.evaluate(()=>S.roomTransit?.trip.roll.before===3&&S.cards.flowers===3));
    await page.reload();
    assert(await page.evaluate(()=>S.roomTransit?.trip.roll.before===3&&S.cards.flowers===3));
    await page.evaluate(()=>{stopTyping($('say'),true);continueDepartureDialogue()});
    await page.clock.runFor(1050);
    await returnHome();
    await page.evaluate(()=>{if(returnWindowOpen())$('mb').click()});
    await page.clock.runFor(500);
    assert(await page.evaluate(()=>S.aff===10&&S.cards.flowers===0&&S.cards.bonus===1&&S.cards.black===2));
    assert(await page.evaluate(()=>{
      S.homeActCounts.care=1;S.homeQteCounts.care=1;
      homeActNow(0);return S.aff===16&&!outingDeck.used(S)&&S.homeActToday
    }));
    await page.reload();
    assert(await page.evaluate(()=>!outingDeck.used(S)&&validSaveState(S)));
    await page.evaluate(()=>{homeActNow(0);homeActNow(0)});
    assert(await page.evaluate(()=>S.aff===22&&outingDeck.used(S)));
    console.log('PASS safe mall, swipe, reload, cash-out and extra interaction');
    await fixture(12,3,0,{aff:40,cards:{...initial,flowers:3,black:3}});
    await start();
    const picker=await screen.boundingBox();
    assert(picker.width<320&&picker.height<640);
    for(const [index,skill,black] of [[1,'冒險加碼',4],[2,'穩步累積',3],[3,'滿載而歸',3],[0,'見好就收',3]]){
      await action('pick'+index).click();
      assert.equal(await screen.locator('.info b').innerText(),skill);
      assert.equal(await screen.locator('.face.dark').count(),black);
    }
    await action('offer').click();
    await action('close').click();
    assert(await page.evaluate(()=>S.aff===40&&S.cards.flowers===3));
    await start();await action('pick0').click();await action('offer').click();
    await page.evaluate(()=>Math.random=()=>.99);
    await screen.locator('.stage').press('Enter');await page.clock.runFor(50);
    await page.reload();
    assert(await page.evaluate(()=>S.roomTransit?.trip.metUncle&&S.cards.flowers===0&&S.aff===46));
    console.log('PASS supermarket pays only on throw, survives reload');
    await fixture(27,9,.99,{m:70,cards:{...initial,flowers:4,black:5,bonus:1}});
    await start();assert(await action('pick1').isDisabled());
    await action('pick3').click();await action('offer').click();
    await screen.locator('.stage').press('Enter');await page.clock.runFor(50);
    await page.evaluate(()=>{stopTyping($('say'),true);continueDepartureDialogue()});
    await page.clock.runFor(1050);await returnHome();
    assert(await page.evaluate(()=>S.uncleStep===9&&S.m===70&&S.cards.black===2&&!S.cards.flowers&&S.cards.bonus===1));
    await page.evaluate(()=>showDaySummary(false,{aff:0,uncle:0}));
    assert(await page.locator('#flowerReport').isVisible());
    assert.match(await page.locator('#flowerReport').textContent(),/遇見強叔.*失去 4 朵/);
    await page.evaluate(()=>{$('daySummary').hidden=true});
    console.log('PASS black flower, loss, bonus preserved and pre-storm freeze');
    await fixture(25,10,.99);
    await page.evaluate(()=>{
      delete S.nstory.read[100];
      delete S.nstory.milestones['10-return'];
      S.outingNotes.ownOuting=false;
      save();
    });
    await page.reload();
    await page.evaluate(()=>{Math.random=()=>.99});
    await page.locator('.dock [data-t="go"]').click();
    assert.equal(await notes.count(),0);
    assert.equal(await page.locator('#say').textContent(),'不用你提議了，我今天想自己出外逛逛……');
    assert(await page.evaluate(()=>!S.nstory.read[100]&&!S.nstory.milestones['10-return']&&S.roomTransit?.kind==='departure'&&!S.trip));
    const selected=await page.evaluate(()=>S.roomTransit.place);
    await page.reload();
    assert.equal(await page.locator('#say').textContent(),'不用你提議了，我今天想自己出外逛逛……');
    await page.locator('#dlg').click();await page.clock.runFor(850);
    assert(await page.evaluate(place=>S.trip?.id===place&&S.outToday,selected));
    console.log('PASS daily post-rain autonomy with no read/return flags, including legacy saves with a failed 50% roll');

    // These tests exercise the empty-room branch under both encounter outcomes.
    // daily-lines.cjs checks the independent 70% draw and both morning flows.
    await page.addInitScript(()=>addEventListener("DOMContentLoaded",()=>{window.leavesBeforeWake=()=>true}));
    await page.evaluate(()=>{window.leavesBeforeWake=()=>true});
    const intro=()=>page.evaluate(()=>S.trip?.morningIntro);
    const progress=page.locator('#roomTripProgress');
    const cue=page.locator('#morningCue');
    const card=page.locator('#tripInspect');
    async function expectMorningIntro(met){
      assert(await page.evaluate(met=>S.trip.leftEarly&&S.trip.metUncle===met&&S.outToday&&!maskOpen(),met));
      assert(!await page.locator('#av').isVisible());
      assert(!await page.locator('#roomNap').isVisible());
      assert(!await progress.isVisible());
    }
    async function finishMorning(){
      for(let checks=0;checks<50&&await intro();checks++)await page.clock.runFor(100);
      assert.equal(await intro(),undefined);
      assert(await progress.isVisible());
      assert.equal(await page.locator('#roomTripLabel').innerText(),'小紅已經出門了');
      assert.equal(await page.locator('#roomTripClock').innerText(),'14:00');
      assert(await page.locator('#roomNap').isVisible());
    }

    await fixture(25,10,.99,{outToday:true});
    await page.evaluate(()=>{
      delete S.nstory.read[100];delete S.nstory.milestones['10-return'];
      S.dEv=[{night:{day:S.day,aff:S.aff,lines:['前一日心聲'],beliefs:{}},id:0}];
      S.outingNotes={day:26,slots:[0,3],risk:[0,0],chosen:null};
    });
    await sleep();await nextDay();
    assert.equal(await intro(),'empty');
    await expectMorningIntro(false);
    assert(!await cue.isVisible()&&!await card.isVisible());
    const trip=await page.evaluate(()=>[S.trip.uid,S.trip.id,S.trip.metUncle,S.trips]);
    await page.reload();
    assert.equal(await intro(),'empty');
    assert.deepEqual(await page.evaluate(()=>[S.trip.uid,S.trip.id,S.trip.metUncle,S.trips]),trip);
    await page.clock.runFor(850);
    assert.equal(await intro(),'call');
    const searchBox=await cue.boundingBox();
    assert.equal(searchBox.height,104);
    assert((await cue.locator('b').boundingBox()).y<searchBox.y);
    assert.match(await cue.innerText(),/阿祿[\s\S]*……小紅？/);
    assert(!await card.isVisible()&&!await progress.isVisible());
    await page.reload();
    assert.equal(await intro(),'call');
    await page.clock.runFor(1020);
    assert.equal(await intro(),'notice');
    assert.deepEqual(await cue.boundingBox(),searchBox);
    assert(await cue.locator('b').isHidden());
    assert.equal(await cue.innerText(),'屋內靜悄悄的，四處都不見小紅的身影。她已經先出門了。');
    assert(!await card.isVisible()&&!await progress.isVisible());
    await page.reload();
    assert.equal(await intro(),'notice');
    assert.equal(await page.evaluate(()=>S.morningOutingCount),1);
    await page.clock.runFor(1700);
    assert.equal(await intro(),'card',await page.evaluate(()=>JSON.stringify({trip:S.trip?.morningIntro,phase:scenePresentation.phase,day:S.day,count:S.morningOutingCount})));
    assert(await card.isVisible());
    assert(await cue.isHidden());
    assert(await progress.isHidden());
    await page.reload();
    assert.equal(await intro(),'card');
    await page.clock.runFor(490);
    assert.equal(await intro(),undefined);
    assert.equal(await progress.evaluate(el=>el.value),0);
    assert.equal(await page.locator('#roomTripClock').innerText(),'14:00');
    assert.deepEqual(await page.evaluate(()=>[S.trip.uid,S.trip.id,S.trip.metUncle,S.trips]),trip);
    await page.reload();
    assert(!await cue.isVisible());
    assert(await progress.isVisible());
    await returnHome();
    assert(await page.locator('.dock [data-t="home"]').isEnabled());
    assert(await page.locator('.dock [data-t="go"]').isDisabled());
    assert(await page.evaluate(()=>S.trips===1&&S.outingMisses===0&&S.uncleStep===10&&!S.lateOutingCompleted));
    await page.evaluate(()=>{Math.random=()=>.1});
    await sleep();await nextDay();
    assert.equal(await intro(),'empty');
    await expectMorningIntro(false); // Missing rain return acknowledgement still blocks an encounter;
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await page.locator('#morningShade').evaluate(el=>getComputedStyle(el).animationName),'morningShadeIn');
    await page.clock.runFor(850);
    assert.equal(await cue.evaluate(el=>getComputedStyle(el).animationName),'morningCueIn');
    assert.equal(await cue.locator('span').innerText(),'……小紅？已經出門了嗎？');
    await page.clock.runFor(1450);
    assert.equal(await intro(),'listen');
    assert(await cue.isHidden());
    await page.clock.runFor(360);
    assert.equal(await cue.innerText(),'屋內靜悄悄的，四處都不見小紅的身影。她已經先出門了。');
    await page.clock.runFor(1620);
    assert.equal(await card.evaluate(el=>getComputedStyle(el).animationName),'morningCardIn');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.clock.runFor(480);
    assert.equal(await progress.evaluate(el=>el.value),0);
    await returnHome();
    assert(await page.evaluate(()=>S.day===27&&S.trips===2&&S.outingMisses===0));
    for(const [number,line] of [[3,'……小紅，到底去了哪兒……'],[4,'……'],[5,'……']]){
      await page.evaluate(()=>{Math.random=()=>.99});
      await sleep();await nextDay();
      await page.clock.runFor(850);
      assert.equal(await cue.locator('span').innerText(),line);
      assert.equal(await page.evaluate(()=>S.morningOutingCount),number);
      await finishMorning();
      await returnHome();
    }
    console.log('PASS five mornings, exact dialogue and narration rotation, action clock start and reload without replaying a beat');

    for(const random of [.1,.99]){
      await unlockLateOnDay29();
      await page.evaluate(random=>{
        S.outingNotes={day:30,slots:[0,3],risk:[0,0],chosen:null};
        Math.random=()=>random;
      },random);
      await nextDay();
      assert(await page.evaluate(()=>S.day===30&&S.uncleStep===11&&S.trip.leftEarly&&!canOfferFinalEnding()));
      await expectMorningIntro(random===.1);
      await finishMorning();
      await page.reload();
      assert(await page.evaluate(()=>S.trip.leftEarly&&!endingMode()));
      await returnHome();
      assert(await page.evaluate(()=>S.day===30&&S.lateOutingCompleted&&endingMode()&&S.trips===2));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS late autonomous plan is stable, with a reserved late outing ahead of the day-30 ending');
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

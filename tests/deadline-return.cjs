const assert=require('node:assert/strict'), fs=require('node:fs'), http=require('node:http');
const {chromium}=require('playwright');
const script=fs.readFileSync(__dirname+'/../docs/game-script.md','utf8');
const lines=script.split('**期限彩蛋**')[1].split('```text\n')[1].split('\n```')[0].split('\n');
assert.equal(lines.length,7);
const server=http.createServer((req,res)=>{
  if(req.url==='/')res.end(fs.readFileSync(__dirname+'/../xiaoying-tongju-riji.html'));
  else res.writeHead(404).end();
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.NTR_CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(5500);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.clock.install();
    await require('./open-game.cjs')(p,'http://127.0.0.1:'+server.address().port);
    await p.clock.pauseAt(await p.evaluate(()=>Date.now()+1000));
    const tick=(ms=500)=>p.clock.runFor(ms);
    const tap=async selector=>{await p.locator(selector).tap();await tick()};
    const snapshot=()=>p.evaluate(()=>[S.aff,S.trips,S.cards,S.desire,S.homeActCounts,S.unease]);
    async function night(day,{auto=false,failed=false,complete=false,unfinished=false}={}){
      await p.evaluate(({day,auto,failed,complete,unfinished})=>{
        cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(el=>el.classList.remove('on'));
        mq=[];busy=dayLock=backLock=mbLock=0;tab='';$('gameUI').inert=false;
        const early=day===20,step=(early?4:8)+Number(complete);
        S=def();Object.assign(S,{day,uncleStep:step,uncleStarted:true,m:uncleArcByStep(step).affinity,
          aff:early?(failed?59:60):100,cohabToday:true,homeActToday:true,unease:50,uneaseMaxAffinitySeen:!early,
          cards:{version:2,black:2,bonus:1,flowers:2},momIntroSeen:true,heroIntroPending:false});
        if(!early)S.surpriseDays=unfinished?[21,22,23,24]:[21,22,23,24,25];
        S.seen=STORY.filter(e=>!(failed&&!early&&e[0]===100)).map(e=>e[0]);
        S.memSeen=MEMORIES.map(e=>e[0]);
        S.nstory.read=Object.fromEntries(NSTORY.filter(e=>NSTORY_STEPS[e[0]]<=step).map(e=>[e[0],true]));
        Math.random=()=>0;presentationPrefs.textSpeed=0;ensureDailyBase();render();
        if(!auto){
          const r=outingDeck.commit(3);
          if(r.met)throw Error('Forced meeting on deadline');
          goNow(3,makeOutingTrip(3,false,r));
          advanceOuting(S.trip,Infinity);back();
        }
      },{day,auto,failed,complete,unfinished});
      if(!auto){await tick(1800);await tap('#mb')}
      await tap('#sleepBtn');
      if(await p.locator('#automaticReview').isVisible()){
        await p.evaluate(()=>{finishAutomaticReviewReveal();continueAutomaticReview()});await tick();
      }
      if(await p.evaluate(()=>$('gameUI').dataset.dailyLine==='night'))await tap('#dlg');
      assert(await p.evaluate(()=>daySummaryOpen()&&S.trips===1));
      const before=await snapshot();
      await tap('#daySummaryContinue');
      if(await p.locator('#nightPeek').isVisible()){
        if(!auto)await tap('#nightEnter');
        await tap('#nightContinue');
      }
      return before;
    }
    for(const day of [20,35]){
      const before=await night(day,{auto:day===35});
      for(let i=0;i<lines.length;i++){
        if(i===3)await p.reload();
        assert.deepEqual(await p.evaluate(()=>[$('gameUI').dataset.dailyLine,$('nm').textContent,$('say').textContent]),['deadline','小紅',lines[i]]);
        assert(await p.locator('.topHud').isHidden()&&await p.locator('.dock').isHidden());
        assert(await p.locator('#av').isVisible());
        assert(await p.evaluate(()=>validSaveState(JSON.parse(localStorage.getItem(GAME_PROGRESS_KEY)))));
        await tap('#dlg');
      }
      assert.deepEqual(await snapshot(),before);
      assert(await p.evaluate(()=>!daySummaryOpen()&&!$('nightPeek').open));
      if(day===20){
        assert(await p.evaluate(()=>S.nstory.active?.id===45&&S.uncleStep===5&&S.m===10));
        await tap('#cohabDialogue');
        const pos=await p.evaluate(()=>S.nstory.active.index);
        await p.reload();
        assert.equal(await p.evaluate(()=>S.nstory.active?.index),pos);
        await tap('#nstorySkip');
        assert(await p.evaluate(()=>S.nstory.read[45]&&S.nstory.contactResumes===23&&noContact()));
      }else{
        assert(await p.evaluate(()=>S.uncleStep===9&&S.m===70&&returnWindowOpen()&&$('mp').innerText===uncleRouteReturn(9).home));
        await p.reload();
        await tap('#obsBtn');
        await p.reload();
        assert(await p.evaluate(()=>returnWindowOpen()&&$('obsBtn').hidden&&$('mp').innerText===uncleRouteReturn(9).trace));
        await tap('#mb');
      }
      await tick(1000);
      assert.equal(await p.evaluate(()=>S.day),day+1);
      assert.deepEqual(await snapshot(),before);
      await p.reload();
      assert(await p.evaluate(()=>!S.sleepRun&&!S.pendingObs&&!S.nstory.active&&!daySummaryOpen()));
      if(day===35){
        await tap('#dlg');
        await p.evaluate(()=>{if(outingDeck.mode()!=='storm')throw Error('Rain blocked');sleepDay()});
        await tick(1600);
        assert(await p.evaluate(()=>isStormNight()&&S.uncleStep===10&&S.nstory.active?.id===100&&S.trips===2));
      }
      console.log('PASS deadline day',day,'seven lines, reload, one return and one day advance');
    }
    for(const day of [20,35]){
      await night(day,{failed:true});
      assert.equal(await p.evaluate(()=>S.endingFlow?.route),day===20?'early':'gift');
      assert(await p.evaluate(()=>!S.sleepRun&&!S.nstory.active));
      await night(day,{complete:true,auto:true});
      await tick();
      assert.equal(await p.evaluate(()=>S.day),day+1);
      assert(await p.evaluate(()=>!S.sleepRun&&!S.endingFlow));
    }
    await night(35,{unfinished:true,auto:true});
    assert(await p.evaluate(()=>S.endingFlow?.stage==='leave'&&storyComplete()&&!S.sleepRun));
    await p.reload();
    assert(await p.evaluate(()=>S.endingFlow?.stage==='leave'&&S.surpriseDays.length===4));
    console.log('PASS missing fifth session takes priority over deadline scene');
    // Normal motion: duplicate taps on the last line cannot skip the scene or replay settlement.
    for(const day of [35,20]){
      const before=await night(day,{auto:day===20});
      await p.emulateMedia({reducedMotion:'no-preference'});
      await p.evaluate(()=>{
        presentationPrefs.textSpeed=0;
        for(let i=0;i<DEADLINE_LINES.length+2;i++)$('dlg').click();
      });
      assert(await p.evaluate(()=>uiTransit.name==='night-rest'&&$('gameUI').inert&&S.sleepRun.deadlineIndex===7));
      assert(await p.locator('#dailyLight').isVisible());
      assert.equal(await p.evaluate(()=>getComputedStyle($('dailyLight'),'::after').animationName),'dailyLineIn');
      if(day===20)await p.reload();
      await tick(800);
      if(day===20){
        assert(await p.evaluate(()=>S.nstory.active?.id===45&&S.nstory.active.index===0));
        await tap('#nstorySkip');
      }else{
        assert(await p.evaluate(()=>returnWindowOpen()&&!$('obsBtn').hidden));
        await tap('#mb');
      }
      await tick(2500);
      assert.equal(await p.evaluate(()=>S.day),day+1);
      assert.deepEqual(await snapshot(),before);
      assert(await p.evaluate(()=>!S.sleepRun&&!S.nstory.active&&!daySummaryOpen()&&!returnWindowOpen()));
      await p.emulateMedia({reducedMotion:'reduce'});
    }
    console.log('PASS normal motion, rapid taps, reload during fade, optional observation and day rollover');
    assert.deepEqual(errors,[]);
    console.log('PASS both failure endings take priority and completed stages bypass the scene');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());

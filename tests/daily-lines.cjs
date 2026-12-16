const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const {chromium}=require('playwright');
const server=http.createServer((req,res)=>{
  if(req.url==='/')res.end(fs.readFileSync(__dirname+'/../xiaoying-tongju-riji.html'));
  else res.writeHead(404).end();
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.NTR_CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();
  await require('./open-game.cjs')(page,'http://127.0.0.1:'+server.address().port);
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
  async function start(step=2,storm=false){
   await page.evaluate(({step,storm})=>{
    cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
    S=def();Object.assign(S,{day:12,aff:45,uncleStep:step,uncleStarted:true,momIntroSeen:true,heroIntroPending:false,unease:50,outToday:true});
    S.seen=STORY.map(x=>x[0]);S.nstory.read=Object.fromEntries(NSTORY.map(e=>[e[0],true]));
    if(storm)S.stormStay={phase:'night',day:12,nightShown:true,observation:{nightTxt:'雨夜返家'}};
    mq=[];busy=dayLock=mbLock=backLock=0;tab='';$('gameUI').inert=false;
    presentationPrefs.textSpeed=0;ensureDailyBase();render();
   },{step,storm});
  }
  const line=()=>page.evaluate(()=>[$('gameUI').dataset.dailyLine,$('nm').textContent,$('say').textContent]);
  const tap=()=>page.locator('#dlg').tap({timeout:3000});
  await start();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{presentationPrefs.textSpeed=30;sleepDay();talk()});
  assert(await page.evaluate(()=>isTyping($('say'))&&!daySummaryOpen()&&!$('gameUI').inert));
  await page.clock.runFor(2200);
  const night=await line();
  assert.deepEqual(night,['night','小紅','早點睡吧，傷患就應該好好休息！']);
  assert(await page.locator('.topHud').isHidden()&&await page.locator('.dock').isHidden());
  await page.emulateMedia({reducedMotion:'reduce'});await page.reload();
  assert.deepEqual(await line(),night);
  await tap();
  assert(await page.evaluate(()=>daySummaryOpen()&&S.aff===45&&S.dailyLineCounts['night-early']===1));
  await page.evaluate(()=>continueDaySummary());await page.clock.runFor(400);
  assert.equal((await line())[0],'morning');
  await page.reload();await tap();
  assert(await page.evaluate(()=>S.day===13&&!S.pendingDayEnd&&S.dailyLineCounts['morning-early']===1&&!presentationHeld()));
  console.log('PASS typewriter, HUD, touch, night without a grant, reload and morning');
  for(const [event,peek,storm] of [[true,true,false],[true,false,false],[false,true,false],[true,true,true]]){
   await start(storm?10:3,storm);
   await page.evaluate(event=>{
    S.dEv=[{id:0,night:{day:S.day,lines:['測試'],beliefs:{},uncleEvent:event,approach:1}}];
    sleepDay();
   },event);
   if(!storm)await tap();
   await page.evaluate(()=>continueDaySummary());
   if(peek){await page.evaluate(()=>enterNightPeek());await page.clock.runFor(3000)}
   await page.evaluate(()=>finishNightPeek());await page.clock.runFor(450);
   if(event&&peek){
    assert.deepEqual(await line(),['dream','阿祿','……感覺做了個惡夢。']);
    await page.reload();await tap();
   }
   if(storm)assert(await page.evaluate(()=>returnWindowOpen()&&!S.dailyLineCounts['night-middle']&&!S.dailyLineCounts['morning-middle']));
   else {assert.equal((await line())[0],'morning');await tap()}
  }
  console.log('PASS viewed event vs skip/ordinary and storm return');
  await page.evaluate(()=>{$('mb').click()});
  await start();
  const groups=await page.evaluate(()=>{
    const out={};
    for(const step of [3,4,11]){
      S.uncleStep=step;
      for(const kind of ['night','morning']){
        out[kind+'-'+outingPeriod()]=Array.from({length:7},()=>{
          const run={};showDailyLine(run,kind);return run.line.text;
        });
      }
    }
    out.dream=Array.from({length:5},()=>{const run={};showDailyLine(run,'dream');return run.line.text});
    return out;
  });
  const script=fs.readFileSync(__dirname+'/../docs/game-script.md','utf8');
  for(const [key,lines] of Object.entries(groups)){
    const section=script.split('### '+key+'\n').pop().split('\n### ')[0];
    const expected=Array.from(section.matchAll(/^\d+\. (?:阿祿|小紅)：「(.+)」$/gm),m=>m[1]);
    assert.equal(expected.length,key==='dream'?4:6);
    assert.deepEqual(lines,[...expected,key==='dream'?expected.at(-1):expected[0]]);
  }
  console.log('PASS 40 exact lines, six independent cycles and dream cap');
  for(const roll of [.69999,.70]){
    await start(11);
    await page.evaluate(roll=>{
      Math.random=()=>roll;
      S.sleepRun={day:S.day,force:true,phase:"ready",queued:[],sawUncle:true};
      advanceAfterSleep(true,true);
    },roll);
    await page.clock.runFor(400);
    assert.equal((await line())[0],"dream");
    const plan=await page.evaluate(()=>S.pendingDayEnd.plannedTrip);
    assert.equal(plan.afterGreeting,roll>=.70);
    await page.reload();await tap();
    if(plan.afterGreeting){
      assert.equal((await line())[0],"morning");
      await page.reload();await tap();
      await page.clock.runFor(950);
    }else assert(await page.evaluate(()=>S.trip.morningIntro==="empty"));
    assert(await page.evaluate(plan=>S.trip.id===plan.id&&S.trip.metUncle===plan.metUncle&&
      S.trip.clock.arrival===plan.clock.arrival&&!!S.trip.leftEarly!==plan.afterGreeting&&
      (S.dailyLineCounts["morning-late"]||0)===Number(plan.afterGreeting),plan));
  }
  console.log("PASS 70% boundary, nightmare before both paths, persisted trip and morning greeting");
  await page.clock.runFor(1000);
  await start();
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{sleepDay();talk();talk()});
  assert(await page.evaluate(()=>uiTransit.name==='night-rest'&&!daySummaryOpen()&&$('gameUI').inert&&
    getComputedStyle($('dailyLight'),'::after').animationDuration==='0.56s'));
  await page.clock.runFor(500);
  assert(await page.evaluate(()=>!daySummaryOpen()&&S.aff===45));
  await page.clock.runFor(100);
  assert(await page.evaluate(()=>daySummaryOpen()&&getComputedStyle($('daySummary')).animationName==='none'));
  await page.evaluate(()=>continueDaySummary());await page.clock.runFor(1600);
  assert(await page.evaluate(()=>getComputedStyle($('dailyLight')).animationName==='dawnReveal'));
  await tap();
  await start();
  await page.evaluate(()=>{sleepDay();talk()});
  await page.reload();
  assert(await page.evaluate(()=>daySummaryOpen()&&S.aff===45&&S.dailyLineCounts['night-early']===1));
  await page.evaluate(()=>{S.sleepRun.sawUncle=true;continueDaySummary()});
  await page.clock.runFor(1600);
  assert(await page.evaluate(()=>getComputedStyle($('dailyLight'),'::after').animationName==='dreamBlink'&&
    getComputedStyle($('scene')).animationName==='dreamSight'&&getComputedStyle($('av')).visibility==='hidden'));
  await page.clock.runFor(2600);
  assert(await page.evaluate(()=>S.pendingDayEnd.line.ready));
  await tap();
  assert(await page.evaluate(()=>$('gameUI').inert&&$('gameUI').dataset.transition==='dream-wake'&&
    getComputedStyle($('dailyLight'),'::after').animationName==='wakeEyes'));
  await page.clock.runFor(2600);
  assert(await page.evaluate(()=>!S.pendingDayEnd.line&&!S.pendingDayEnd.dream));
  await page.clock.runFor(150);
  assert.equal((await line())[0],'morning');
  assert(await page.evaluate(()=>!$('gameUI').inert&&S.dailyLineCounts.dream===1));
  console.log('PASS goodnight fade, repeated taps, reload mid-fade, dawn and nightmare presentation');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());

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
  const result=await page.evaluate(()=>{
    cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
    function setup(day,aff=45){
      S=def();Object.assign(S,{day,aff,cohabToday:true,momIntroSeen:true,heroIntroPending:false,outToday:true});
      mq=[];busy=dayLock=mbLock=backLock=0;tab='';$('gameUI').inert=false;ensureDailyBase();
    }
    const results=[];
    function check(name,test){if(!test)throw Error(name);results.push(name)}
    for(const [i,[first,last]] of [[6,7],[8,9],[12,13],[14,15],[16,17]].entries()){
      setup(first-1);S.uncleStep=i;S.stageMeetings=i===2?1:0;S.m=29;Math.random=()=>.99;
      check("before "+first,!canAdvanceUncle());
      S.day=first;check("open "+first,canAdvanceUncle()&&!uncleAppearRoll(0));
      S.day=last;S.m=0;
      check("deadline "+last,canAdvanceUncle()&&makeOutingTrip(0,false).metUncle&&makeOutingTrip(0,true).metUncle&&!S.m);
    }
    const gates=[0,4,8,12,16,24,31,45,56,69,80];
    for(const [index,need] of gates.entries()){
      setup([6,8,12,14,16,23,25,27,29,36,38][index],100);
      S.stageMeetings=[2,5,7,10].includes(index)?1:0;
      S.uncleStep=index;S.seen=STORY.map(row=>row[0]);
      S.nstory.read={1:true,20:true,45:true,70:true,100:true};
      S.nstory.milestones["10-return"]=true;
      check("configured "+(index+1),UNCLE_STEP_MNEED[index+1]===need);
      if(need){
        S.m=need-appearMAmt()-1;
        check("below "+(index+1),!canAdvanceUncle());
      }
      S.m=need-appearMAmt();
      check("threshold "+(index+1),canAdvanceUncle()&&S.m+appearMAmt()===need);
      if(index===9){
        S.seen=S.seen.filter(id=>id!==100);
        check("rain still requires hair",!canAdvanceUncle());
      }
    }
    setup(23,100);
    S.uncleStep=5;S.m=16;S.nstory.read={1:true,20:true,45:true};
    S.seen=STORY.map(e=>e[0]);
    for(const [day,step,points] of [[23,5,20],[24,6,27],[25,7,37],[26,7,41],[27,8,52],[28,9,65],[29,9,65],[35,9,65],[36,10,72],[37,10,76],[38,11,83]]){
      S.day=day;
      if(day===36)S.nstory.read[70]=true;
      if(day===37){S.nstory.read[100]=true;S.nstory.milestones['10-return']=true}
      settleUncleMeeting(true);
      check('settlement '+day,S.uncleStep===step&&S.m===points);
      S=JSON.parse(JSON.stringify(S));
    }
    setup(24);S.uncleStep=5;S.nstory.read[45]=true;S.outingMisses=2;
    Math.random=()=>.799;check('third meeting boosted',uncleAppearRoll(0));
    Math.random=()=>.8;check('third can miss',!uncleAppearRoll(0));
    S.outingMisses=3;check('fourth guaranteed',uncleAppearRoll(0));
    S.outingMisses=0;S.day=29;check('one free day',!uncleAppearRoll(0));
    S.day=30;check('six remaining days',uncleAppearRoll(0));
    setup(6);
    check("dates",[1,3,6,12,13,20,21].map(d=>dateLabel(d)).join()==="5月20日,5月22日,5月25日,5月31日,6月1日,6月8日,6月9日");
    check("old dates",dateLabel(14,{day:14,uncleStep:5})==="6月9日");
    function call(inquiry=false,miss=false){
      const trip=S.trip;
      trip.pendingCall={text:miss?OUTING_CALL_TEXT[trip.id].missed[0]:pickCallText(trip,true),inquiry,until:0};
      blankActNow("call");closeRoomActionDialogue();
      S=JSON.parse(JSON.stringify(S));
    }
    Math.random=()=>.99;
    S.trip=makeOutingTrip(0,false);
    call();check("first pickup has no bonus",S.aff===45&&S.phoneAffinityDay==null);
    call(true);check("inquiry has no bonus",S.aff===45&&daySummaryTotals().aff===0);
    setup(7,99);S.trip=makeOutingTrip(0,false);
    call(false,true);check("miss unchanged",S.aff===99);
    call(true);check("inquiry after miss stays at 99",S.aff===99&&daySummaryTotals().aff===0&&!S.uneaseMaxAffinitySeen);
    setup(20,100);S.homeActToday=true;
    check("no bonus hair",!homeActMenu().cards.includes("data-home-act="));
    setup(8);S.uncleStep=1;S.nstory.active={id:1,kind:"home"};S.m=7;completeNstory();
    check("first chapter waits",!appearMAmt()&&S.nstory.uncleStartDay===9);
    advanceAfterSleep(true,true);
    check("next morning zero",S.day===9&&S.m===0&&appearMAmt()>0);
    addM(4);S.nstory.active={id:1,kind:"home"};completeNstory();
    check("replay safe",S.m===4&&S.nstory.uncleStartDay===9);
    return results;
  });
  console.log(result);
  await page.clock.runFor(500);
  await page.evaluate(()=>{
    cancelScenePresentation();S=def();Object.assign(S,{day:15,aff:60,uncleStep:5,m:25,momIntroSeen:true,heroIntroPending:false});
    S.seen=[60];S.nstory.active={id:45,kind:"home"};
    if(chapterReady())throw Error('confession in progress');
    completeNstory();
    S.seen=[];S.homeActCounts.tv=1;
    if(chapterReady())throw Error('TV interaction is not the cohabitation episode');
    S.seen=[60];S.cohabOffer=60;if(chapterReady())throw Error('pending TV');
    S.cohabOffer=null;
    if(!chapterReady())throw Error('both stories finished');
    advanceAfterSleep(true,true);
    if(S.day!==21||S.day20Check!=="passed"||canAdvanceUncle()||S.m!==25||S.trips||S.aff!==60)throw Error('chapter jump');
  });
  await page.clock.runFor(500);
  await page.reload();
  await page.evaluate(()=>{
    Math.random=()=>0;S.outingMisses=2;
    for(const day of [21,22]){
      S.day=day;S.outingNotes={day,slots:[0,3],risk:[2,0],chosen:null};
      if(!noContact()||canAdvanceUncle()||makeOutingTrip(0,true).metUncle||makeOutingTrip(0,false).metUncle||
        /遭遇強叔|遇見強叔|不好.*預感/.test(outingNoteMenu()))throw Error("break "+day);
    }
    S.day=23;
    if(noContact()||!uncleAppearRoll(0))throw Error("resume");
    S.stageMeetings=1;S.m=UNCLE_STEP_MNEED[6]-appearMAmt()-1;
    if(canAdvanceUncle())throw Error("threshold was waived");
    S.m++;if(!canAdvanceUncle())throw Error("sixth blocked");
    delete S.nstory.read[45];if(canAdvanceUncle())throw Error("missing confession");
  });
  await page.clock.runFor(500);
  await page.evaluate(()=>{
    cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
    S=def();Object.assign(S,{day:20,aff:100,uncleStep:4,momIntroSeen:true,heroIntroPending:false,homeActToday:true,outToday:true,cohabToday:true});
    mq=[];busy=dayLock=backLock=mbLock=0;tab='';$('gameUI').inert=false;
    // Existing save with a bonus QTE in progress must still load.
    S.homeQte={id:"hair",sequence:homeDirectionQte.createSequence(8),index:0};save();
    resumeHomeQte();
  });
  await page.clock.runFor(350);

  const sequence=await page.evaluate(()=>S.homeQte.sequence);
  const press=d=>page.locator('#homeQte [data-dir="'+d+'"]').evaluate(el=>el.click());
  await press(sequence[0]);
  await page.reload();
  assert.equal(await page.evaluate(()=>S.homeQte.index),1);
  for(const dir of sequence.slice(1))await press(dir);
  await page.clock.runFor(500);
  assert(await page.evaluate(()=>S.homeActReaction==="hair"&&S.homeActCounts.hair===1&&S.aff===100));
  await page.evaluate(()=>continueReactionReading());
  await page.clock.runFor(350);
  await page.locator('#mb').click();await page.clock.runFor(350);
  await page.locator('#memoryStageSkip').click();await page.clock.runFor(500);
  if(await page.locator('#cohabOffer').isVisible())await page.locator('#cohabOfferSkip').click();
  else await page.locator('#cohabSkip').click();
  await page.clock.runFor(500);
  assert(await page.evaluate(()=>S.seen.includes(100)&&S.desire.value===10));
  await page.evaluate(()=>{
    cancelScenePresentation();
    S=def();Object.assign(S,{day:23,aff:100,m:31,uncleStep:5,momIntroSeen:true,heroIntroPending:false});
    S.nstory.read={1:true,20:true,45:true};S.seen=STORY.map(e=>e[0]);
    settleUncleMeeting(true);save();
  });
  await page.reload();
  assert(await page.evaluate(()=>S.uncleStep===5&&S.stageMeetings===1&&S.m===35&&canAdvanceUncle()&&validSaveState(S)));
  await page.evaluate(()=>{
    S.day=35;S.uncleStep=9;S.m=65;S.nstory.read[70]=true;
    delete S.stageMeetings;delete S.outingMisses;save();
  });
  await page.reload();
  assert(await page.evaluate(()=>S.stageMeetings===0&&S.m===65&&!canAdvanceUncle()));
  assert(await page.evaluate(()=>{S.day=36;return canAdvanceUncle()&&S.m===65}));
  assert.deepEqual(errors,[]);console.log('PASS chapter jump and deadline hair after reload');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());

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
    for(const [day,step,mode] of [[1,0,'lesson'],[21,5,'quiet']]){
      setup(day);S.uncleStep=step;
      const s=outingDeck.deck();
      check(mode+' active',outingDeck.mode()===mode);
      for(const id of [0,1,3,4])
        check(mode+' faces '+id,outingDeck.info(id,s).faces.join('')==='000000');
    }
    setup(5);S.uncleStep=1;
    const deck=outingDeck.deck();
    for(let b=1;b<=6;b++){
      deck.black=b;
      for(const id of [0,1,3,4]){
        const v=outingDeck.info(id,deck);
        check('faces '+id+'/'+b,v.blocked===(id===1&&b>=5)&&v.faces.length===6&&
          v.faces.filter(n=>n===2).length===b+Number(id===1&&b<5));
      }
    }
    for(const [n,gain] of [[1,1],[2,3],[3,6],[4,4],[5,10]]){
      setup(6);S.uncleStep=1;
      Math.random=()=>0;
      Object.assign(outingDeck.deck(),{flowers:n-1,bonus:1});
      const roll=outingDeck.commit(4);
      const trip=makeOutingTrip(4,false,roll);
      check('beach waits for return '+n,S.aff===45);
      outingDeck.settle(trip);
      outingDeck.settle(structuredClone(trip));
      check('beach reward once '+n,S.aff===45+gain&&!S.cards.flowers&&S.cards.bonus===(n>=4?2:1));
    }
    setup(6,99);S.uncleStep=1;
    Object.assign(outingDeck.deck(),{flowers:4,bonus:2,black:6});
    const last=outingDeck.commit(0);
    check('six black still protects cash-out',last.met&&S.aff===100&&S.cards.bonus===2);
    outingDeck.settle(makeOutingTrip(0,false,last));
    check('reset preserves earned bonus',S.cards.bonus===2&&S.cards.black===2&&!S.cards.flowers);
    setup(4);Object.assign(outingDeck.deck(),{flowers:3,black:3});
    const fixed=outingDeck.auto();
    outingDeck.settle(makeOutingTrip(fixed.place,true,fixed));
    check('fixed day protects flowers',fixed.met&&S.aff===51&&!S.cards.flowers&&S.cards.black===2);
    setup(5);S.uncleStep=1;
    S.cards={mode:'normal',hand:[{id:0,bad:false}],drawn:true,last:-1,checked:0,bonus:5};
    check('legacy bonus retained',outingDeck.valid(S.cards)&&outingDeck.deck().bonus===1);
    S.day++;
    check('legacy bonus survives overnight without new flowers',outingDeck.bonus(S)===1&&S.cards.flowers===0);
    const legacyTrip={id:3,metUncle:false,cardWhite:true};
    outingDeck.settle(legacyTrip);outingDeck.settle(legacyTrip);
    check('legacy in-flight reward only once',S.cards.bonus===2&&!S.cards.flowers&&!legacyTrip.cardWhite);
    setup(1);Math.random=()=>0;
    S.nstory.read={1:true,20:true,45:true,70:true};
    const days=[];
    for(let d=1;d<=35;d++){
      S.day=d;
      // Isolate the two windows and always pick the first face, even on the deadline.
      if(d===21){S.uncleStep=5;S.nstory.read[45]=true}
      const r=outingDeck.auto();
      outingDeck.settle({...r,id:r.place,metUncle:r.met,auto:true});
      if(r.met&&queueUncleStep(true))days.push(d);
    }
    check('no forced meeting on either deadline',days.join()==='4,9,14,19,23,28,33');
    const scores=[0,5,12,20,10,30,42,55,70,90,100];
    setup(6,100);
    S.nstory.read={1:true,20:true,45:true,70:true,100:true};
    S.nstory.milestones["10-return"]=true;
    S.seen=STORY.map(e=>e[0]);
    for(const [i,day] of [6,8,12,14,16,23,24,25,26,36,37].entries()){
      S.day=day;
      const previous=S.m;
      S.m=0;
      check("score independent "+(i+1),canAdvanceUncle());
      S.m=previous;
      if(day===36){
        S.seen=S.seen.filter(id=>id!==100);
        check("rain still requires hair",!canAdvanceUncle());
        S.seen.push(100);
      }
      check('one meeting advances '+(i+1),queueUncleStep(true)&&S.uncleStep===i+1&&S.m===scores[i]);
      check('delta '+day,daySummaryTotals().uncle===scores[i]-previous);
      if(day===16){
        showDaySummary(true,daySummaryTotals());
        check('decrease visible',!$('daySummaryUncle').hidden&&$('daySummaryUncleValue').textContent==='－10');
        hideDaySummary();S.pendingDayEnd=null;dayLock=0;
      }
      if(day===26){
        S.day=35;Math.random=()=>0;
        check("freeze",uncleAppearRoll(0)&&!queueUncleStep(true)&&S.m===70);
      }
      S=JSON.parse(JSON.stringify(S));
    }
    setup(23);S.uncleStep=5;S.nstory.read[45]=true;
    Math.random=()=>.99;
    check('scheduled reunion',outingDeck.auto().met);
    setup(10);S.uncleStep=2;S.outingMisses=4;Math.random=()=>0;
    check('old misses have no effect',!outingDeck.auto().met&&canAdvanceUncle());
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
    check("first chapter waits",S.nstory.uncleStartDay===9);
    advanceAfterSleep(true,true);
    check("next morning zero",S.day===9&&S.m===0);
    S.m=4;S.nstory.active={id:1,kind:"home"};completeNstory();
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
    S.m=0;if(!canAdvanceUncle())throw Error("sixth blocked");
    delete S.nstory.read[45];if(canAdvanceUncle())throw Error("missing confession");
  });
  await page.clock.runFor(500);
  await page.evaluate(()=>{
    cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
    S=def();Object.assign(S,{storyEdition:1,day:20,aff:100,uncleStep:4,momIntroSeen:true,heroIntroPending:false,homeActToday:true,outToday:true,cohabToday:true});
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
    S=def();Object.assign(S,{day:24,aff:100,m:31,uncleStep:6,momIntroSeen:true,heroIntroPending:false});
    S.nstory.read={1:true,20:true,45:true};S.seen=STORY.map(e=>e[0]);
    delete S.uncleScoreVersion;S.stageMeetings=1;S.dailyBase={day:24,m:24,aff:100};
    save();
  });
  await page.reload();
  assert(await page.evaluate(()=>S.uncleStep===6&&S.stageMeetings==null&&S.m===30&&daySummaryTotals().uncle===0&&canAdvanceUncle()&&validSaveState(S)));
  await page.evaluate(()=>{queueUncleStep(true);save()});
  await page.reload();
  assert(await page.evaluate(()=>S.uncleStep===7&&S.m===42&&daySummaryTotals().uncle===12));
  await page.evaluate(()=>{
    S.day=35;S.uncleStep=9;S.m=61;S.nstory.read[70]=true;
    delete S.uncleScoreVersion;delete S.outingMisses;save();
  });
  await page.reload();
  assert(await page.evaluate(()=>S.m===70&&!canAdvanceUncle()));
  assert(await page.evaluate(()=>{S.day=36;return canAdvanceUncle()&&S.m===70}));
  assert.deepEqual(errors,[]);console.log('PASS chapter jump and deadline hair after reload');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());

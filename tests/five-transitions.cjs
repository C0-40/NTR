const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),cp=require('node:child_process');
const {applyApprovedRainMessage}=require('./approved-rain-message.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'xiaoying-tongju-riji.html'),'utf8');
const prior=cp.execFileSync('git',['show','97a55f8:xiaoying-tongju-riji.html'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
assert(fs.readFileSync(path.join(root,'小櫻的同居日記.html')).equals(Buffer.from(source)));
for(const name of ['STORY','NSTORY','UNCLE_ARC','CHAT_THREADS','PLACES','PLACE_TH','FLAT_NIGHT','NIGHT']){
 const data=text=>JSON.parse(JSON.stringify(vm.runInNewContext('('+text.match(new RegExp('var '+name+'=(\\[.*?\\]);','s'))[1]+')',{OUTING_SECONDS:120})));
 const previousData=data(prior);
 if(name==='UNCLE_ARC')require('./approved-uncle-gates.cjs')(previousData);
 if(name==='NSTORY'){
  const rain=previousData.find(event=>event[0]===100);
  rain[2]=applyApprovedRainMessage(rain[2]);
 }
 if(name==='STORY'){
  const florist=fs.readFileSync(path.join(root,'docs/uncle-route-text-handoff-2026-12-08.md'),'utf8').match(/^小紅：花店的老闆娘說.+$/m)[0];
  const scene=previousData.find(event=>event[0]===40),anchor='小紅：當然，既然帶來了，就要好好照顧啊。';
  assert(scene[2].includes(anchor));
  scene[2]=scene[2].replace(anchor,anchor+'\n\n'+florist);
 }
 if(name==='PLACES')for(const id of [3,4])previousData[id][3]=0;
 if(name==='CHAT_THREADS'){
  previousData[0].publishDay=1;
  previousData[1].posts[3].who="Cyclebike2067";
  previousData[0].posts[0].meta='第1天・發佈';
 }
 assert.deepEqual(data(source),previousData,name);
}
assert.equal(source.match(/var ENDING_SCRIPT=(\{[\s\S]*?\n\});/)[1],prior.match(/var ENDING_SCRIPT=(\{[\s\S]*?\n\});/)[1]);
const server=http.createServer((req,res)=>{try{const file=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';res.setHeader('Content-Type',file.endsWith('.woff2')?'font/woff2':'text/html; charset=utf-8');res.end(fs.readFileSync(path.join(root,file)));}catch{res.writeHead(404);res.end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('sakura_presentation_v1',JSON.stringify({textSpeed:15,music:0,sfx:0,ambient:0})));
 await page.clock.install();await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:'+server.address().port);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
 async function fixture(extra={}){await page.evaluate(extra=>{
  cancelScenePresentation();resetMomReading();closePane();hideSqOpts();document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));$('gameUI').inert=false;
  S=def();Object.assign(S,{day:4,aff:60,momIntroSeen:true,heroIntroPending:false,cohabToday:true,...extra});S.seen=STORY.map(e=>e[0]);S.memSeen=MEMORIES.map(e=>e[0]);S.nstory.read=Object.fromEntries(NSTORY.map(e=>[e[0],true]));
  S.memPending=[];mq=[];tab='';busy=backLock=mbLock=dayLock=0;Math.random=()=>.99;ensureDailyBase();render(false);save();
 },extra);}
 const settle=async()=>{const name=await page.evaluate(()=>uiTransit.name);const delay={departure:820,returning:920,'cohab-enter':1850,'cohab-exit':1600,'memory-enter':620,'memory-exit':260,'day-advance':1500}[name]||80;await page.clock.runFor(delay);};
 for(const width of [320,390,430]){
  await page.setViewportSize({width,height:740});
  await fixture({pendingSq:0});
  assert(await page.locator('#qHomeBtn').isVisible());
  assert(await page.evaluate(()=>{
   const question=$('qHomeBtn').getBoundingClientRect(),plain=$('navAsk').getBoundingClientRect(),dialogue=$('dlg').getBoundingClientRect();
   const centerGap=Math.abs((question.left+question.right)/2-(dialogue.left+dialogue.right)/2);
   return centerGap<=1&&question.bottom<=dialogue.top&&dialogue.top-question.bottom<25&&question.right<plain.left;
  }));
 }
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.locator('#transitionContinue').count(),0);
 async function close(){await page.locator('#mb').click();await page.clock.runFor(80);}
 async function readDeparture(){
  if(await page.evaluate(()=>isTyping($('say'))))await page.locator('#dlg').press('Enter');
  await page.locator('#dlg').press('Enter');
 }
 await fixture();await page.evaluate(()=>go(todaysOutingNotes().slots[0]));
 assert(await page.locator('#dlg').isVisible());
 assert(await page.evaluate(()=>scenePresentation.phase==='departure-dialogue'&&!S.trip&&isTyping($('say'))&&!$('gameUI').classList.contains('fx-leave')));
 const decision=await page.evaluate(()=>S.roomTransit.trip);
 await page.locator('#dlg').press('Enter');
 assert(await page.evaluate(()=>scenePresentation.phase==='departure-dialogue'&&!S.trip&&!isTyping($('say'))));
 assert.equal(await page.locator('#say').textContent(),decision.depart);
 await page.reload();
 assert.equal(await page.evaluate(()=>scenePresentation.phase),'departure-dialogue');
 assert.deepEqual(await page.evaluate(()=>S.roomTransit.trip),decision);
 await readDeparture();
 assert(await page.evaluate(()=>scenePresentation.phase==='leaving'&&!S.trip&&$('gameUI').classList.contains('fx-leave')));
 assert(!await page.locator('#dlg').isVisible());
 await page.clock.runFor(390);
 assert(await page.locator('#tripInspect').isHidden());
 await page.clock.runFor(100);
 assert(await page.locator('#tripInspect').isVisible());
 assert(await page.locator('#roomTripProgress').isHidden());
 assert(await page.locator('.dock').isHidden());
 assert(await page.evaluate(()=>!S.trip&&getComputedStyle($('tripInspect')).animationName==='roomPlaqueHang'));
 await page.reload();assert.equal(await page.evaluate(()=>scenePresentation.phase),'leaving');await settle();
 assert.deepEqual(await page.evaluate(()=>[!!S.trip,$("nightPeek").open,S.trip.departureRead,S.outToday,S.trips,S.aff]),[true,false,true,true,0,60]);
 assert(await page.evaluate(()=>S.trip.clock.now===840&&!maskOpen()));
 assert.equal(await page.evaluate(()=>S.trip.depart),decision.depart);
 await page.reload();assert.equal(await page.locator('#mask.departure-window.on').count(),0);
 assert.equal(await page.evaluate(()=>$("gameUI").classList.contains("outing-shell")),false);
 console.log('PASS departure dialogue before exit, first-tap completion, reload in both phases, one decision and fresh action clock');
 await page.evaluate(()=>{
  window.arrivalSounds=[];
  const original=playGameAudio;
  playGameAudio=(kind,options)=>{window.arrivalSounds.push(kind);return original(kind,options)};
  S.trip.showDetails=true;S.trip.clock.arrival=1050;advanceOuting(S.trip,Infinity);back();render(false);
 });
 assert.deepEqual(await page.evaluate(()=>[S.trips,S.dEv.length,S.roomTransit.kind,S.trip]),[1,1,'return',null]);
 assert(await page.locator('#gameUI.return-home-arrival').isVisible());
 assert(await page.locator('#roomEntryLight').isVisible());
 assert(await page.locator('#dlg').isHidden());
 assert(await page.locator('#mask.return-window.on').isHidden());
 assert(!await page.evaluate(()=>arrivalSounds.includes('door')));
 await page.clock.runFor(130);
 assert.equal(await page.evaluate(()=>arrivalSounds.filter(kind=>kind==='door').length),1);
 assert(await page.locator('#av').evaluate(el=>{
  const animation=el.getAnimations().find(a=>a.animationName==='roomHomeArrival');
  if(!animation)return false;
  animation.pause();animation.currentTime=130;
  const hidden=Number(getComputedStyle(el).opacity)===0;
  animation.currentTime=690;
  return hidden&&Number(getComputedStyle(el).opacity)>.8;
 }));
 assert(await page.locator('#mask.return-window.on').isHidden());
 const night=await page.evaluate(()=>S.pendingObs.nightTxt);await page.reload();assert.equal(await page.evaluate(()=>S.trips),1);assert.equal(await page.evaluate(()=>scenePresentation.phase),'returning');assert.equal(await page.locator('#roomTripClock').textContent(),'17:30');assert.equal(await page.locator('#dlg').isVisible(),false);await settle();assert(await page.locator('#mask.return-window.on').isVisible());assert.equal(await page.locator('#dlg').isVisible(),false);assert.equal(await page.locator('#mp').textContent(),night);
 await close();assert.equal(await page.locator('#dlg').isVisible(),true);await page.reload();assert.equal(await page.evaluate(()=>S.trips),1);assert.equal(await page.evaluate(()=>S.pendingObs),null);assert.equal(await page.locator('#mask.return-window.on').count(),0);
 await fixture();
 await page.evaluate(()=>{goNow(0);back();render(false)});
 await settle();
 const originalNarrative=await page.locator('.returnNarrative').textContent();
 assert.equal(await page.locator('#obsBtn svg').evaluate(el=>getComputedStyle(el).stroke),'rgb(129, 62, 73)');
 await page.locator('#obsBtn').click();
 assert(await page.locator('#mask.return-window.return-fading').isVisible());
 assert.equal(await page.locator('.returnNarrative').textContent(),originalNarrative);
 await page.clock.runFor(310);
 assert(await page.locator('#mask.return-dim:not(.return-observing)').isVisible());
 assert(await page.locator('#mb').isDisabled());
 await page.clock.runFor(400);
 assert(await page.locator('#mask.return-observing.return-fading').isVisible());
 await page.clock.runFor(400);
 assert(await page.locator('.returnObservationText').isVisible());
 assert(await page.locator('#obsBtn').isHidden());
 assert(await page.locator('#mb').isEnabled());
 assert(await page.evaluate(()=>isTyping(returnReading.trace)));
 await page.locator('#mb').click();
 assert(await page.evaluate(()=>returnWindowOpen()&&!isTyping(returnReading.trace)&&returnReading.trace.textContent===returnReading.trTxt));
 await close();
 console.log('PASS return reload resumes presentation only, original home text, one settlement and no return reopen');
 for(const [uncleStep,now,mood,ms] of [[3,1110,'early',1150],[4,1200,'middle',1650],[10,1290,'late',2500]]){
  await fixture({uncleStep});
  await page.evaluate(now=>{goNow(0);S.trip.clock={now,arrival:now};back();render(false)},now);
  if(mood==='late')await page.reload();
  assert.deepEqual(await page.evaluate(()=>[S.roomTransit.returnMood,$('gameUI').dataset.lateReturn,$('gameUI').dataset.overdue,$('roomReturnHint').textContent]),[mood,mood,mood,'已遲到 '+(now-1080)+' 分鐘']);
  assert.equal(await page.locator('#roomTripClock').textContent(),Math.floor(now/60)+':'+String(now%60).padStart(2,'0'));
  assert(await page.locator('#av').evaluate(el=>el.getAnimations().some(a=>a.animationName==='lateEntrance')));
  assert.equal(await page.locator('#roomEntryLight').evaluate(el=>getComputedStyle(el).animationName),'doorLight');
  await page.evaluate(()=>{window.cues=[];if(window.cuesHooked)return;window.cuesHooked=true;const old=playGameAudio;playGameAudio=(k,...args)=>{if(['door','footsteps'].includes(k))cues.push(k);return old(k,...args)}});
  await page.clock.runFor(ms*.2);
  assert.deepEqual(await page.evaluate(()=>cues),[]);
  await page.clock.runFor(ms*.2);
  assert.deepEqual(await page.evaluate(()=>cues),['door']);
  await page.clock.runFor(ms*.2);
  assert.deepEqual(await page.evaluate(()=>cues),['door','footsteps']);
  assert(await page.locator('#mask.return-window.on').isHidden());
  assert(await page.locator('#dlg').isHidden());
  await page.clock.runFor(ms*.4+50);
  assert.deepEqual(await page.evaluate(()=>[S.trips,S.dEv.length,!!S.roomTransit,$('gameUI').hasAttribute('data-overdue')]),[1,1,false,false]);
  assert(await page.locator('#mask.return-window.on').isVisible());
  await close();
 }
 console.log('PASS three late return timings, entry animation, clock, door before footsteps, reload and one settlement');
 await fixture();
 const oldTrip=await page.evaluate(()=>{goNow(0);S.trip.departureRead=false;save();return S.trip});
 await page.reload();
 assert(await page.evaluate(()=>!S.trip&&scenePresentation.phase==='departure-dialogue'&&!maskOpen()));
 assert.deepEqual(await page.evaluate(()=>S.roomTransit.trip),oldTrip);
 await readDeparture();await settle();
 assert(await page.evaluate(()=>S.trip.departureRead&&S.outToday&&!S.trips));
 console.log('PASS an old unread departure resumes in the dialogue box');
 await fixture({day:23,stormStay:{phase:'night',day:23,nightShown:true}});await page.evaluate(()=>{startReturnPresentation();render(false)});assert.equal(await page.locator('#presentationHint').textContent(),'暴風雨之夜…');assert.equal(await page.locator('#transitionContinue').count(),0);assert.equal(await page.locator('.return-home-arrival').count(),0);await page.evaluate(()=>cancelScenePresentation());
 await fixture({outToday:true});await page.evaluate(()=>sleepDay());assert(await page.locator('#daySummary').isVisible());assert.equal(await page.locator('#daySummary').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(35, 28, 29)');assert.equal(await page.locator('#daySummary').evaluate(e=>getComputedStyle(e).backgroundImage.includes('rgba')),false);assert.equal(await page.locator('#daySummaryUncle').isVisible(),false);assert.equal(await page.evaluate(()=>S.aff),62);await page.locator('#daySummaryContinue').click();await page.clock.runFor(180);assert.equal(await page.evaluate(()=>uiTransit.name),'day-advance');assert.equal(await page.locator('.dayCalendar').evaluate(e=>getComputedStyle(e,'::after').content),'none');assert.equal(await page.locator('.dayCalendar').evaluate(e=>getComputedStyle(e,'::before').borderTopRightRadius),'7px');await settle();await page.clock.runFor(2000);assert.deepEqual(await page.evaluate(()=>[S.day,S.aff,S.lastDailyAffinityGrantedDay,S.pendingDayEnd]),[5,62,4,null]);
 await fixture();await page.evaluate(()=>{window.__dark=0;window.__dayDone=0;playDayAdvance(9,()=>__dark++,()=>__dayDone++)});await settle();await page.clock.runFor(2500);assert.deepEqual(await page.evaluate(()=>[__dark,__dayDone]),[1,1]);
 await fixture({outToday:true});await page.evaluate(()=>sleepDay());await page.locator('#daySummaryContinue').click();await page.clock.runFor(180);await page.reload();assert.equal(await page.evaluate(()=>uiTransit.name),'day-advance');await settle();assert.deepEqual(await page.evaluate(()=>[S.day,S.aff,S.lastDailyAffinityGrantedDay]),[5,62,4]);
 console.log('PASS opaque daily summary, clean calendar corners, automatic flip applies day/callback once and reload never grants a second bonus');
 await fixture({outToday:true,day:7,uncleStep:1});
 await page.evaluate(()=>{
   S.dEv=[{id:0,night:{day:S.day,aff:S.aff,lines:['測試'],beliefs:{},approach:-1}}];
   window.nightOpenedOverSummary=false;
   const dialog=$('nightPeek'),open=dialog.showModal.bind(dialog);
   dialog.showModal=function(){window.nightOpenedOverSummary=daySummaryOpen();open()};
   sleepDay();
 });
 await page.locator('#daySummaryContinue').click();
 assert(await page.evaluate(()=>{
   const summary=$('daySummary');
   return !summary.hidden&&summary.classList.contains('to-night-peek')&&getComputedStyle(summary).opacity==='1';
 }));
 await page.clock.runFor(180);
 assert(await page.evaluate(()=>{
   const dialog=$('nightPeek'),backdrop=getComputedStyle(dialog,'::backdrop');
   return window.nightOpenedOverSummary&&!daySummaryOpen()&&dialog.open&&backdrop.opacity==='1'&&backdrop.animationName==='none';
 }));
 console.log('PASS opaque summary-to-night handoff with the full-screen dialog opened before the summary is removed');

 await fixture();await page.evaluate(()=>startCohabEvent(30));assert(await page.locator('#cohabOffer').isVisible());await page.locator('#cohabOfferPlay').click();assert.equal(await page.evaluate(()=>uiTransit.name),'cohab-enter');await settle();
 assert.equal(await page.evaluate(()=>S.cohabScene.index),0);assert.equal(await page.evaluate(()=>scenePresentation.phase),'cohab-reading');await page.evaluate(()=>stopTyping($('cohabText'),true));assert.equal(await page.locator('#cohabText').textContent(),await page.evaluate(()=>cohabTurns(STORY[0])[0].text));
 await page.evaluate(()=>finishCohabScene());assert.equal(await page.evaluate(()=>S.cohabScene),null);assert.equal(await page.evaluate(()=>uiTransit.name),'cohab-exit');assert(await page.locator('#cohabSceneCurtain').isVisible());assert.equal(await page.locator('#cohabSceneCurtain').evaluate(e=>getComputedStyle(e).animationName),'cohabTimeCut');const beforeCut=await page.evaluate(()=>[S.day,S.aff,S.trips]);await page.clock.runFor(700);assert.equal(await page.evaluate(()=>scenePresentation.phase),'cohab-exiting');await page.clock.runFor(100);assert.equal(await page.evaluate(()=>scenePresentation.phase),'cohab-returning');assert.equal(await page.locator('#cohabPlay').isVisible(),false);assert(await page.locator('#cohabSceneCurtain').isVisible());assert.deepEqual(await page.evaluate(()=>[S.day,S.aff,S.trips]),beforeCut);await page.clock.runFor(650);assert.equal(await page.evaluate(()=>presentationHeld()),true);await page.clock.runFor(100);assert.equal(await page.evaluate(()=>presentationHeld()),false);assert.equal(await page.locator('#cohabSceneCurtain').isVisible(),false);await page.reload();assert.equal(await page.evaluate(()=>S.cohabScene),null);assert.equal(await page.locator('#cohabPlay').isVisible(),false);
 await fixture();await page.evaluate(()=>startCohabEvent(30));await page.locator('#cohabOfferPlay').click();await page.reload();assert.equal(await page.evaluate(()=>S.cohabScene.index),0);assert(await page.locator('#cohabOffer').isHidden());assert.equal(await page.evaluate(()=>scenePresentation.phase),'cohab-reading');
 console.log('PASS cohab playback after confirmation, first line not skipped, exit cleanup and reload');
 await fixture({aff:100});await page.evaluate(()=>{S.finalMemoryConfirmed=false;S.memSeen=S.memSeen.filter(id=>id!==95);S.memPending=[95];showMemoryReading(95,'notice')});await page.locator('#mb').focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>uiTransit.name),'memory-enter');await settle();await page.clock.runFor(50);assert.equal(await page.evaluate(()=>S.finalMemoryConfirmed),false);assert(await page.locator('#memoryStage').isVisible());
 assert(await page.locator('#memoryStageNext').isDisabled());
 await page.clock.runFor(1600);
 assert(await page.locator('#memoryStageNext').isEnabled());
 await page.evaluate(()=>{S.memoryReading.index=memoryStageTurns(memByAff(95)).findIndex(t=>t.reflection)-1;paintMemoryStage();stopTyping($('memoryStageText'),true);advanceMemoryStage()});
 assert(await page.locator('#memoryStage[data-beat="reflect"]').count());
 await page.clock.runFor(620);
 assert(await page.locator('#memoryStageNext').isDisabled());
 await page.clock.runFor(620);
 assert.equal(await page.locator('#memoryStageSpeaker').textContent(),'現在的阿祿');
 await page.evaluate(()=>{S.memoryReading.index=memoryStageTurns(memByAff(95)).length-1;paintMemoryStage();stopTyping($('memoryStageText'),true)});
 await page.locator('#memoryStageNext').click();assert(await page.locator('#memoryStage[data-closing]').count());await page.reload();assert.equal(await page.evaluate(()=>S.memoryReading.phase),'play');assert.equal(await page.evaluate(()=>S.memSeen.filter(id=>id===95).length),1);assert.equal(await page.evaluate(()=>S.finalMemoryConfirmed),false);
 await page.evaluate(()=>stopTyping($('memoryStageText'),true));await page.locator('#memoryStageNext').click();await page.clock.runFor(1520);assert(await page.locator('#memoryStage').isVisible());await page.clock.runFor(510);assert.equal(await page.evaluate(()=>S.finalMemoryConfirmed),true);assert.equal(await page.locator('#mask.on').count(),0);assert.equal(await page.locator('#gameUI').evaluate(e=>e.classList.contains('memory-framing')),false);
 console.log('PASS memory atmosphere/original body, automatic transition does not confirm reading, exit reload preserves explicit final-memory confirmation');
 for(const [width,height] of [[320,568],[390,844],[844,390]]){await page.setViewportSize({width,height});await fixture();await page.evaluate(()=>go(todaysOutingNotes().slots[0]));assert.equal(await page.locator('#transitionContinue').count(),0);await readDeparture();await settle();}
 await page.emulateMedia({reducedMotion:'reduce'});await fixture();await page.evaluate(()=>go(todaysOutingNotes().slots[0]));await readDeparture();await page.clock.runFor(5);assert.equal(await page.evaluate(()=>!!S.trip),true);assert.equal(await page.locator('#transitionContinue').count(),0);await page.evaluate(()=>{back();render(false)});await page.clock.runFor(5);assert(await page.locator('#mask.return-window.on').isVisible());
 assert.deepEqual(errors,[]);console.log('PASS removed acceleration control, mobile portrait/landscape, reduced motion, matching HTML, unchanged game data and no browser errors');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1)});

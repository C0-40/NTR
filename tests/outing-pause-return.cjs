const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const server=http.createServer((request,response)=>{
  try{
    const filename=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
    response.setHeader('Content-Type',filename.endsWith('.png')?'image/png':'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root,filename)));
  }catch{response.writeHead(404);response.end()}
});
(async()=>{
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try {
const p=await b.newPage({viewport:{width:360,height:740},reducedMotion:'reduce'});p.setDefaultTimeout(3000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+1000));await require('./open-game.cjs')(p, 'http://127.0.0.1:'+server.address().port+'/xiaoying-tongju-riji.html?test=1');
async function fixture(aff=60){await p.evaluate(aff=>{
cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));
$('gameUI').inert=false;S=def();Object.assign(S,{day:4,uncleStep:1,aff,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));S.memSeen=MEMORIES.map(x=>x[0]);S.memPending=[];tab='';mq=[];busy=backLock=mbLock=dayLock=0;
  S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();
},aff)}
await fixture();
const openNotes=()=>p.locator('.dock button[data-t="go"]').click();
await openNotes();
const slots=await p.evaluate(()=>S.outingNotes.slots);
assert.equal(new Set(slots).size,2);
await p.locator('#pane .pane-x').click();await openNotes();
assert.deepEqual(await p.evaluate(()=>S.outingNotes.slots),slots);
await p.reload();await openNotes();
assert.deepEqual(await p.evaluate(()=>S.outingNotes.slots),slots);
await p.locator('.outingNote').nth(1).click();await p.locator('#dlg').click();await p.clock.runFor(600);
assert.deepEqual(await p.evaluate(()=>[S.trip.id,S.outingNotes.chosen]),[slots[1],1]);
assert(await p.locator('#roomTripLabel').isVisible());assert.equal(await p.evaluate(()=>$("gameUI").classList.contains("outing-shell")),false);
assert(await p.locator('#roomTripProgress').isVisible());
assert.deepEqual(await p.locator('#tripInspect').evaluate(card=>{
 const css=getComputedStyle(card);
 return ['--paper','--ink','--berry'].map(name=>css.getPropertyValue(name).trim());
}),['#cebab0','#3a2626','#783939']);
assert(await p.locator('#tripInspect').evaluate(card=>{
  const flower=card.querySelector('.roomTripFlower'),title=$('roomTripLabel'),clock=$('roomTripClock');
  const progress=$('roomTripProgress'),bounds=card.getBoundingClientRect();
  return flower.getBoundingClientRect().left<bounds.left &&
    title.getBoundingClientRect().bottom<clock.getBoundingClientRect().top &&
    clock.getBoundingClientRect().bottom<progress.getBoundingClientRect().top &&
    parseFloat(getComputedStyle(clock).fontSize)>parseFloat(getComputedStyle(title).fontSize) &&
    getComputedStyle(clock).fontVariantNumeric==='tabular-nums';
}));
for(const [width,height] of [[320,568],[320,740],[390,740],[430,740]]){
await p.setViewportSize({width,height});
assert(await p.locator('#roomNap').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
await p.locator('#roomBathroom').click();await p.clock.runFor(100);
assert(await p.locator('#roomActionDialogue').evaluate(e=>{
  const r=e.getBoundingClientRect();
  return $('roomTripRail').getBoundingClientRect().bottom<r.top&&r.bottom<document.querySelector('.dock').getBoundingClientRect().top;
}));
await p.evaluate(()=>closeRoomActionDialogue());
}
await p.locator('#navChat').click();const remaining=await p.evaluate(()=>S.trip.forumRemaining);
await p.clock.runFor(90000);assert.equal(await p.evaluate(()=>tripSeconds()),Math.ceil(remaining/1000));assert(await p.locator('#forumPauseHint').isVisible());
await p.reload();assert(await p.locator('#roomTripLabel').isVisible());
assert(await p.evaluate(r=>S.trip.end-Date.now()<=r&&S.trip.end-Date.now()>r-1000,remaining));
await p.locator('#navChat').click();await p.locator('#chatClose').click();
await p.locator('#roomBathroom').click();await p.evaluate(()=>S.trip.end=Date.now()-1);await p.clock.runFor(1000);
assert(await p.locator('#roomActionDialogue').isVisible());
for(let i=0;i<9&&await p.locator('#roomActionDialogue').isVisible();i++){
  await p.locator('#roomActionDialogue').click();
  await p.clock.runFor(240);
}
assert(await p.locator('#mask.on.return-window').isVisible());
await p.locator('#mb').click();await p.clock.runFor(300);
assert.equal(await p.evaluate(()=>S.pendingObs),null);assert(await p.locator('.dock [data-t="go"]').isDisabled());
console.log('PASS room entry, mobile layout, forum pause/reload, deferred automatic return and one-time observation');
// Cross days using the selected slot saved before departure.
await fixture(60);await openNotes();
const firstPair=await p.evaluate(()=>S.outingNotes.slots);
await p.locator('.outingNote').nth(0).click();await p.locator('#dlg').click();await p.clock.runFor(600);
await p.locator('#roomNap').click();await p.locator('#outingNapSkip').click();await p.clock.runFor(1200);
await p.locator('#mb').click();await p.clock.runFor(300);
await p.reload();await p.clock.runFor(500);await p.locator('#sleepBtn').click();
for(let i=0;i<15&&!await p.evaluate(()=>daySummaryOpen());i++){
  await p.clock.runFor(500);
  if(await p.locator('#nightPeek').isVisible())await p.locator('#nightContinue').click();
  if(await p.locator('#mask.on #mb').isVisible())await p.locator('#mb').click();
}
assert(await p.evaluate(()=>daySummaryOpen()),'Manual outing reaches the nightly summary');
await p.locator('#daySummaryContinue').click();await p.clock.runFor(200);
await p.locator('#nightContinue').click();await p.clock.runFor(1600);
await p.reload();await openNotes();
const secondPair=await p.evaluate(()=>S.outingNotes.slots);
assert.equal(secondPair[1],firstPair[1]);assert(!firstPair.includes(secondPair[0]));
assert.equal(await p.locator('.outingNote').nth(1).locator('.outingCarriedLabel').textContent(),'上次留下');
assert.equal(await p.locator('.outingCarriedLabel').count(),1);
assert.equal(await p.locator('.outingHunch').count(),0);
await p.locator('#pane .pane-x').click();await p.locator('#sleepBtn').click();
const auto=await p.evaluate(()=>({id:S.sleepRun.autoTrip.id,chosen:S.outingNotes.chosen,slots:S.outingNotes.slots}));
assert.deepEqual(auto.slots,secondPair);assert.equal(auto.id,secondPair[auto.chosen]);
await p.reload();assert.deepEqual(await p.evaluate(()=>S.outingNotes.slots),secondPair);
console.log('PASS mobile note selection, persistence, same-slot carry, fresh destination and automatic outing');
await fixture();await p.evaluate(()=>{S.trip={id:0,place:'超市',end:Date.now()+1000,acts:[],showDetails:true,metUncle:false};render()});
await p.clock.runFor(2000);assert(await p.locator('#mask.on.return-window').isVisible());
console.log('PASS automatic return from status screen');
await fixture();
await p.emulateMedia({reducedMotion:'no-preference'});
await openNotes();await p.locator('.outingNote').first().click();await p.locator('#dlg').click();
await p.clock.runFor(370);
assert.equal(await p.evaluate(()=>$('gameUI').dataset.transition),'departure');
assert(await p.locator('#tripInspect').isHidden());
assert.equal(await p.locator('#av').evaluate(e=>{
  const animation=e.getAnimations().find(item=>item.animationName==='roomDeparture');
  if(animation?.effect.getTiming().duration!==360)return null;
  animation.finish();
  return Number(getComputedStyle(e).opacity);
}),0);
await p.clock.runFor(140);
assert(await p.locator('#gameUI.hanging-plaque #tripInspect').isVisible());
assert(await p.locator('#roomTripProgress').isHidden());
assert(await p.evaluate(()=>!S.trip));
await p.clock.runFor(360);
assert(await p.locator('#tripInspect').isVisible());
assert(await p.locator('#roomTripProgress').isVisible());
assert.equal(await p.locator('#roomOutingLight').evaluate(e=>{e.getAnimations().forEach(a=>a.finish());return getComputedStyle(e).opacity;}),'1');
assert.equal(await p.locator('#roomUneaseGoal').textContent(),'30');
assert(await p.locator('#roomUneaseGoal').isVisible());
await p.evaluate(()=>{S.unease=25;paintRoomTrip();});
await p.locator('#navChat').click();
assert(await p.locator('#roomPeekCue').isHidden());
await p.locator('#chatClose').click();
assert.equal(await p.locator('#roomPeekCue').textContent(),'今晚可窺探');
assert(await p.locator('#roomPeekCue').isVisible());
assert.equal(await p.locator('#roomUneaseGain').textContent(),'+5');
await p.clock.runFor(1700);
assert(await p.locator('#roomPeekCue').isHidden());
await p.locator('#navChat').click();await p.locator('#chatClose').click();
assert(await p.locator('#roomPeekCue').isHidden());
await p.evaluate(()=>{S.trip.end=Date.now()+14900;paintRoomTrip();});
assert(await p.locator('#tripInspect.return-soon.return-cue').isVisible());
assert(await p.locator('#roomTripProgress').evaluate(el=>getComputedStyle(el).animationIterationCount==='1'));
await p.clock.runFor(650);
assert(await p.locator('#tripInspect.return-soon').isVisible());
assert.equal(await p.locator('#tripInspect.return-cue').count(),0);
await p.locator('#navChat').click();await p.locator('#chatClose').click();
assert.equal(await p.locator('#tripInspect.return-cue').count(),0);
await p.evaluate(()=>{S.trip.end=Date.now()-1;paintRoomTrip();});
await p.clock.runFor(1300);
assert(await p.locator('#mask.on.return-window').isVisible());
await p.emulateMedia({reducedMotion:'reduce'});
await fixture();
await p.evaluate(()=>{S.nstory.read[1]=false;S.unease=20;goNow(0);});
assert.equal(await p.evaluate(()=>S.unease),35);
assert(await p.locator('#roomUneaseGoal').isHidden());
assert(await p.locator('#roomPeekCue').isHidden());
console.log('PASS empty-room handoff, one-shot final countdown accent, gated peek marker and real crossing feedback');
await fixture(38);
await p.evaluate(()=>{S.day=6;S.seen=[30,...NSTORY.map(x=>'n'+x[0])];S.cohabToday=true;S.memSeen=MEMORIES.map(x=>x[0]);S.outToday=false;Math.random=()=>.99;ensureDailyBase();save();sleepDay()});
for(let i=0;i<65&&!await p.evaluate(()=>daySummaryOpen());i++){
await p.clock.runFor(150);
await p.evaluate(()=>{busy=mbLock=0;if($("nightPeek").open)finishNightPeek();else if(automaticReviewOpen())continueAutomaticReview();else if(maskOpen())dismissMask()});
}
assert(await p.evaluate(()=>daySummaryOpen()));assert(await p.evaluate(()=>S.aff===40&&S.morningCohab.some(x=>x.id===40&&x.day===7)));
await p.reload();assert(await p.evaluate(()=>daySummaryOpen()&&S.morningCohab.length===1));
await p.locator('#daySummaryContinue').click();await p.clock.runFor(200);
assert(await p.locator('#nightSealedReason').isVisible());await p.locator('#nightContinue').click();await p.clock.runFor(1600);
assert(await p.locator('#cohabOffer').isVisible());assert(await p.evaluate(()=>S.day===7&&S.activeMorningCohab===40&&!S.cohabToday));
await p.reload();assert(await p.evaluate(()=>S.activeMorningCohab===40&&!S.cohabToday));
await p.locator('#cohabOfferSkip').click();await p.clock.runFor(300);assert(await p.evaluate(()=>!S.morningCohab.length&&!S.cohabToday));
await p.reload();assert(await p.evaluate(()=>!S.morningCohab.length&&!maskOpen()));
console.log('PASS sleep bonus unlock saved, delivered tomorrow, no quota consumption or duplicate replay');
await fixture(33);
await p.evaluate(()=>{S.day=6;S.memSeen=[20];S.memPending=[];S.outToday=false;Math.random=()=>.99;ensureDailyBase();save();sleepDay()});
for(let i=0;i<65&&!await p.evaluate(()=>daySummaryOpen());i++){
  await p.clock.runFor(150);
  await p.evaluate(()=>{busy=mbLock=0;if($("nightPeek").open)finishNightPeek();else if(automaticReviewOpen())continueAutomaticReview();else if(maskOpen())dismissMask()});
}
assert(await p.evaluate(()=>daySummaryOpen()&&S.aff===35&&!S.memPending.includes(35)&&!S.memSeen.includes(35)));
await p.locator('#daySummaryContinue').click();await p.clock.runFor(200);
assert(await p.locator('#nightSealedReason').isVisible());await p.locator('#nightContinue').click();await p.clock.runFor(1600);
assert(await p.evaluate(()=>S.day===7&&!S.memSeen.includes(35)&&!S.memoryReading&&!memoryUnlocked(memByAff(35))));
console.log('PASS sleep bonus does not award interaction memories on the same or next day');
assert.deepEqual(errors,[]);console.log('PASS no browser errors');
}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});

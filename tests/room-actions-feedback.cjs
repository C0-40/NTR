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
const p=await b.newPage({viewport:{width:360,height:740},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(3000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.clock.install();await require('./open-game.cjs')(p, 'http://127.0.0.1:'+server.address().port+'/xiaoying-tongju-riji.html');
async function fixture(aff=60){await p.evaluate(aff=>{
cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));
$('gameUI').inert=false;S=def();Object.assign(S,{day:4,aff,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));S.memSeen=MEMORIES.map(x=>x[0]);S.memPending=[];tab='';mq=[];busy=backLock=mbLock=dayLock=0;
  S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();
},aff)}

const panel=p.locator('#roomActionDialogue');
const bathroom=p.locator('#roomBathroom'),bathroomText=p.locator('#roomActionText');
async function finishReading(){
  for(let i=0;i<12&&await panel.isVisible();i++){
    await panel.tap();
    await p.clock.runFor(220);
  }
  assert(await panel.isHidden());
}
for(const affinity of [25,60]){
  await fixture(affinity);
  await p.evaluate(()=>{
    S.trip={id:0,place:'超市',showDetails:false,end:Date.now()+60000,acts:[],metUncle:false};
    S.outToday=true;S.optSeen.blank.jack='old';render();
  });
  const buttons=p.locator('.dock .roomDockAction');
  const positions=()=>buttons.evaluateAll(nodes=>nodes.map(node=>{
    const {x,y,width,height}=node.getBoundingClientRect();
    return [x,y,width,height];
  }));
  const initialPositions=await positions();
  await p.locator('#roomContact').click();await p.clock.runFor(4300);
  assert(await p.locator('#roomActionDialogue').isVisible());
  const replyBox=await p.locator('#roomActionBody').boundingBox();
  assert.equal(replyBox.height,104);
  if(await p.locator('#callSpeaker').isVisible()){
    assert((await p.locator('#callSpeaker').boundingBox()).y<replyBox.y);
  }
  assert.deepEqual(await positions(),initialPositions);
  assert.equal(await p.evaluate(()=>S.unease),0);
  assert.equal(await p.evaluate(()=>isTyping($('roomActionText'))),false);
  assert(await p.locator('#roomActionDialogue').evaluate(e=>e.classList.contains('is-phone-call')));
  assert.equal(await p.locator('.dock').evaluate(e=>e.inert),true);
  assert(!(await p.locator('#roomActionDialogue').innerText()).includes('輕觸繼續'));
  assert(!(await p.locator('#roomActionDialogue').innerText()).includes('按住暫停'));
  const text=await bathroomText.innerText();
  assert.equal(await p.locator('#roomActionStatus').innerText(),'已接通');
  assert.equal(await p.locator('#roomContact .roomDockLabel').textContent(),'打電話');
  assert.equal(await p.locator('#roomContact .roomDockState').innerText(),'已致電');
  assert(await p.locator('#roomUneaseGain').isHidden());
  const before=await p.evaluate(()=>tripMinutesLeft());assert.equal(before,115);
  await p.clock.runFor(16200);
  assert(await panel.isVisible());
  assert.equal(await bathroomText.innerText(),text);
  assert(await p.evaluate(before=>tripMinutesLeft()===before,before));
  await finishReading();
  assert(await p.locator('#roomContact').isDisabled());
  await p.evaluate(()=>blankActNow('call'));
  assert(await panel.isHidden());
  assert.equal(await p.evaluate(()=>tripMinutesLeft()),before);
  await bathroom.click();
  assert.equal(await panel.locator('b').innerText(),'阿祿');
  assert.equal(await bathroom.locator('.roomDockLabel').textContent(),'去廁所');
  assert.equal(await p.evaluate(()=>tripMinutesLeft()),100);
  assert.equal(await bathroom.locator('.roomDockState').innerText(),'不耗時');
  assert(await panel.evaluate(e=>e.classList.contains('is-bathroom-entry')));
  assert(await p.evaluate(()=>roomActionReading.active));
  await p.locator('#navChat').click();await p.clock.runFor(300);
  assert(await p.locator('#chatRoom.on').isVisible());
  assert(!(await p.locator('#roomActionDialogue').isVisible()));
  await p.locator('#chatClose').click();await p.clock.runFor(300);
  console.log('PASS call status, manual reading, action clock, blocked recall and direct actions at affinity '+affinity);
}
await fixture();
await p.evaluate(()=>goNow(0));
assert.equal(await p.locator('#roomUneaseValue').textContent(),'15／50');
await p.locator('#navChat').click();
assert.equal(await p.evaluate(()=>S.unease),20);
await p.locator('#chatClose').click();
await p.locator('#navChat').click();
await p.locator('#chatClose').click();
await p.reload();
assert.equal(await p.locator('#roomUneaseValue').textContent(),'20／50');
await p.locator('#navChat').click();
await p.locator('#chatClose').click();
assert.equal(await p.evaluate(()=>S.unease),20);
// Restore a saved pending call with the approved missed-call copy.
await p.evaluate(()=>{S.trip.pendingCall={text:OUTING_CALL_TEXT[0].missed[1],until:Date.now()+8000};resumeCallWait()});
await p.reload();
assert.equal(await p.evaluate(()=>S.unease),20);
await p.clock.runFor(await p.evaluate(()=>S.trip.pendingCall.until-Date.now()+50));
assert.equal(await p.locator('#roomUneaseValue').textContent(),'30／50');
assert.equal(await p.evaluate(()=>S.trip.uneaseSources.call),true);
assert.equal(await p.locator('#roomActionStatus').innerText(),'未接聽');
await finishReading();assert.equal(await p.locator('#roomUneaseGain').textContent(),'+10');
await p.reload();
await finishReading();assert(await p.locator('#roomContact').isDisabled());
assert.equal(await p.evaluate(()=>S.unease),30);
assert(await p.locator('#roomUneaseGain').isHidden());
assert.equal(await p.locator('#roomUneaseTrack').getAttribute('aria-valuenow'),'30');
assert(await p.locator('#roomUnease').evaluate(e=>{
  const {top,bottom}=e.getBoundingClientRect();
  return top>=Math.max($('dayClock').getBoundingClientRect().bottom,document.querySelector('.meterStack').getBoundingClientRect().bottom)&&
    bottom<$('tripInspect').getBoundingClientRect().top;
}));
console.log('PASS visible outing unease, forum only once, missed reply after reload and capped reread');

await fixture();
await p.evaluate(()=>{S.day=6;goNow(0);S.trip.metUncle=true;render()});
assert(await p.evaluate(()=>hasUncleOutingEvent(S.trip)));
await p.locator('#roomContact').click();
assert.equal(await p.evaluate(()=>S.unease),15);
await p.clock.runFor(4100);
assert.equal(await p.locator('#roomUneaseValue').textContent(),'25／50');
assert.equal(await p.evaluate(()=>S.trip.blankOnce.call),await p.evaluate(()=>UNCLE_ROUTE_CALLS[1]));
await finishReading();assert(await p.locator('#roomContact').isDisabled());
assert.equal(await p.evaluate(()=>S.unease),25);
assert.equal(await p.evaluate(()=>S.uncleStep),0);
console.log('PASS connected uncle-event reply adds once and does not advance the event');

await fixture();
await p.evaluate(()=>{
  goNow(0);S.unease=47;
  S.trip.pendingCall={text:OUTING_CALL_TEXT[0].missed[0],until:Date.now()+1500};
  resumeCallWait();
});
await p.clock.runFor(1600);
await finishReading();assert.equal(await p.locator('#roomUneaseGain').textContent(),'+3');
assert.equal(await p.evaluate(()=>S.unease),50);
await p.clock.runFor(1300);
assert(await p.locator('#roomUneaseGain').isHidden());
assert(await p.locator('#roomContact').isDisabled());
assert(await p.locator('#roomUneaseGain').isHidden());
assert.equal(await p.evaluate(()=>S.unease),50);

await fixture();
await p.evaluate(()=>{S.trip={id:0,place:'超市',showDetails:false,end:Date.now()+60000,acts:[],metUncle:false};S.outToday=true;S.optSeen.blank.jack='old';render()});
await p.locator('#roomBathroom').click();await p.clock.runFor(300);
await panel.focus();await p.keyboard.down('Space');await p.keyboard.down('Space');await p.clock.runFor(9000);
assert.equal(await p.evaluate(()=>roomActionReading.index),1);
assert(await panel.isVisible());await p.keyboard.up('Space');
await p.evaluate(()=>{advanceOuting(S.trip,Infinity);save()});await p.clock.runFor(600);
assert(await panel.isVisible());assert.equal(await p.locator('#mask.on').count(),0);
await p.clock.runFor(4000);assert(await panel.isVisible());
await p.reload();
assert.equal(await p.evaluate(()=>roomActionReading.index),1);
assert(await panel.isVisible());
await finishReading();await p.clock.runFor(4300);
assert(await p.locator('#mask.on.return-window').isVisible());
assert.equal(await p.evaluate(()=>S.trips),1);
console.log('PASS keyboard input, expired timer waits for reader across reload, return settles once');
await fixture();
await p.emulateMedia({reducedMotion:'no-preference'});
await p.evaluate(()=>{presentationPrefs.textSpeed=30;S.trip={id:0,end:Date.now()+60000,acts:[],metUncle:false};render()});
assert.equal(await p.locator('#roomTripLabel span').count(),5);
assert.equal(await p.locator('#roomTripLabel span').first().evaluate(e=>getComputedStyle(e).animationName),'outingLetterHop');
await p.locator('#roomBathroom').click();
assert(await p.locator('#roomActionText .typeInk').isVisible());
assert.equal(await p.locator('#roomActionNext').innerText(),'▾');
assert.equal(await p.locator('#roomActionNext').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
assert.equal(await p.locator('#roomActionDialogue').getAttribute('aria-label'),'去廁所，顯示全文');
await p.locator('#roomActionText').tap();
assert.equal(await p.evaluate(()=>roomActionReading.index),0);
assert.equal(await p.evaluate(()=>isTyping($('roomActionText'))),false);
await p.locator('#roomActionDialogue b').tap();
assert.equal(await p.evaluate(()=>roomActionReading.index),1);
assert(await p.locator('#roomActionText .typeInk').isVisible());
assert.equal(await p.locator('#roomTripLabel span').first().evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
await p.clock.runFor(22000);
assert(await panel.isVisible());
assert.equal(await p.evaluate(()=>roomActionReading.index),1);
await finishReading();
assert.equal(await p.locator('#roomTripLabel span').first().evaluate(e=>getComputedStyle(e).animationPlayState),'running');
console.log('PASS progressive text, no timed advance, looping and paused title animation');
const draft=fs.readFileSync(path.join(root,'docs/toilet-text-handoff-2026-12-06.md'),'utf8');
const draftBody=draft.split('## 5．')[1].split('## 6．')[0];
const expected=Object.fromEntries(draftBody.split(/^### .+$/m).slice(1).map((section,i)=>[
  ['early','middle','late'][i],section.split(/^#### 第[一二]則$/m).slice(1).map(text=>text.trim())
]));
assert.deepEqual(await p.evaluate(()=>OUTING_BATHROOM_TEXT),expected);
for(const lines of Object.values(expected))assert(lines.every(text=>text.split('\n\n').length===3));

await p.emulateMedia({reducedMotion:'reduce'});
await fixture();
p.on('dialog',dialog=>dialog.accept());
for(const [step,period,index] of [[3,'early',0],[0,'early',1],[3,'early',0],[4,'middle',0],[10,'middle',1],[4,'middle',0],[11,'late',0],[11,'late',1],[11,'late',0]]){
  await p.evaluate(({step,index})=>{
    closeRoomActionDialogue();busy=0;S.day=8;S.uncleStep=step;S.m=28;Math.random=()=>.1;
    S.trip=makeOutingTrip(0,false);S.outToday=true;
    if(step===3&&index===0)S.uncleStep=4;
    render();
  },{step,index});
  assert.equal(await p.evaluate(()=>S.trip.period),period);
  if(step===3)assert(await p.evaluate(()=>S.trip.metUncle&&!S.trip.outingText));
  const paragraphs=expected[period][index].split('\n\n');
  await bathroom.click();
  assert.equal(await bathroomText.textContent(),paragraphs[0]);
  assert.equal(await p.evaluate(()=>S.trip.blankOnce.jack),expected[period][index]);
  assert.equal(await p.locator('#roomActionDialogue').getAttribute('aria-label'),'去廁所，下一段');
  assert.deepEqual(await p.evaluate(()=>S.trip.acts),['jack']);
  assert.equal(await p.evaluate(period=>S.bathroomTextCycles[period],period),1-index);
  if(step===10){
    await panel.tap();
    await p.evaluate(()=>writeManualSave(3,createSaveRecord(S,Date.now())));
    await p.reload();
    await Promise.all([p.waitForNavigation(),p.evaluate(()=>loadSaveSlot(3))]);
    assert.equal(await bathroomText.textContent(),paragraphs[1]);
    await bathroom.click();
    assert.equal(await bathroomText.textContent(),paragraphs[0]);
    assert(!await panel.evaluate(e=>e.classList.contains('is-bathroom-entry')));
    assert.equal(await p.evaluate(period=>S.bathroomTextCycles[period],period),1-index);
  }
  for(let line=1;line<paragraphs.length;line++){
    await panel.tap();
    assert.equal(await bathroomText.textContent(),paragraphs[line]);
    assert.equal(await p.locator('#roomActionDialogue').getAttribute('aria-label'),line===paragraphs.length-1?'去廁所，收起':'去廁所，下一段');
  }
  await bathroomText.tap();await p.clock.runFor(220);
  assert(await p.locator('#roomActionDialogue').isHidden());
}
await fixture();
await p.evaluate(()=>{
  S.trip=makeOutingTrip(0,false);S.outToday=true;
  delete S.trip.period;
  S.trip.blankOnce={jack:'舊存檔已選定的原文'};
  render();
});
await p.reload();await bathroom.click();
assert.equal(await bathroomText.textContent(),'舊存檔已選定的原文');
assert.equal(await p.evaluate(()=>S.bathroomTextCycles),undefined);
console.log('PASS exact copy and paragraph playback, outing-stage boundaries, independent rotation, reread, manual/autosave and old cached text');
await fixture();
// Isolate the ordinary call from the fixed first encounter on day 4.
await p.evaluate(()=>{
  goNow(0,makeOutingTrip(0,false,{met:false}));S.trip.clock={now:1075,arrival:1170};S.unease=0;render(false)});
await p.locator('#roomContact').tap();await p.clock.runFor(4100);
assert(await p.evaluate(()=>S.trip.overduePending&&S.trip.blankOnce.call&&!S.trip.blankOnce.inquiry));
await finishReading();await p.clock.runFor(900);
assert.equal(await p.locator('#roomContact .roomDockLabel').textContent(),'致電詢問');
assert.equal(await p.locator('#roomContact .roomDockState').textContent(),'5 分鐘');
await p.evaluate(()=>{Math.random=()=>.19});
// Freeze the test clock so browser input latency cannot shorten the measured wait.
await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+1000)));
await p.locator('#roomContact').tap();
const pending=await p.evaluate(()=>S.trip.pendingCall);
assert(pending.inquiry);
assert.equal(await p.evaluate(()=>S.trip.pendingCall.until-Date.now()),7750);
await p.clock.resume();
await p.reload();assert.deepEqual(await p.evaluate(()=>S.trip.pendingCall),pending);
await p.clock.runFor(7800);
assert.equal(await panel.getAttribute('data-call-state'),'missed');
assert.deepEqual(await p.evaluate(()=>[S.trip.clock.now,S.unease,S.trip.blankOnce.inquiry,S.missedCallCycles[0]]),[1085,5,pending.text,1]);
await p.reload();
assert.equal(await bathroomText.textContent(),pending.text);
await finishReading();assert(await p.locator('#roomContact').isDisabled());
assert.deepEqual(await p.evaluate(()=>[S.trip.clock.now,S.unease,S.missedCallCycles[0]]),[1085,5,1]);
for(const [met,roll,miss] of [[false,.20,false],[true,.399,true],[true,.40,false]]){
 await fixture();
 await p.evaluate(([met,roll])=>{goNow(0);S.trip.clock={now:1090,arrival:1200};S.trip.metUncle=met;S.unease=0;render(false);Math.random=()=>roll},[met,roll]);
 await p.locator('#roomContact').tap();await p.clock.runFor(7800);
 assert.deepEqual(await p.evaluate(()=>[S.unease,S.trip.clock.now,!!S.trip.blankOnce.call,$('roomActionDialogue').dataset.callState]),[miss?5:0,1095,false,miss?'missed':'connected']);
 await finishReading();
}
console.log('PASS 17:55 boundary, second call, independent inquiry, exact miss thresholds, reload and one charge');
await fixture();
await p.evaluate(()=>{
  goNow(0);Math.random=()=>.99;
  for(const route of ["ordinary","uncle"])for(const period of ["early","middle","late"]){
    S.trip.period=period;S.trip.metUncle=route==="uncle";
    for(const index of [0,1,0]){
      if(pickInquiry(S.trip)!=="小紅："+INQUIRY_LINES[route][period][index])throw Error(route+period);
    }
  }
  save();
});
await p.reload();
assert.equal(await p.evaluate(()=>Object.keys(S.inquiryCycles).length),6);
assert(await p.evaluate(()=>{Math.random=()=>.99;return pickInquiry(S.trip)==="小紅："+INQUIRY_LINES.uncle.late[1]}));
console.log("PASS six independent inquiry rotations including reload");
assert.deepEqual(errors,[]);
}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});

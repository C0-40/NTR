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
await p.clock.install();await p.goto('http://127.0.0.1:'+server.address().port+'/xiaoying-tongju-riji.html');
async function fixture(aff=60){await p.evaluate(aff=>{
cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));
$('gameUI').inert=false;S=def();Object.assign(S,{day:4,aff,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));S.memSeen=MEMORIES.map(x=>x[0]);S.memPending=[];tab='';mq=[];busy=backLock=mbLock=dayLock=0;
  S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();
},aff)}

for(const affinity of [25,60]){
  await fixture(affinity);
  await p.evaluate(()=>{
    S.trip={id:0,place:'超市',showDetails:false,end:Date.now()+60000,acts:[],metUncle:false};
    S.outToday=true;S.optSeen.blank.jack='old';render();
  });
  await p.locator('#roomContact').click();await p.clock.runFor(1800);
  assert(await p.locator('#roomActionDialogue').isVisible());
  assert.equal(await p.evaluate(()=>S.unease),0);
  assert.equal(await p.evaluate(()=>isTyping($('roomActionText'))),false);
  assert(await p.locator('#roomActionDialogue').evaluate(e=>e.classList.contains('is-phone-call')));
  assert.equal(await p.locator('.dock').evaluate(e=>e.inert),false);
  assert(!(await p.locator('#roomActionDialogue').innerText()).includes('輕觸繼續'));
  assert(!(await p.locator('#roomActionDialogue').innerText()).includes('按住暫停'));
  const text=await p.locator('#roomActionText').innerText();
  await p.locator('#roomActionDialogue').hover();await p.mouse.down();await p.clock.runFor(9000);
  assert(await p.locator('#roomActionDialogue').isVisible());
  await p.mouse.up();await p.clock.runFor(7200);
  assert(!(await p.locator('#roomActionDialogue').isVisible()));
  await p.locator('#roomContact').click();await p.clock.runFor(300);
  assert.equal(await p.locator('#roomActionText').innerText(),text);
  await p.locator('#roomActionText').tap();
  await p.clock.runFor(220);
  assert(await p.locator('#roomActionDialogue').isHidden());
  await p.locator('#roomBathroom').click();await p.clock.runFor(300);
  assert.equal(await p.locator('#roomActionDialogue b').innerText(),'阿祿');
  assert(!(await p.locator('#roomActionDialogue').innerText()).includes('按住暫停'));
  assert(await p.evaluate(()=>roomActionReading.active));
  await p.locator('#navChat').click();await p.clock.runFor(300);
  assert(await p.locator('#chatRoom.on').isVisible());
  assert(!(await p.locator('#roomActionDialogue').isVisible()));
  await p.locator('#chatClose').click();await p.clock.runFor(300);
  console.log('PASS full text, timed dismissal, hold, cached reread and direct actions at affinity '+affinity);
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
await p.evaluate(()=>{S.trip.pendingCall={text:OUTING_CALL_TEXT[0].missed[1],until:Date.now()+1500};resumeCallWait()});
await p.reload();
assert.equal(await p.evaluate(()=>S.unease),20);
await p.clock.runFor(1600);
assert.equal(await p.locator('#roomUneaseValue').textContent(),'30／50');
assert.equal(await p.evaluate(()=>S.trip.uneaseSources.call),true);
await p.reload();
await p.locator('#roomContact').click();
assert.equal(await p.evaluate(()=>S.unease),30);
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
await p.clock.runFor(1600);
assert.equal(await p.locator('#roomUneaseValue').textContent(),'25／50');
assert.equal(await p.evaluate(()=>S.trip.blankOnce.call),await p.evaluate(()=>UNCLE_ROUTE_CALLS[1]));
await p.locator('#roomContact').click();
assert.equal(await p.evaluate(()=>S.unease),25);
assert.equal(await p.evaluate(()=>S.uncleStep),0);
console.log('PASS connected uncle-event reply adds once and does not advance the event');

await fixture();
await p.evaluate(()=>{S.trip={id:0,place:'超市',showDetails:false,end:Date.now()+60000,acts:[],metUncle:false};S.outToday=true;S.optSeen.blank.jack='old';render()});
await p.locator('#roomBathroom').click();await p.clock.runFor(300);
await p.locator('#roomActionDialogue').focus();await p.keyboard.down('Space');await p.clock.runFor(9000);
assert(await p.locator('#roomActionDialogue').isVisible());await p.keyboard.up('Space');
await p.evaluate(()=>S.trip.end=Date.now()-1);await p.clock.runFor(600);
assert(await p.locator('#roomActionDialogue').isVisible());assert.equal(await p.locator('#mask.on').count(),0);
await p.clock.runFor(16000);assert(await p.locator('#mask.on.return-window').isVisible());
console.log('PASS keyboard hold and automatic return after feedback');
await fixture();
await p.emulateMedia({reducedMotion:'no-preference'});
await p.evaluate(()=>{presentationPrefs.textSpeed=30;S.trip={id:0,end:Date.now()+60000,acts:[],metUncle:false};render()});
assert.equal(await p.locator('#roomTripLabel span').count(),5);
assert.equal(await p.locator('#roomTripLabel span').first().evaluate(e=>getComputedStyle(e).animationName),'outingLetterHop');
await p.locator('#roomBathroom').click();
assert(await p.locator('#roomActionText .typeInk').isVisible());
assert.equal(await p.evaluate(()=>roomActionReading.deadline),0);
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
assert(!(await p.locator('#roomActionDialogue').isVisible()));
assert.equal(await p.locator('#roomTripLabel span').first().evaluate(e=>getComputedStyle(e).animationPlayState),'running');
console.log('PASS progressive text, delayed auto-close, looping and paused title animation');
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
const bathroom=p.locator('#roomBathroom'),bathroomText=p.locator('#roomActionText');
for(const [step,period,index] of [[3,'early',0],[0,'early',1],[3,'early',0],[4,'middle',0],[10,'middle',1],[4,'middle',0],[11,'late',0],[11,'late',1],[11,'late',0]]){
  await p.evaluate(({step,index})=>{
    closeRoomActionDialogue();busy=0;S.day=8;S.uncleStep=step;S.m=28;Math.random=()=>.1;
    S.trip=makeOutingTrip(0,false);S.outToday=true;
    if(step===3&&index===0)S.uncleStep=4;
    render();
  },{step,index});
  assert.equal(await p.evaluate(()=>S.trip.period),period);
  if(step===3)assert(await p.evaluate(()=>S.trip.metUncle&&!S.trip.outingText));
  const sentences=expected[period][index].split('\n\n');
  if(period==='late'&&index===1){
    const [first,second]=sentences[1].split('。');
    sentences.splice(1,1,first+'。',second+'。');
  }
  await bathroom.click();
  assert.equal(await bathroomText.textContent(),sentences[0]);
  assert.equal(await p.evaluate(()=>S.trip.blankOnce.jack),expected[period][index]);
  assert.equal(await p.locator('#roomActionDialogue').getAttribute('aria-label'),'去廁所，下一句');
  assert.deepEqual(await p.evaluate(()=>S.trip.acts),['jack']);
  assert.equal(await p.evaluate(period=>S.bathroomTextCycles[period],period),1-index);
  if(step===10){
    await p.evaluate(()=>writeManualSave(3,createSaveRecord(S,Date.now())));
    await p.reload();
    await Promise.all([p.waitForNavigation(),p.evaluate(()=>loadSaveSlot(3))]);
    await bathroom.click();
    assert.equal(await bathroomText.textContent(),sentences[0]);
    assert.equal(await p.evaluate(period=>S.bathroomTextCycles[period],period),1-index);
  }
  for(let line=1;line<sentences.length;line++){
    const wait=await p.evaluate(()=>roomActionReading.deadline-Date.now());
    await p.clock.runFor(wait+30);
    assert.equal(await bathroomText.textContent(),sentences[line]);
    assert.equal(await p.locator('#roomActionDialogue').getAttribute('aria-label'),line===sentences.length-1?'去廁所，關閉':'去廁所，下一句');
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
console.log('PASS exact copy and sentence-by-sentence playback, outing-stage boundaries, independent rotation, reread, manual/autosave and old cached text');
assert.deepEqual(errors,[]);
}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});

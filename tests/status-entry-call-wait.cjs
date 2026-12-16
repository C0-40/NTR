const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),cp=require('node:child_process');
const {applyApprovedRainMessage}=require('./approved-rain-message.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'xiaoying-tongju-riji.html'),'utf8');
const prior=cp.execFileSync('git',['show','5a90fac:xiaoying-tongju-riji.html'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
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
const blankPool=text=>JSON.parse(text.match(/^var BLANK_TXT=(.+);$/m)[1]);
for(const key of ['msg','call'])assert.deepEqual(blankPool(source)[key],blankPool(prior)[key],key);
assert(!Object.hasOwn(blankPool(source),'jack'));
const handoff=fs.readFileSync(path.join(root,'docs/phone-text-handoff-2026-12-03.md'),'utf8');
function handoffLines(sectionNumber){
 const section=handoff.split('\n## '+sectionNumber+'. ')[1].split('\n## ')[0];
 return Object.fromEntries(section.split(/^### \d\.\d /m).slice(1).map(place=>{
  const name=place.split('\n')[0];
  const lines=Array.from(place.matchAll(/^【[^】]+】\n\n([^\n]+)/gm),match=>match[1]);
  return [name,lines];
 }));
}
const places=[[0,'超市'],[3,'公園'],[1,'商場'],[4,'海邊']];
const callPeriods=[['early',3],['middle',4],['late',11]];
const answered=handoffLines(3),missed=handoffLines(4);
const expectedCalls=Object.fromEntries(places.map(([id,place])=>{
 assert.equal(answered[place].length,3);
 assert.equal(missed[place].length,2);
 return [id,{answered:Object.fromEntries(callPeriods.map(([period],i)=>[period,answered[place][i]])),missed:missed[place]}];
}));
const route=fs.readFileSync(path.join(root,'docs/uncle-route-text-handoff-2026-12-08.md'),'utf8').split(/^## \d+\. /m);
const routeCalls=Object.fromEntries([1,2,8,9].map(step=>[step,route[step+3].split('### 電話｜接聽\n')[1].split(/^### /m)[0].trim()]));
for(const [id,name] of places){
 assert.deepEqual(route[15].split('### '+name+'\n')[1].split(/^### /m)[0].split(/^第[一二]則\n/m).slice(1).map(text=>text.trim()),expectedCalls[id].missed);
}
const server=http.createServer((req,res)=>{try{const file=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';res.setHeader('Content-Type',file.endsWith('.woff2')?'font/woff2':'text/html; charset=utf-8');res.end(fs.readFileSync(path.join(root,file)));}catch{res.writeHead(404);res.end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('sakura_presentation_v1',JSON.stringify({textSpeed:15,music:0,sfx:0,ambient:0})));
 await page.clock.install();await require('./open-game.cjs')(page, 'http://127.0.0.1:'+server.address().port);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
 assert.deepEqual(await page.evaluate(()=>OUTING_CALL_TEXT),expectedCalls);
 async function closeCall(){
  for(let i=0;i<10&&await page.locator('#roomActionDialogue').isVisible();i++){
   await page.evaluate(()=>stopTyping($("roomActionText"),true));
   await page.locator('#roomActionDialogue').click();
   await page.clock.runFor(240);
  }
  assert(await page.locator('#roomActionDialogue').isHidden());
 }
 async function fixture(aff=55,extra={}){await page.evaluate(({aff,extra})=>{
  cancelScenePresentation();resetMomReading();closePane();hideSqOpts();document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));$('gameUI').inert=false;
  S=def();Object.assign(S,{day:4,aff,momIntroSeen:true,heroIntroPending:false,cohabToday:true,...extra});S.seen=STORY.map(e=>e[0]);S.memSeen=MEMORIES.map(e=>e[0]);S.nstory.read=Object.fromEntries(NSTORY.map(e=>[e[0],true]));
  S.trip={uid:'test-trip',id:0,place:'超市',showDetails:false,departureRead:true,end:Date.now()+120000,acts:[],metUncle:false};S.outToday=true;mq=[];tab='';busy=backLock=mbLock=dayLock=0;ensureDailyBase();render(false);save();
 },{aff,extra});}
 async function locationFixture(id,step,cycles){
  await fixture(60,{uncleStep:step,missedCallCycles:cycles});
  await page.evaluate(id=>{
   Object.assign(S.trip,{id,place:PLACES[id][1]});
   assignOutingText(S.trip);render(false);save();
  },id);
 }
 for(const [id] of places){
  for(const [period,step] of callPeriods){
   await locationFixture(id,step,{[id]:1});
   await closeCall();await page.locator('#roomContact').click();
   await page.clock.runFor(4050);
   const saved=await page.evaluate(()=>[S.trip.blankOnce.call,S.missedCallCycles]);
   assert.deepEqual(saved,[expectedCalls[id].answered[period],{[id]:1}]);
  }
 }
 console.log('PASS 20 exact approved texts, all 12 ordinary answered results, no advancement of missed counters');

 // Supply a missed verdict only in the test. Live ordinary calls still connect.
 let cycles;
 for(const [id,step,index] of [[0,3,0],[4,4,0],[0,4,1],[0,11,0],[4,11,1],[3,3,0],[3,4,1],[1,4,0],[1,11,1]]){
  await locationFixture(id,step,cycles);
  await page.evaluate(()=>{
   const original=pickCallText;
   try{pickCallText=trip=>original(trip,false);$('roomContact').click();}
   finally{pickCallText=original;}
  });
  const chosen=expectedCalls[id].missed[index];
  cycles={...cycles,[id]:1-index};
  const pending=await page.evaluate(()=>[S.trip.pendingCall.text,S.missedCallCycles]);
  assert.deepEqual(pending,[chosen,cycles]);
  await page.clock.runFor(500);
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>[S.trip.pendingCall.text,S.missedCallCycles]),pending);
  await page.clock.runFor(7300);
  await closeCall();assert(await page.locator('#roomContact').isDisabled());
  assert.deepEqual(await page.evaluate(()=>[S.trip.blankOnce.call,S.missedCallCycles]),pending);
 }
 console.log('PASS simulated misses rotate independently 1→2→1 across periods, preserving pending and repeated results');

 let routeCycles={0:1};
 for(const [step,id,index] of [[1,0],[2,1],[3,0,1],[4,4,0],[5,0,0],[6,3,0],[7,4,1],[8,3],[9,1],[11,1,0]]){
  await fixture(60,{day:step===10?36:24,stageMeetings:[3,6,8,11].includes(step)?1:0,m:90,uncleStep:step-1,uncleStarted:step>1,missedCallCycles:routeCycles});
  await page.evaluate(({step,id})=>{
   S.m=UNCLE_STEP_MNEED[step];
   S.nstory.milestones['10-return']=true;
   Object.assign(S.trip,{id,place:PLACES[id][1],metUncle:true,routeTextVersion:UNCLE_ROUTE_TEXT_VERSION});
   addOutingUnease(S.trip,"outing");save();
  },{step,id});
  assert(await page.evaluate(()=>canAdvanceUncle()),'Stage '+step+' can advance');
  const expected=index===undefined?routeCalls[step]:expectedCalls[id].missed[index];
  if(index!==undefined)routeCycles={...routeCycles,[id]:1-index};
  const before=await page.evaluate(()=>[S.uncleStep,S.aff,S.m,S.desire]);
  await closeCall();await page.locator('#roomContact').click();
  assert.deepEqual(await page.evaluate(()=>[S.trip.pendingCall.text,S.missedCallCycles]),[expected,routeCycles]);
  if(step===3||step===9){await page.clock.runFor(500);await page.reload();assert.equal(await page.evaluate(()=>S.trip.pendingCall.text),expected);}
  await page.clock.runFor(7900);
  assert.equal(await page.locator('#roomActionStatus').textContent(),index===undefined?'已接通':'未接聽');
  for(const [i,paragraph] of expected.split(/\n\s*\n/).entries()){
   if(i)await page.locator('#roomActionDialogue').click();
   await page.evaluate(()=>stopTyping($('roomActionText'),true));
   assert.equal(await page.locator('#roomActionText').textContent(),paragraph.replace(/^小紅：/,""));assert.equal(await page.locator("#callSpeaker").isVisible(),paragraph.startsWith("小紅："));
  }
  await closeCall();assert(await page.locator('#roomContact').isDisabled());
  assert.deepEqual(await page.evaluate(()=>[S.trip.blankOnce.call,S.missedCallCycles,S.unease]),[expected,routeCycles,25]);
  assert.deepEqual(await page.evaluate(()=>[S.uncleStep,S.aff,S.m,S.desire]),before);
 }
 console.log('PASS stage-specific call copy, shared per-place miss rotation, exact multi-paragraph answers, one-time unease and reload');
 await fixture();assert(await page.locator('#roomTripProgress').isVisible());
 assert.equal(await page.locator('#tripInspect').evaluate(el=>el.tagName),'DIV');
 await page.clock.runFor(15000);
 await page.evaluate(()=>paintRoomTrip());
 assert.equal(await page.locator('#roomTripProgress').evaluate(el=>el.value),0);
 assert.equal(await page.locator('#roomTripProgress').evaluate(el=>el.getBoundingClientRect().height),10);
 await page.evaluate(()=>{S.trip.clock.now=1050;paintRoomTrip()});
 assert(await page.locator('#tripInspect').evaluate(el=>el.classList.contains('return-soon')));
 await fixture(24);await page.evaluate(()=>{delete S.trip.clock;S.trip.viewTransit={kind:'enter',remaining:83000};S.trip.showDetails=true;save()});await page.reload();
 assert.equal(await page.evaluate(()=>tripMinutesLeft()),180);assert.equal(await page.evaluate(()=>S.trip.showDetails),false);
 assert(!await page.locator('#nightPeek').isVisible());
 console.log('PASS daytime timer and old inspection save migration');
 await fixture(60);await closeCall();await page.locator('#roomContact').click();assert.equal(await page.locator('#roomActionText').textContent(),'撥號中…');assert.equal(await page.evaluate(()=>scenePresentation.phase),'phone-wait');assert(await page.locator('#roomContact').isDisabled());
 const pending=await page.evaluate(()=>({...S.trip.pendingCall})),height=await page.locator('#roomActionDialogue').evaluate(e=>e.getBoundingClientRect().height);
 assert(pending.until-await page.evaluate(()=>Date.now())>=2000);const stats=await page.evaluate(()=>[S.day,S.aff,S.m,S.uncleStep,S.ending]);await page.evaluate(()=>blankActNow('call'));assert.deepEqual(await page.evaluate(()=>({...S.trip.pendingCall})),pending);await page.clock.runFor(1000);assert.equal(await page.locator('#roomActionText').textContent(),'撥號中…');assert.equal(await page.evaluate(()=>S.trip.blankOnce.call),undefined);
 await page.clock.runFor(3100);assert.equal(await page.evaluate(()=>presentationHeld()),false);assert.equal(await page.evaluate(()=>S.trip.blankOnce.call),pending.text);assert.equal(await page.evaluate(()=>S.trip.acts.filter(id=>id==='call').length),1);assert.equal(await page.locator('#roomActionDialogue').evaluate(e=>e.getBoundingClientRect().height),height);await page.evaluate(()=>stopTyping($('roomActionText'),true));assert.equal(await page.locator('#roomActionText').textContent(),pending.text.replace(/^小紅：/,"").split(/\n\s*\n/)[0]);assert.deepEqual(await page.evaluate(()=>[S.day,S.aff,S.m,S.uncleStep,S.ending]),stats);
 await closeCall();assert(await page.locator('#roomContact').isDisabled());assert.equal(await page.evaluate(()=>S.trip.pendingCall),undefined);assert.equal(await page.evaluate(()=>scenePresentation.phase),'');assert.equal(await page.evaluate(()=>S.trip.acts.filter(id=>id==='call').length),1);assert(await page.locator('#roomActionDialogue').isHidden());
 console.log('PASS first phone waits 2–4s, repeated press cannot reroll/restart, fixed-height text result, spent phone stays locked');
 await fixture(60);await closeCall();await page.locator('#roomContact').click();const cached=await page.evaluate(()=>({...S.trip.pendingCall}));await page.clock.runFor(500);await page.reload();assert.equal(await page.locator('#roomActionText').textContent(),'撥號中…');assert.deepEqual(await page.evaluate(()=>({...S.trip.pendingCall})),cached);await page.clock.runFor(3600);assert.equal(await page.evaluate(()=>S.trip.blankOnce.call),cached.text);assert.equal(await page.evaluate(()=>S.trip.acts.filter(id=>id==='call').length),1);await page.reload();assert.equal(await page.evaluate(()=>S.trip.pendingCall),undefined);await closeCall();assert(await page.locator('#roomContact').isDisabled());assert.equal(await page.evaluate(()=>scenePresentation.phase),'');
 console.log('PASS pending call resumes remaining wait/result after reload, completed result remains cached once');
 await fixture(24);
 assert(await page.locator('#roomContact').isDisabled());
 assert.equal(await page.locator('#roomContact').getAttribute('aria-label'),'打電話，親密度 25 解鎖');
 assert.equal(await page.locator('#roomContact .roomDockState').textContent(),'25 解鎖');
 await page.evaluate(()=>blankActNow('call'));
 assert.equal(await page.evaluate(()=>S.trip.pendingCall),undefined);

 await fixture(25);
 await page.evaluate(()=>{
  S.trip.blankOnce={msg:'舊訊息'};
  S.trip.acts=['msg'];
  save();
 });
 await page.reload();
 await page.evaluate(()=>blankActNow('msg'));
 assert(!await page.locator('#roomActionDialogue').isVisible());
 assert.equal(await page.locator('#roomContact .roomDockState').innerText(),'5 分鐘');
 await closeCall();await page.locator('#roomContact').click();
 assert.equal(await page.evaluate(()=>scenePresentation.phase),'phone-wait');
 await page.clock.runFor(4050);
 assert(await page.evaluate(()=>S.trip.blankOnce.call&&S.trip.blankOnce.call!==S.trip.blankOnce.msg));
 assert(await page.locator('#roomActionDialogue').evaluate(e=>e.classList.contains('is-phone-call')));
 await fixture(100,{endingFlow:{version:1,route:'confess',stage:'days',dayIndex:1}});await closeCall();await page.locator('#roomContact').click();await page.clock.runFor(7800);assert.equal(await page.evaluate(()=>S.trip.blankOnce.call),await page.evaluate(()=>ENDING_SCRIPT.confessCall));assert.equal(await page.evaluate(()=>S.endingFlow.route),'confess');
 await fixture(100,{day:21,m:90,uncleStep:4,uncleStarted:true});await page.evaluate(()=>{S.trip.metUncle=true;S.trip.clock.now=S.trip.clock.arrival-5;save()});await closeCall();await page.locator('#roomContact').click();await page.clock.runFor(700);assert.equal(await page.evaluate(()=>S.trips),0);
 assert.equal(await page.evaluate(()=>S.trip.pendingCall.text),await page.evaluate(()=>pickBlank('call')));
 await page.clock.runFor(3500);await page.evaluate(()=>closeRoomActionDialogue());await page.clock.runFor(1400);assert.equal(await page.evaluate(()=>S.trips),1);assert.equal(await page.evaluate(()=>S.uncleStep),5);
 console.log('PASS phone opens at affinity 25, old message saves can call, original confession phone body retained, expiring outing still advances uncle story once after feedback');
 await page.setViewportSize({width:320,height:568});
 await fixture(60);
 await page.evaluate(()=>{
   presentationPrefs.textSpeed=60;
   S.trip.pendingCall={text:OUTING_CALL_TEXT[0].answered.early,until:Date.now()};
   finishCallWait();
 });
 const anchor=()=>page.evaluate(()=>['.callPortrait','#callSpeaker','#roomActionBody','#roomActionText'].map(selector=>{
   const e=document.querySelector(selector),r=e.getBoundingClientRect();return [r.top,r.height]
 }));
 const layout=await anchor();
 assert.equal(await page.locator('#callSpeaker').innerText(),'小紅');
 assert(await page.locator('#roomActionText').evaluate(el=>el.offsetHeight>parseFloat(getComputedStyle(el).lineHeight)));
 await page.clock.runFor(950);
 assert.deepEqual(await anchor(),layout);
 await page.evaluate(()=>stopTyping($('roomActionText'),true));
 assert.deepEqual(await anchor(),layout);
 console.log('PASS stable multiline phone entry and speaker placement');
 await page.emulateMedia({reducedMotion:'reduce'});await fixture(60);await closeCall();await page.locator('#roomContact').click();await page.clock.runFor(1000);assert.equal(await page.locator('#roomActionText').textContent(),'撥號中…');await page.clock.runFor(3100);assert.equal(await page.evaluate(()=>S.trip.pendingCall),undefined);
 for(const [width,height] of [[320,568],[390,844],[740,360]]){
  await page.setViewportSize({width,height});await fixture(60);await closeCall();await page.locator('#roomContact').click();
  const panel=page.locator('#roomActionDialogue');
  for(const elapsed of [0,4100]){
   if(elapsed)await page.clock.runFor(elapsed);
   const bounds=await panel.boundingBox();
   const frame=await page.locator('.gameFrame').boundingBox();
   assert(Math.abs(bounds.height-frame.height)<10&&Math.abs(bounds.width-frame.width)<10,JSON.stringify({bounds,frame}));
   assert(await panel.evaluate(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1));
   assert(await page.locator(".callPortrait").evaluate(e=>getComputedStyle(e).backgroundImage.includes("sil-hero-av.png")));
   assert(await page.locator('.callPortrait').isVisible());
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS reduced motion, fixed phone layout on mobile, matching HTML, approved prose and no browser errors');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1)});

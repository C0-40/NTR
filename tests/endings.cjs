const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),cp=require('node:child_process');
const {applyApprovedRainMessage}=require('./approved-rain-message.cjs');
const root=path.resolve(__dirname,'..');
const source=fs.readFileSync(path.join(root,'xiaoying-tongju-riji.html'),'utf8');
assert(fs.readFileSync(path.join(root,'小櫻的同居日記.html')).equals(Buffer.from(source)),'HTML mirrors');
function arrayData(text,name){
 const match=new RegExp('\\b'+name+'\\s*=\\s*\\[').exec(text);assert(match,name);
 const start=text.indexOf('[',match.index);let depth=0,quote=null,escape=false;
 for(let i=start;i<text.length;i++){const c=text[i];if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote=null;continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='[')depth++;if(c===']'&&--depth===0)return JSON.parse(JSON.stringify(vm.runInNewContext(text.slice(start,i+1),{OUTING_SECONDS:120})));}throw Error(name);
}
const previous=cp.execFileSync('git',['show','f14e2b4:xiaoying-tongju-riji.html'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
for(const name of ['STORY','NSTORY','UNCLE_ARC','PLACES','PLACE_TH','NEAR_SAY','SOFT','HOME','FLAT_NIGHT','NIGHT','SQ','QA']){
 const expected=arrayData(previous,name);
 if(name==='UNCLE_ARC')require('./approved-uncle-gates.cjs')(expected);
 if(name==='NSTORY'){
  const rain=expected.find(event=>event[0]===100);
  rain[2]=applyApprovedRainMessage(rain[2]);
 }
 if(name==='STORY'){
  const florist=fs.readFileSync(path.join(root,'docs/uncle-route-text-handoff-2026-12-08.md'),'utf8').match(/^小紅：花店的老闆娘說.+$/m)[0];
  const scene=expected.find(event=>event[0]===40),anchor='小紅：當然，既然帶來了，就要好好照顧啊。';
  assert(scene[2].includes(anchor));
  scene[2]=scene[2].replace(anchor,anchor+'\n\n'+florist);
 }
 if(name==='PLACES')for(const id of [3,4])expected[id][3]=0;
 assert.deepEqual(arrayData(source,name),expected,'Unrelated data '+name);
}
const oldThreads=arrayData(previous,'CHAT_THREADS'),threads=arrayData(source,'CHAT_THREADS');
oldThreads[0].publishDay=1;
oldThreads[1].posts[3].who="Cyclebike2067";
oldThreads[0].posts[0].meta='第1天・發佈';
assert.deepEqual(threads.slice(0,12),oldThreads.slice(0,12),'Earlier approved posts');
for(const i of [13,14])assert.deepEqual(threads[i],{...oldThreads[i],retired:true});
assert.deepEqual({...threads[12],posts:[]},{...oldThreads[12],posts:[]});
const approved=fs.readFileSync(path.join(root,'docs/endings-approved-2026-11-27.md'),'utf8');
const sections={};for(const m of approved.matchAll(/^### (4\.\d+) [^\n]+\n([\s\S]*?)(?=^### 4\.|^## 5|$$(?![\s\S]))/gm))sections[m[1]]=[...m[2].matchAll(/```text\n([\s\S]*?)\n```/g)].map(x=>x[1]);
function parsePosts(text){return [...text.matchAll(/^([^\n：]+)：\n+([\s\S]*?)(?=^[^\n：]+：\n|$(?![\s\S]))/gm)].map(m=>({who:m[1],body:m[2].trim()}));}
const finalPost=fs.readFileSync(path.join(root,'docs/ending-final-post-approved-2026-11-27.md'),'utf8').split('## 正式宣佈，F子已經是我的女人了\n')[1];
assert.deepEqual(threads[12].posts,parsePosts(finalPost));assert.equal(threads[12].posts.length,17);
assert(threads[12].posts.findIndex(p=>p.body.includes('燒傷'))>10,'Scar clue remains late');
assert.deepEqual(threads[15].posts,parsePosts(sections['4.5'][0]));
assert.equal(threads[15].ending,3);assert.equal(threads.length,16);
const server=http.createServer((req,res)=>{try{const file=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';res.setHeader('Content-Type',file.endsWith('.woff2')?'font/woff2':'text/html; charset=utf-8');res.end(fs.readFileSync(path.join(root,file)));}catch{res.writeHead(404);res.end();}});
(async()=>{await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install();await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:'+server.address().port);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
 const data=await page.evaluate(()=>ENDING_SCRIPT);
 const night=fs.readFileSync(path.join(root,'docs/confession-third-night-approved-2026-11-27.md'),'utf8').match(/```text\n([\s\S]*?)\n```/)[1];
 assert.equal(data.confessNight,night,'Latest third-night draft is verbatim');
 const oldEndingSource=cp.execFileSync('git',['show','fdff635:xiaoying-tongju-riji.html'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
 const oldEndingData=JSON.parse(oldEndingSource.match(/var ENDING_SCRIPT=(\{[\s\S]*?\n\});/)[1]);
 const {confessNight,...unchangedEndings}=data;
 assert.deepEqual(unchangedEndings,oldEndingData,'Other endings and three-day daily prose remain unchanged');
 const exact={prelude:['4.1',0],reveal:['4.2',0],truthMonth:['4.3',0],truthFinal:['4.4',0],truthForum:['4.5',0],denial:['4.6',0],confessionChoice:['4.7',0],accept:['4.8',0],confessCall:['4.9',1],confessBathroom:['4.9',2],leave:['4.10',0],giftInvite:['4.11',0],giftArrive:['4.11',1],giftDoor:['4.11',2],early:['4.12',0]};
 for(const [key,[section,index]] of Object.entries(exact))assert.equal(data[key],sections[section][index],key);
 for(const [key,section,index] of [['truthBefore','4.3',1],['truthAfter','4.3',2],['confessHome','4.9',0],['confessThoughts','4.9',3]])assert.deepEqual(data[key],sections[section][index].split('\n\n'),key);
 assert.deepEqual(data.confessBeliefs,Object.fromEntries(['alu','uncle','intimacy'].map((key,i)=>[key,sections['4.9'][i+4]])));
 console.log('PASS every approved ending paragraph, unchanged mainline and return prose and final post/afterword');
 async function fixture(extra={}){await page.evaluate(extra=>{
  cancelScenePresentation();resetMomReading();closePane();hideSqOpts();document.querySelectorAll('#mask,#momPhone,#chatRoom,#endingPhone').forEach(e=>e.classList.remove('on'));$('gameUI').inert=false;
  S=def();Object.assign(S,{day:30,aff:100,m:100,uncleStep:11,uncleStarted:true,momIntroSeen:true,heroIntroPending:false,finalMemoryConfirmed:true,lateOutingCompleted:true,...extra});
  S.seen=STORY.map(e=>e[0]);S.memSeen=MEMORIES.map(e=>e[0]);S.cohabToday=true;S.outToday=true;
  migrateNstory();S.nstory.read=Object.fromEntries(NSTORY.map(e=>[e[0],true]));S.nstory.milestones={'10-return':true};S.nstory.legacyBefore=11;
  tab='';mq=[];busy=backLock=mbLock=dayLock=0;scenePresentation.phase='';Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();save();
 },extra);}
 async function state(){return page.evaluate(()=>({day:S.day,ending:S.ending,done:S.endingDone,stage:S.endingFlow&&S.endingFlow.stage,route:S.endingFlow&&S.endingFlow.route,dayIndex:S.endingFlow&&S.endingFlow.dayIndex,aff:S.aff,mask:$('mask').className,mq:mq.length,held:presentationHeld(),lock:dayLock,sleep:S.sleepRun&&S.sleepRun.phase}));}
 async function scene(stage){assert.equal((await state()).stage,stage);let count=0;while((await state()).stage===stage){assert(++count<100,'scene loop '+stage);await page.evaluate(()=>{stopTyping($('cohabText'),true);continueCohabScene()});await page.clock.runFor(320);if(await page.evaluate(()=>endingSceneActive()&&S.endingFlow.index===endingTurns().length-1&&endingChoices().length))return;}}
 async function choose(text){await page.evaluate(()=>stopTyping($('cohabText'),true));await page.getByRole('button',{name:text,exact:true}).click();}
 async function prelude(){await fixture();assert(await page.evaluate(()=>canOfferFinalEnding()));await page.evaluate(()=>showEndingPrep());assert(await page.locator('#chatRoom.on').isVisible());assert.equal(await page.locator('.forumTitle').innerText(),threads[12].title);assert((await page.locator('#chatFeed').innerText()).includes('燒傷留疤'));await page.locator('#chatClose').click();await scene('prelude');}
 async function deny(){await prelude();await choose('是我想多了');await scene('denial');assert.equal((await state()).stage,'await-confession');assert(!(await state()).held);assert.equal((await state()).day,30);await page.reload();assert.equal((await state()).stage,'await-confession');assert.equal(await page.locator('#cohabPlay').isVisible(),false);await page.locator('#sleepBtn').click();await scene('confession-choice');}
 async function drainDay(day){
  if(day==null)day=(await state()).day;await page.clock.runFor(350);for(let i=0;i<150;i++){
   if((await state()).day!==day||(await state()).done||['early-proposal','leave','confess-night'].includes((await state()).stage))return;
   await page.evaluate(()=>{
    busy=mbLock=0;if($("nightPeek").open){finishNightPeek();return;}if(daySummaryOpen()){continueDaySummary();return;}if(automaticReviewOpen()){continueAutomaticReview();return;}
    if(S.cohabScene){finishCohabScene();return;}if(maskOpen()){dismissMask();return;}nextPop();
   });await page.clock.runFor(350);
  }throw Error('daily drain '+JSON.stringify(await state()));
 }
 await fixture({day:29});assert.equal(await page.evaluate(()=>canOfferFinalEnding()),false);
 await fixture({uncleStep:10});assert.equal(await page.evaluate(()=>canOfferFinalEnding()),false);
 await fixture();await page.evaluate(()=>S.forumPublishDays[11]=31);assert.equal(await page.evaluate(()=>canOfferFinalEnding()),false);
 await fixture();await page.evaluate(()=>{mq=[{endingPrep:1},['既有閱讀','原有待讀內容']];nextPop()});assert.equal((await state()).stage,null);assert.equal(await page.locator('#mp').textContent(),'原有待讀內容');await page.evaluate(()=>dismissMask());await page.clock.runFor(350);assert.equal((await state()).stage,'post');
 await prelude();await choose('向小紅問清楚');await scene('reveal');assert.equal((await state()).day,60);assert.equal((await state()).stage,'truth-month');await page.reload();assert.equal((await state()).day,60);await scene('truth-month');
 for(let dayIndex=1;dayIndex<=3;dayIndex++){
  assert.equal((await state()).dayIndex,dayIndex);assert.equal((await state()).day,59+dayIndex);
  assert((await page.locator('#say').textContent()).includes(data.truthBefore[0]));
  await page.locator('#endingOuting').click();assert.equal(await page.evaluate(()=>S.trip),null);assert((await page.locator('#say').textContent()).includes(data.truthAfter[0]));
  await page.locator('#sleepBtn').click();await drainDay(59+dayIndex);
 }
 assert.equal((await state()).day,63);await scene('truth-final');assert.equal((await state()).ending,3);assert((await state()).done);assert.equal(await page.locator('#nh').innerText(),'你和小紅出門了');
 assert(await page.locator('.dock button:last-child#navChat').isVisible());await page.locator('#navChat').click();assert((await page.locator('#chatFeed').innerText()).includes('有人知道龜頭孛力丸去哪了嗎'));await page.evaluate(()=>chatOpenThread(15));assert((await page.locator('#chatFeed').innerText()).includes('被捅死了哈哈'));await page.locator('#chatClose').click();await page.reload();assert.equal((await state()).day,63);assert.equal((await state()).stage,'complete');
 console.log('PASS truth prelude, source gate, month skip/reload, three protagonist-shopping days, next-morning finale and exclusive bottom-right afterword');
 await deny();await choose('我喜歡你，你可以留下來嗎？');assert(!await page.evaluate(()=>endingStageText().includes('我喜歡你，你可以留下來嗎？')));await scene('accept');assert.equal((await state()).day,31);assert.equal((await state()).dayIndex,1);
 await page.evaluate(()=>{S.unease=20;goNow(0)});await page.clock.runFor(900);await drainDayIfNoop();
 async function drainDayIfNoop(){for(let i=0;i<4;i++){if(await page.evaluate(()=>maskOpen())){await page.evaluate(()=>dismissMask());await page.clock.runFor(350);}}}
 assert(await page.evaluate(()=>!!S.trip),'confess normal outing');assert(!await page.locator('#nightPeek').isVisible());
 await page.locator('#navChat').click();await page.locator('#chatClose').click();assert.equal(await page.evaluate(()=>S.unease),40);
 await page.evaluate(()=>{S.trip.showDetails=false;render(false);blankActNow('call')});await page.clock.runFor(7850);assert.equal(await page.locator('#roomActionText').textContent(),data.confessCall.split(/\n\s*\n/)[0]);assert.equal(await page.evaluate(()=>S.unease),50);await page.evaluate(()=>{closeRoomActionDialogue();blankActNow('jack')});assert.equal(await page.locator('#roomActionText').textContent(),data.confessBathroom.split(/\n\s*\n/)[0]);assert.equal(await page.evaluate(()=>S.trip.blankOnce.jack),data.confessBathroom);
 await page.evaluate(()=>{closeRoomActionDialogue();advanceOuting(S.trip,Infinity);maybeReturnHome()});await page.clock.runFor(1200);await drainDayIfNoop();
 for(let i=1;i<=3;i++){
   assert.equal((await state()).dayIndex,i);const current=(await state()).day;
   await page.evaluate(()=>{dayLock=busy=mbLock=0;sleepDay()});
   if(i===1){
     await page.locator('#daySummaryContinue').click();
     await page.clock.runFor(200);
     await page.locator('#nightEnter').click();
     assert.equal(await page.locator('#nightLine').innerText(),data.confessThoughts[0]);
     await page.clock.runFor(5600);assert.equal(await page.locator('#nightLine').innerText(),data.confessThoughts[1]);
     await page.reload();
     for(const topic of ['alu','uncle','intimacy']){
       await page.locator('[data-thought-topic="'+topic+'"]').click();
       assert.equal(await page.locator('#privateThoughtView').innerText(),data.confessBeliefs[topic]);
       await page.locator('#privateThoughtBack').click();
     }
     for(let n=2;n<8;n++){await page.locator('#nightLine').click();assert.equal(await page.locator('#nightLine').innerText(),data.confessThoughts[n]);}
     assert(!await page.locator('#nightNext').isVisible());
     await page.locator('#nightContinue').click();
   }
   await drainDay(current);
 }
 assert.deepEqual(await page.evaluate(()=>[S.endingDone,S.day,S.endingFlow.stage,S.endingFlow.dayIndex]),[false,33,'confess-night',3]);
 assert.equal(await page.evaluate(()=>endingStageText()),night);
 assert.equal(await page.evaluate(()=>endingChoices().length),0);
 assert.deepEqual(await page.evaluate(()=>endingTurns().map(turn=>({speaker:turn.speaker,text:turn.text}))),night.split('\n\n').map(text=>({speaker:'旁述',text})));
 assert.equal(await page.locator('#cohabText').textContent(),night.split('\n\n')[0]);
 const nightAccounting=await page.evaluate(()=>({day:S.day,aff:S.aff,m:S.m,trips:S.trips,daily:S.lastDailyAffinityGrantedDay}));
 // Double activation cannot restart the event; every paragraph survives a reload at its exact index.
 for(let index=0;index<night.split('\n\n').length;index++){
  await page.evaluate(()=>{sleepDay();nextPop()});await page.reload();
  assert.equal(await page.evaluate(()=>S.endingFlow.index),index);
  assert.equal(await page.locator('#cohabText').textContent(),night.split('\n\n')[index]);
  assert.deepEqual(await page.evaluate(()=>({day:S.day,aff:S.aff,m:S.m,trips:S.trips,daily:S.lastDailyAffinityGrantedDay})),nightAccounting);
  assert.equal(await page.evaluate(()=>S.endingDone),false);
  await page.locator('#cohabDialogue').click();
 }
 assert.deepEqual(await page.evaluate(()=>[S.ending,S.endingDone,S.day,S.endingFlow.route,S.endingFlow.stage]),[1,true,33,'confess','complete']);assert.equal(await page.locator('#av').evaluate(e=>e.classList.contains('away')),false);assert.equal(await page.evaluate(()=>chatThreadUnlocked(CHAT_THREADS[15])),false);
 assert.equal(await page.evaluate(()=>S.endingFlow.confessNightRead),true);
 await page.reload();await page.evaluate(()=>{sleepDay();nextPop()});
 assert.deepEqual(await page.evaluate(()=>[S.endingDone,S.day,S.endingFlow.stage,S.endingFlow.confessNightRead,presentationHeld()]),[true,33,'complete',true,false]);
 // A third-day save with an already completed manual outing uses the same sleep/completion path.
 await fixture({day:33,endingFlow:{version:1,route:'confess',stage:'days',index:0,dayIndex:3}});
 await page.locator('#sleepBtn').click();await drainDay(33);
 assert.equal((await state()).stage,'confess-night');await scene('confess-night');
 assert.deepEqual(await page.evaluate(()=>[S.ending,S.endingDone,S.day,S.endingFlow.confessNightRead]),[1,true,33,true]);
 console.log('PASS third-night exact draft, manual/automatic outing paths, every paragraph reloads in place, single completion and no fourth day');
 console.log('PASS independent denial/confession, no duplicate choice, three days with normal outing/automatic settlement, ordered thoughts and private panels without truth route changes');
 await deny();await choose('沒甚麼……這一個月，謝謝你。');assert(!await page.evaluate(()=>endingStageText().includes('沒甚麼……這一個月，謝謝你。')));await scene('leave');assert.equal((await state()).day,60);
 // Phone messages use their existing bubble presentation, never the hidden sender note.
 await page.evaluate(()=>{while(!endingTurns()[S.endingFlow.index].message)continueCohabScene()});assert(await page.locator('#endingPhone.on').isVisible());assert.equal(await page.locator('#endingMessages .who').first().innerText(),'小紅');assert(!(await page.locator('#endingMessages').textContent()).includes('強叔使用'));
 await page.locator('#endingPhoneNext').click();assert.equal(await page.locator('#endingMessages .who').last().innerText(),'阿祿');await page.reload();assert.equal((await state()).day,60);assert(await page.locator('#endingPhone.on').isVisible());
 await scene('gift-invite');await choose('外出前往她家');await scene('gift-arrive');await choose('上樓');assert.equal(await page.evaluate(()=>endingStageText()),data.giftDoor);assert.equal(await page.locator('#av').isVisible(),false);await scene('gift-door');await choose('結束');assert.deepEqual(await page.evaluate(()=>[S.ending,S.endingDone,S.day]),[2,true,60]);assert.equal(await page.evaluate(()=>chatThreadUnlocked(CHAT_THREADS[14])||chatThreadUnlocked(CHAT_THREADS[15])),false);
 console.log('PASS gift month skip, phone sender boundary/reload, three action buttons, door viewpoint and retired pregnancy posts');
 await fixture({day:35,uncleStep:9,m:69,lateOutingCompleted:false,surpriseDays:[21,22,23,24,25]});
 await page.evaluate(()=>{S.seen=S.seen.filter(id=>id!==100);S.finalMemoryConfirmed=false;S.nstory.legacyBefore=9;sleepDay()});
 await drainDay(35);
 assert.equal((await state()).stage,'leave');
 assert.equal(await page.evaluate(()=>endingStageText()),data.leave);
 assert.equal(await page.evaluate(()=>endingTurns()[0].speaker),'阿祿');
 await page.reload();
 assert.equal(await page.evaluate(()=>endingStageText()),data.leave);
 await scene('leave');assert.equal((await state()).day,65);
 await scene('gift-invite');await choose('外出前往她家');await scene('gift-arrive');await choose('上樓');
 await scene('gift-door');await choose('結束');
 assert.deepEqual(await page.evaluate(()=>[S.ending,S.endingDone,S.day,S.uncleStep,!!S.stormStay]),[2,true,65,9,false]);
 await fixture({day:35,uncleStep:9,m:69,lateOutingCompleted:false,surpriseDays:[21,22,23,24,25]});
 await page.evaluate(()=>sleepDay());await drainDay(35);
 assert.deepEqual(await page.evaluate(()=>[S.day,!!S.endingFlow,makeOutingTrip(0,false).metUncle]),[36,false,true]);
 console.log('PASS June 23 requires eight unlocks alongside the surprise, full departure after reload, existing gift to ending 2 and successful June 24 entry');
 await fixture({day:20,aff:95});await page.evaluate(()=>{homeActNow(0);continueReactionReading();sleepDay()});await drainDay(20);assert.equal((await state()).day,21);assert.equal((await state()).aff,100);assert.equal((await state()).ending,0);
 await fixture({day:20,aff:59});await page.evaluate(()=>sleepDay());await drainDay();assert.equal((await state()).stage,'early-proposal');assert.equal((await state()).day,20);assert.equal((await state()).done,false);await page.reload();await scene('early-proposal');assert.equal((await state()).day,21);await scene('early-farewell');assert.deepEqual(await page.evaluate(()=>[S.ending,S.endingDone,S.day]),[4,true,21]);assert.equal(await page.evaluate(()=>canOfferFinalEnding()),false);
 console.log('PASS Day20 after interaction +6, 60 or more passes, failed day proposes leaving and next day farewells without later branches');
 for(const ending of [1,2,3,4]){await fixture({endingDone:true,ending,day:38});await page.evaluate(()=>{delete S.endingFlow;save()});await page.reload();assert.deepEqual(await page.evaluate(()=>[S.endingFlow.stage,S.ending,S.day]),['complete',ending,38]);
   if(ending!==1){
     assert(await page.locator('#note').evaluate(note=>{
       const r=note.getBoundingClientRect(),frame=$('scene').getBoundingClientRect();
       return r.width>0&&Math.abs(r.left+r.right-frame.left-frame.right)<3&&r.top>0&&r.bottom<innerHeight;
     }),'Completed ending card is centered');
   }
   await page.locator('#reviewEndingFour').click();
   assert(await page.locator('#mask.ending-review #mt').evaluate(title=>
     title.textContent===ENDING_TITLES[S.ending]&&getComputedStyle(title,'::after').content==='none'));
   await page.locator('#mb').click();
   assert.equal(await page.locator('#gameUI[data-finale-complete]').getAttribute('data-finale'),[null,'confess','gift','truth','early'][ending]);
 }
 await fixture({endingFlow:{version:1,route:'truth',stage:'reveal',index:0,advance:{day:60,stage:'truth-month',dayIndex:0,applied:false}}});await page.reload();assert.equal((await state()).day,60);await page.reload();assert.equal((await state()).day,60);
 for(const truth of [false,true]){await fixture();await page.evaluate(truth=>{delete S.endingFlow;S._endTruth=truth;save()},truth);await page.reload();assert.equal((await state()).stage,truth?'reveal':'denial');assert.equal((await state()).day,30);}
 await fixture();await page.evaluate(()=>{S.castOff=true;delete S.endingFlow;save()});await page.reload();assert.equal((await state()).stage,'post');
 console.log('PASS all four old completed-save IDs, old pending choices and interrupted month transitions remain stable across reloads');
 for(const [width,height] of [[320,568],[390,844],[844,390]]){await page.setViewportSize({width,height});await fixture({endingFlow:{version:1,route:null,stage:'prelude',index:4}});await page.evaluate(()=>showEndingScene());assert(await page.locator('#endingActions').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.height>=44}),JSON.stringify(await page.locator('#endingActions').evaluate(e=>({action:e.getBoundingClientRect().toJSON(),dialogue:document.querySelector('#cohabDialogue').getBoundingClientRect().toJSON(),vw:innerWidth,vh:innerHeight}))));assert(await page.locator('#endingActions').evaluate(e=>{
  const frame=$('scene').getBoundingClientRect(),card=e.getBoundingClientRect(),buttons=[...e.children].map(button=>button.getBoundingClientRect());
  const dialogue=$('cohabDialogue').getBoundingClientRect();
  return card.bottom<dialogue.top&&dialogue.bottom<=innerHeight&&Math.abs((card.top+card.bottom-frame.top-frame.bottom)/2)<16 && buttons.length===2&&buttons[0].bottom<buttons[1].top;
 }));}
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await fixture({endingFlow:{version:1,route:null,stage:'prelude',index:4}});
 await page.evaluate(()=>{showEndingScene();stopTyping($('cohabText'),true);});
 await page.getByRole('button',{name:'向小紅問清楚',exact:true}).click();
 assert(await page.evaluate(()=>S.endingFlow.pendingChoice==='truth'&&S.endingFlow.stage==='prelude'));
 await page.reload();
 assert(await page.evaluate(()=>S.endingFlow.stage==='reveal'&&S.endingFlow.route==='truth'&&!S.endingFlow.pendingChoice));
 await page.emulateMedia({reducedMotion:'reduce'});
 const skip=page.locator('#endingSkip');
 await fixture({endingFlow:{version:1,route:null,stage:'prelude',index:0}});
 await page.evaluate(()=>{
   S.endingFlow.index=endingTurns().findIndex(turn=>turn.speaker==='旁述');
   showEndingScene();
 });
 assert.equal(await page.locator('#cohabDialogue').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(238, 227, 220)');
 assert(!await page.locator('#cohabSpeaker').isVisible());
 await skip.click();assert(await page.locator('#endingActions').isVisible());
 async function neutralDecision(){
   assert.equal(await page.locator('#gameUI').getAttribute('data-finale'),null);
   const surfaces=await page.locator('#endingActions button').evaluateAll(buttons=>buttons.map(button=>{
     const style=getComputedStyle(button);
     return [style.background,style.color,style.borderColor];
   }));
   assert.equal(surfaces.length,2);
   assert.deepEqual(surfaces[0],surfaces[1]);
   assert.equal(surfaces[0][1],'rgb(80, 58, 53)');
 }
 await neutralDecision();
 assert.deepEqual(await page.evaluate(()=>[S.endingFlow.stage,S.endingFlow.route,document.activeElement.parentElement.id]),['prelude',null,'endingActions']);
 await page.reload();await page.clock.runFor(2500);assert(await page.getByRole('button',{name:'向小紅問清楚',exact:true}).isVisible());
 assert(!await skip.isVisible());
 await choose('是我想多了');
 await skip.click();assert.equal((await state()).stage,'await-confession');
 await page.locator('#sleepBtn').click();await skip.click();
 assert.equal(await page.locator('#endingActions button').count(),2);
 assert.equal((await state()).route,'deny');
 await neutralDecision();

 await fixture({day:60,endingFlow:{version:1,route:'gift',stage:'gift-invite',index:0}});
 await page.evaluate(()=>{
   S.endingFlow.index=endingTurns().findIndex(turn=>turn.message);
   showEndingScene();
 });
 assert(await page.locator('#endingPhoneSkip').isVisible());
 assert(!await skip.isVisible());
 await page.locator('#endingPhoneSkip').click();
 await choose('外出前往她家');await skip.click();await choose('上樓');
 assert.equal(await page.locator('#cohabDialogue').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(57, 39, 36)');
 await skip.click();await choose('結束');assert.equal((await state()).ending,2);

 await fixture({day:33,endingFlow:{version:1,route:'confess',stage:'confess-night',index:0}});
 await page.evaluate(()=>showEndingScene());await skip.click();
 await page.reload();
 assert.deepEqual(await page.evaluate(()=>[S.day,S.ending,S.endingDone,S.endingFlow.confessNightRead]),[33,1,true,true]);
 console.log('PASS event-themed narration and ending skip across branch choices, phone, door and the third-night completion');
 assert.deepEqual(errors,[]);console.log('PASS mobile portrait/landscape choice layout, reduced motion and no browser errors');
}finally{await browser.close();server.close();}})().catch(error=>{console.error(error);process.exit(1)});

const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),http=require('http'),vm=require('vm');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'xiaoying-tongju-riji.html'),'utf8'),before=require('child_process').execFileSync('git',['show','c98097c:xiaoying-tongju-riji.html'],{cwd:root,maxBuffer:8*1024*1024,encoding:'utf8'});
const artifactDir=process.env.NTR_TEST_ARTIFACT_DIR||require('os').tmpdir();fs.mkdirSync(artifactDir,{recursive:true});
const checks=[],errors=[];let browser;
function check(name,pass,detail){checks.push({name,pass:!!pass,detail});if(!pass)throw new Error(name+' '+JSON.stringify(detail));}
function literal(s,n){s=s.replaceAll('龜頭孛力介','龜頭孛力丸');return vm.runInNewContext('('+s.match(new RegExp('var '+n+'=(\\[.*?\\]);','s'))[1]+')');}
check('Production HTML files are identical',Buffer.from(source).equals(fs.readFileSync(path.join(root,'小櫻的同居日記.html'))));
for(const m of source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
for(const name of ['UNCLE_ARC','CHAT_THREADS','STORY','NSTORY','HOME_TH','PLACE_TH','NIGHT','FLAT_NIGHT']){
 if(name==='CHAT_THREADS')continue; // Full final-post/afterword and earlier-post preservation checks live in endings.cjs.
 if(name==='STORY')continue; // Both editions are checked in story-handoff.cjs.
 if(name==='NSTORY')continue; // Approved replacement is verified in nstory-integration.cjs.
 const actual=literal(source,name),expected=literal(before,name);
 if(name==='UNCLE_ARC'){
   require('./approved-uncle-gates.cjs')(expected);
   actual.find(event=>event.step===10).home=expected.find(event=>event.step===10).home;
   actual.find(event=>event.step===5).th=expected.find(event=>event.step===5).th;
   actual.find(event=>event.step===6).th=expected.find(event=>event.step===6).th;
   actual.find(event=>event.step===1).trace=expected.find(event=>event.step===1).trace;
 }
 // The separately approved next-day home text is verified in nstory-integration.cjs.
 // CHAT-T0 and CHAT-T1 have approved replacements checked by forum-first-post.cjs.
 check(`${name}: approved prose and data unchanged`,JSON.stringify(name==='CHAT_THREADS'?actual.slice(2):actual)===JSON.stringify(name==='CHAT_THREADS'?expected.slice(2):expected));
}
const server=http.createServer((req,res)=>{
 const pn=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 try{const b=fs.readFileSync(path.join(root,pn==='/'?'xiaoying-tongju-riji.html':pn.slice(1)));res.setHeader('Content-Type',pn.endsWith('.png')?'image/png':'text/html; charset=utf-8');res.end(b)}catch(e){res.writeHead(404);res.end()}
});
async function fixture(p,{day=20,aff=50,m=24,step=4}={}){
 await p.evaluate(o=>{
  cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
  document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));document.querySelector('#gameUI').inert=false;
  S=def();Object.assign(S,{day:o.day,aff:o.aff,m:o.m,uncleStep:o.step,uncleStarted:o.step>0,metOut:o.step>0,momIntroSeen:true,heroIntroPending:false,cohabToday:true,chatNotice:false});
  S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));S.memSeen=MEMORIES.map(x=>x[0]);S.memPending=[];
  S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));S.nstory.milestones['10-return']=true;
  S.uncleTh=o.step?uncleArcByStep(o.step).th.slice():[];tab='';mq=[];busy=backLock=mbLock=dayLock=0;
  Object.assign(presentationPrefs,{textSpeed:0,letterSound:false,music:0,ambient:0,sfx:0});Math.random=()=>.1;ensureDailyBase();render();
 },{day,aff,m,step});
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({executablePath:process.env.NTR_CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));await p.clock.install({time:new Date('2026-11-19T12:00:00Z')});await require('./open-with-greetings.cjs')(p, 'http://127.0.0.1:'+server.address().port+'/');
 async function empty(o){await fixture(p,{aff:0,...o});await p.evaluate(()=>{S.seen=[];S.memSeen=[];S.memPending=[];S.cohabToday=true;mq=[];save();render()})}
 await empty({day:3,step:4});check('No early route',await p.evaluate(()=>{S.seen=[60];return !canAdvanceUncle()}));
 await empty({day:12,step:3});check('S07 cannot skip stage 4',await p.evaluate(()=>{S.seen=STORY.map(x=>x[0]);return !step5Open()}));
 await empty({day:20,step:4,aff:100});
 check('Without S07, both outing types are safe even with all black faces',await p.evaluate(()=>{
   S.seen=[30,40,70,50];S.homeActCounts.tv=1;
   S.nstory.read={1:true,20:true};S.sleepRun={day:S.day,phase:'ready',queued:[]};
   outingDeck.deck().black=6;
   if(beginDeadlineScene()||queueUncleStep(true)||canAdvanceUncle()||step5Open()||encounterOpen())return false;
   S.sleepRun=null;
   return [0,1,3,4].every(id=>outingDeck.info(id,outingDeck.deck()).faces.every(face=>face===0))&&
     !outingDeck.commit(3).met&&!outingDeck.auto().met&&S.cards.black===6;
 }));
 check('No progression from queued, offered or playing S07',await p.evaluate(()=>{
   S.seen.push(60);
   S.morningCohab=[{id:60,day:21}];if(step5Open())return false;
   S.morningCohab=[];mq=[{cohabScene:60}];if(step5Open())return false;
   mq=[];startCohabEvent(60);if(step5Open())return false;
   chooseCohabOffer(true);return !!S.cohabScene&&!step5Open();
 }));
 await p.reload();
 check('Reload stays closed until the last turn',await p.evaluate(()=>{
   if(!S.cohabScene||step5Open())return false;
   S.cohabScene.index=cohabTurns(currentCohabEvent(60)).length-1;
   showCohabScene(60);continueCohabScene();
   return step5Open()&&canAdvanceUncle()&&outingDeck.mode()==='normal'&&S.uncleStep===4;
 }));
 async function ready(){
   await empty({day:21,step:4,aff:60,m:20});
   await p.evaluate(()=>{
     S.seen=[30,40,70,50,60];S.nstory.read={1:true,20:true};
     startCohabEvent(60);chooseCohabOffer(false);
   });
 }
 await ready();
 check('After skip, a safe trip still cannot advance',await p.evaluate(()=>{
   const trip=makeOutingTrip(3,false,outingDeck.commit(3));
   S.trip=trip;S.outToday=true;back();return !trip.metUncle&&S.uncleStep===4&&S.trips===1;
 }));
 await p.clock.runFor(1200);
 await ready();
 await p.evaluate(()=>{Math.random=()=>.99;S.trip=makeOutingTrip(3,false,outingDeck.commit(3));S.outToday=true;back()});
 await p.clock.runFor(1200);
 check('Manual encounter after S07 plays N3',await p.evaluate(()=>S.uncleStep===5&&S.m===10&&S.trips===1&&S.nstory.active?.id===45));
 await ready();
 await p.evaluate(()=>{Math.random=()=>.99;sleepDay()});await p.clock.runFor(900);
 check('Automatic encounter advances once',await p.evaluate(()=>S.uncleStep===5&&S.m===10&&S.trips===1));
 check('N3 and forum timing preserved',await p.evaluate(()=>S.nstory.milestones[5]&&S.forumPublishDays[5]===22&&!chatThreadUnlocked(CHAT_THREADS.find(t=>t.step===5))));
 // All callers of step5Open must release the obsolete eight-record cap at the same point.
 await empty({day:23,step:5,m:40});check('Relationship cap and voice band do not keep an obsolete cohab lock',await p.evaluate(()=>stage()===2&&canAdvanceUncle()));await p.reload();check('Existing stage5 save is not clamped back to 29 on load',await p.evaluate(()=>S.uncleStep===5&&S.m===40&&S.seen.filter(v=>typeof v==='number').length===0&&canAdvanceUncle()));
 for(const [step,m] of [[5,40],[6,49],[7,58],[8,65]]){await empty({day:23,step,m});check(`After stage${step}: stages6-9 remain independent of cohab count`,await p.evaluate(()=>canAdvanceUncle()));}
 // The old stage10+ record condition is separated, rather than accidentally removed.
 await empty({day:36,step:9,m:69});check('Stage10 remains closed with zero cohab records',await p.evaluate(()=>!canAdvanceUncle()));await p.evaluate(()=>{S.storyEdition=1;S.seen=storyList().slice(0,7).map(x=>x[0])});check('Seven records still cannot enter stage10',await p.evaluate(()=>!canAdvanceUncle()));await p.evaluate(()=>S.seen=storyList().map(x=>x[0]));check('Eight records retain the pre-existing stage10 boundary',await p.evaluate(()=>canAdvanceUncle()));
 await empty({day:27,step:10,m:80});check('Stage11 retains the old record prerequisite',await p.evaluate(()=>!canAdvanceUncle()));await p.evaluate(()=>S.seen=STORY.map(x=>x[0]));check('Stage11 boundary otherwise retains existing conditions',await p.evaluate(()=>canAdvanceUncle()));
 // If S05 used the June 8 slot, the deadline cannot force N3 ahead of S07.
 await empty({day:20,step:4,aff:60,m:20});
 await p.evaluate(()=>{
   S.outToday=true;S.seen=[30,40,70,50];S.nstory.read={1:true,20:true};
   S.sleepRun={day:20,phase:'ready',queued:[]};
   advanceAfterSleep(true,true);
 });
 await p.clock.runFor(1500);
 check('Late S07 does not trap the player on June 8 or trigger N3',await p.evaluate(()=>
   S.day===21&&S.uncleStep===4&&!S.nstory.active&&!S.nstory.read[45]&&!step5Open()&&!S.endingFlow));
 check('No browser errors',errors.length===0,errors);await p.close();
})().then(async()=>{await browser.close();server.close();fs.writeFileSync(path.join(artifactDir,'ntr-stage5-zero-tests.json'),JSON.stringify({passed:checks.length,errors,checks},null,2));console.log(JSON.stringify({passed:checks.length,errors}));}).catch(async e=>{console.error(e.stack);console.log(JSON.stringify({last:checks.slice(-2),errors}));if(browser)await browser.close();server.close();process.exit(1)});

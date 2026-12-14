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
const p=await b.newPage({viewport:{width:360,height:740},reducedMotion:'reduce'});p.setDefaultTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+1000));await require('./open-game.cjs')(p, 'http://127.0.0.1:'+server.address().port+'/xiaoying-tongju-riji.html?test=1');
async function fixture(aff=60){await p.evaluate(aff=>{
cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));
$('gameUI').inert=false;S=def();Object.assign(S,{day:4,uncleStep:1,aff,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));S.memSeen=MEMORIES.map(x=>x[0]);S.memPending=[];tab='';mq=[];busy=backLock=mbLock=dayLock=0;
  S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();
},aff)}
async function outing(stage,arrival=1260,now=1075){
 await fixture();
 await p.evaluate(({stage,arrival,now})=>{
  S.uncleStep=stage;goNow(0);S.trip.clock={now,arrival};paintRoomTrip();save();
 },{stage,arrival,now});
}
const palette=()=>p.evaluate(()=>['roomOutingLight','tripInspect','roomTripClock','roomContact','roomNap'].map(id=>{
 const style=getComputedStyle($(id));
 return [style.backgroundImage,style.backgroundColor,style.color,style.borderColor];
}));
const cue=()=>p.evaluate(()=>$('gameUI').dataset.overdueCue);
const mood=()=>p.evaluate(()=>$('gameUI').dataset.overdue);
await p.emulateMedia({reducedMotion:'no-preference'});
for(const [stage,expected,ms] of [[3,'early',1000],[4,'middle',1950],[9,'middle',1950],[10,'first',3950]]){
 await outing(stage);
 const before=await palette();
 await p.evaluate(()=>{S.trip.metUncle=S.uncleStep===9;S.uncleStep=11;openOutingNap();resolveOutingNap(S.trip,'great',OUTING_NAP.results.great)});
 await p.clock.runFor(700);
 assert.equal(await cue(),expected);
 assert.equal(await p.locator('#roomTripClock').textContent(),'18:00');
 assert(await p.evaluate(()=>presentationHeld()&&document.querySelector('.dock').inert));
 await p.clock.runFor(ms);
 assert.equal(await cue(),undefined);
 assert.deepEqual(await palette(),before);
 assert.equal(await mood(),stage===10?'late':expected);
 assert.equal(await p.locator('#roomTripClock').textContent(),'18:00');
 assert(await p.evaluate(()=>!presentationHeld()&&S.unease===15&&S.trip.clock.now===1080));
}
await p.reload();
assert(await p.evaluate(()=>S.firstLateOverdueSeen&&S.trip.clock.now===1080&&S.unease===15));
assert.equal(await mood(),'late');
await p.evaluate(()=>{S.trip=null;S.outToday=false;goNow(0);S.trip.clock={now:1075,arrival:1140};blankAct('jack')});
assert.equal(await cue(),undefined);
await p.reload();
assert(await p.evaluate(()=>S.trip.overduePending&&roomActionReading.active));
await p.evaluate(()=>{closeRoomActionDialogue();maybeReturnHome()});
assert.equal(await cue(),'late');
await p.reload();
assert.equal(await cue(),undefined);
assert(await p.evaluate(()=>!presentationHeld()&&S.trip.clock.now===1080&&!S.trip.overduePending));
await outing(10,1080);
await p.evaluate(()=>{advanceOuting(S.trip,60);paintRoomTrip()});
assert.equal(await mood(),undefined);
assert(await p.evaluate(()=>!S.firstLateOverdueSeen&&!S.trip.overduePending&&tripDue()));
await outing(11,1110);
await p.evaluate(()=>{openOutingNap();resolveOutingNap(S.trip,'great',OUTING_NAP.results.great)});
await p.clock.runFor(800);assert.equal(await cue(),'first');
await p.clock.runFor(6200);
assert(await p.evaluate(()=>S.trip.clock.now===1080&&isInquiryTime(S.trip)&&!tripDue()&&!document.getElementById('roomContact').disabled));
await p.evaluate(()=>{openOutingNap();resolveOutingNap(S.trip,'great',OUTING_NAP.results.great)});
await p.clock.runFor(6200);
assert(await p.evaluate(()=>S.trips===1&&S.trip===null&&!$('gameUI').dataset.overdue));
await outing(10);
await p.emulateMedia({reducedMotion:'reduce'});
await p.locator('#navChat').click();assert.equal(await cue(),undefined);
await p.locator('#chatClose').click();assert.equal(await cue(),'first');
await p.clock.runFor(750);assert.equal(await cue(),undefined);
assert.deepEqual(errors,[]);
console.log('PASS period at departure, rain boundary, first vs repeat, reader and scene reload, punctual return, crossed arrival once and reduced motion');
}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

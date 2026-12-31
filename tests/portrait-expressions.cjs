const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,"..");
const server=http.createServer((request,response)=>{
  try{
    const filename=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
    if(!path.resolve(root,filename).startsWith(root+path.sep))throw Error("Invalid path");
    response.setHeader('Content-Type',filename.endsWith(".webp")?"image/webp":filename.endsWith(".png")?'image/png':'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root,filename)));
  }catch{response.writeHead(404);response.end()}
});
(async()=>{
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try {
const p=await b.newPage({viewport:{width:390,height:776},reducedMotion:'reduce'});p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(45000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.clock.install();
await p.clock.pauseAt(new Date(Date.now()+1000));
const url='http://127.0.0.1:'+server.address().port+'/';
const atlas='**/xiaohong-faces.webp*';
let release,requests=0;
const gate=new Promise(resolve=>{release=resolve});
await p.route(atlas,async route=>{requests++;await gate;await route.continue()});
await p.goto(url,{waitUntil:'domcontentloaded'});
await p.evaluate(()=>enterTitleGame(false,DEFAULT_PLAYER_NAME));
async function fixture(aff=60){await p.evaluate(aff=>{
cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));
$('gameUI').inert=false;S=def();Object.assign(S,{day:12,aff,uncleStarted:true,pendingSq:0,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));S.memSeen=MEMORIES.map(x=>x[0]);S.memPending=[];tab='';mq=[];busy=backLock=mbLock=dayLock=0;
  S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();
},aff)}
await fixture(68);
const face=()=>p.locator('#av').getAttribute('data-expression');
await p.evaluate(()=>{setEx('joy');setEx('bittersmile2')});
assert.equal(await face(),null);
release();
await p.locator('#av[data-expression="bittersmile2"] canvas').waitFor({state:'attached'});
for(const [width,height] of [[390,844],[960,540],[1920,1080]]){
  await p.setViewportSize({width,height});
  const info=await p.evaluate(()=>{
    window.dispatchEvent(new Event('resize'));
    const host=$('av'),canvas=host.querySelector('canvas'),style=getComputedStyle(host);
    const a=host.getBoundingClientRect(),b=canvas.getBoundingClientRect();
    return {width:b.width,scale:b.height/a.height,offset:(b.top-a.top)/a.height,
      center:b.x+b.width/2-a.x-a.width/2,bg:style.backgroundImage.slice(0,10),
      input:getComputedStyle(canvas).pointerEvents,wide:document.documentElement.hasAttribute('data-wide')};
  });
  assert.equal(info.wide,width>height);
  assert.equal(info.bg,'none');
  assert.equal(info.input,'none');
  assert(info.width>0&&Math.abs(info.center)<1,JSON.stringify(info));
  assert(Math.abs(info.scale-(info.wide?1:1.3466))<0.001,JSON.stringify(info));
  assert(Math.abs(info.offset-(info.wide?0:0.3466*.26))<0.001,JSON.stringify(info));
}
const results=await p.evaluate(()=>{
  const before=JSON.stringify(S),canvas=$('av').querySelector('canvas'),ctx=canvas.getContext('2d');
  const hashes=new Set();
  for(const key of ['normal2',...FACE_TILES]){
    setEx(key);
    if($('av').dataset.expression!==key)throw Error(key);
    const data=ctx.getImageData(736,313,496,384).data;
    let hash=0;
    for(const n of data)hash=(Math.imul(hash,31)+n)|0;
    hashes.add(hash);
  }
  setEx('missing');
  return [hashes.size,document.querySelectorAll('#av canvas').length,before===JSON.stringify(S),$('av').dataset.expression];
});
assert.deepEqual(results,[22,1,true,'normal2']);
assert.equal(requests,1);
// The room normally advances to a different line after 5 s. Isolate the 9 s fallback.
await p.evaluate(()=>{livingRoomDialogueDue=Infinity;setEx('joy');setEx('shy');setEx('pout')});
assert.equal(await face(),'hmph');
await p.clock.fastForward(9100);
assert.equal(await face(),'normal2');
const counts=await p.evaluate(()=>{
  const random=Math.random;
  S.playerName='小明';
  const verify=text=>{
    const face=$('av').dataset.expression;
    if(!roomFaces.has(text)||roomFaces.get(text)!==face||$('say').textContent!==playerText(text))
      throw Error('Wrong expression '+face+' for '+text);
  };
  let room=0,daily=0;
  for(const [tier,lines] of TALK.entries()){
    S.aff=tier*20;
    for(const [i,text] of lines.entries()){
      Math.random=()=>(i+.5)/lines.length;
      showLivingRoomLine(false);verify(text);room++;
    }
  }
  // Filtering the previous line must keep the selected line's own face.
  Math.random=()=>0;
  showLivingRoomLine(true);verify(TALK[5][0]);
  showLivingRoomLine(true);verify(TALK[5][1]);
  S.livingRoomCycle={};
  for(const [step,lines] of NT.entries()){
    S.uncleStep=step;S.livingRoomEvent={day:S.day,step};
    for(const text of lines){showLivingRoomLine(false);verify(text);room++}
  }
  S.m=49;
  for(const text of FLAT_TALK){showLivingRoomLine(false);verify(text);room++}
  Math.random=random;
  for(const [group,lines] of Object.entries(DAILY_LINES)){
    const [kind,period]=group.split('-');
    if(!period)continue;
    S.uncleStep={early:1,middle:6,late:11}[period];
    for(const text of lines){
      const run={};
      showDailyLine(run,kind);verify(text);
      const n=S.dailyLineCounts[group];
      resetPortrait();showDailyLine(run,kind);verify(text);
      if(S.dailyLineCounts[group]!==n)throw Error('Restored line advanced twice');
      clearDailyLine();daily++;
    }
  }
  for(const act of HOME_ACTS){
    S.homeActReaction=act[0];
    resumeHomeActReaction();verify(act[6]);
  }
  return [room,daily,HOME_ACTS.length,roomFaces.size];
});
assert.deepEqual(counts,[53,30,6,89]);
await p.clock.fastForward(10000);
assert.equal(await face(),'smile2');
await fixture(68);
await p.unroute(atlas);
// Outing portraits follow the spoken line, not the hidden result.
const pairs=await p.evaluate(()=>{
  let count=0;
  const check=face=>{
    if(!face||$('av').dataset.expression!==face)throw Error('Wrong face: '+ex+' / '+face);
  };
  S.playerName='小明';
  for(const [place,periods] of Object.entries(OUTING_LOCATION_TEXT)){
    for(const [period,variants] of Object.entries(periods)){
      for(const [index,copy] of variants.entries()){
        const [out,home]=outingFaces[place][period][index];
        for(const metUncle of [true,false]){
          showDepartureDialogue({trip:{depart:copy.departure,metUncle}});
          check(out);
        }
        scenePresentation.phase='';
        S.pendingObs={nightTxt:copy.home,trTxt:copy.trace};
        showReturnWindow();check(home);
        resetReturnReading();check('normal2');
        $('mask').classList.remove('on','return-window');
        count++;
      }
    }
  }
  for(const [step,expected] of [[3,'smile'],[4,'curious'],[6,'normal2'],[7,'down'],[9,'down'],[10,'guilty'],[11,'bittersmile2']]){
    S.pendingObs={homeStep:step,nightTxt:uncleRouteReturn(step).home,trTxt:uncleRouteReturn(step).trace};
    showReturnWindow();check(expected);
  }
  return count;
});
assert.equal(pairs,24);
await p.clock.fastForward(10000);
assert.equal(await face(),'bittersmile2');
await p.evaluate(()=>$('mb').click());
assert.equal(await face(),'normal2');
await fixture(68);
await p.evaluate(()=>{
  const trip=makeOutingTrip(3,false);
  trip.depart=OUTING_LOCATION_TEXT[3].early[1].departure;
  S.roomTransit={kind:'departure',place:3,trip};
  showDepartureDialogue(S.roomTransit);
});
await p.clock.fastForward(10000);
assert.equal(await face(),'smile');
await p.reload();
await p.locator('#av[data-expression="smile"]').waitFor({state:'attached'});
assert.equal(await p.evaluate(()=>scenePresentation.phase),'departure-dialogue');
console.log('PASS 24 outing pairs, independent rolls, seven return stages, held expressions and reload');
await fixture(68);
await p.evaluate(()=>{setEx('guilty');save()});
await require('./open-game.cjs')(p,url);
assert.equal(await p.evaluate(()=>S.aff),68);
assert.notEqual(await face(),'guilty');
await p.route(atlas,r=>r.abort());
await require('./open-game.cjs')(p,url);
await p.evaluate(()=>setEx('smile'));
assert.equal(await face(),null);
assert.match(await p.locator('#av').evaluate(e=>getComputedStyle(e).backgroundImage),/xiaohong-normal\.png/);
assert.deepEqual(errors,[]);
console.log('Portrait expressions: 22 faces, latest cue, layout, fallback and reload passed');
}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

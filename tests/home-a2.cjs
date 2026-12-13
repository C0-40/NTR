const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,"..");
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
const p=await b.newPage({viewport:{width:390,height:776},reducedMotion:'reduce'});p.setDefaultTimeout(3000);p.setDefaultNavigationTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+1000));await require(root+'/tests/open-game.cjs')(p, 'http://127.0.0.1:'+server.address().port+'/xiaoying-tongju-riji.html');
async function fixture(aff=60){await p.evaluate(aff=>{
cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));
$('gameUI').inert=false;S=def();Object.assign(S,{day:12,aff,uncleStarted:true,pendingSq:0,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));S.memSeen=MEMORIES.map(x=>x[0]);S.memPending=[];tab='';mq=[];busy=backLock=mbLock=dayLock=0;
  S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();
},aff)}
await fixture(68);
for(const [width,height] of [[320,568],[360,740],[390,776],[430,932],[1024,900]]){
  await p.setViewportSize({width,height});
  await p.evaluate(()=>document.fonts.ready);
  for(const both of [false,true]){
    const checks=await p.evaluate(both=>{
      S.uncleStarted=both;
      render();
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const mid=b=>(b.left+b.right)/2;
      const calendar=box('#dayl'),meters=box('.meterStack'),dlg=box('#dlg'),q=box('#qHomeBtn');
      return {
        theme:$('gameUI').classList.contains('a2-home'),
        day:Math.abs(mid(calendar)-mid(dlg))<1,
        rows:Math.abs(meters.top+meters.height/2-calendar.top-calendar.height/2)<2,
        privacy:!!box('#mbox').height===both&&(!both||$('mnum').textContent==='不明'),
        question:q.width>0&&Math.abs(mid(q)-mid(dlg))<1&&q.right<box('#navAsk').left,
        tools:meters.right<=calendar.left&&calendar.right<=box('#navStory').left,
        dialogue:dlg.bottom<box('.dock button').top&&dlg.top>q.bottom,
        name:box('#nm').right<q.left||box('#nm').top>=q.bottom,
        actions:[...document.querySelectorAll('.dock button:not([data-t=herq])')].every(e=>e.clientHeight>=44&&e.scrollWidth<=e.clientWidth+1)
      };
    },both);
    for(const [key,value] of Object.entries(checks))assert.ok(value,width+' '+both+' '+key);
  }
}
await p.emulateMedia({reducedMotion:'no-preference'});
await p.evaluate(()=>{S.aff=73;paintStats();homePageFlip();homeSpeechMotion('joy')});
await p.clock.runFor(700);
assert.equal(await p.locator('#affn').textContent(),'73');
assert.equal(await p.evaluate(()=>{S.homeActToday=true;S.outToday=true;render();return document.querySelectorAll('.dock .dock-used:disabled').length}),2);
await p.evaluate(()=>{scenePresentation.phase='cohab-entering';updatePresentationState()});
assert.equal(await p.locator('.a2-home').count(),0);
assert.deepEqual(errors,[]);
console.log('PASS A2 layout, single/dual meters, privacy, prompts, actions, motion and scene isolation');
} finally {await b.close();server.close()}})()

const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const root=require('node:path').resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
  try {res.end(fs.readFileSync(root+'/'+name));} catch {res.writeHead(404);res.end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await require('./open-game.cjs')(page,'http://127.0.0.1:'+server.address().port);
    async function open(step,legacy=false){
      await page.evaluate(({step,legacy})=>{
        cancelScenePresentation();resetMomReading();mq=[];busy=backLock=mbLock=dayLock=0;
        S=def();Object.assign(S,{day:14,momIntroSeen:true,uncleStep:step||4,unease:50});
        S.nstory.read[1]=true;
        const night=makeNightFragment({id:0},{thought:"test"},step?uncleArcByStep(step):null);
        if(legacy){delete night.storyStep;S.livingRoomEvent={step:4,day:S.day}}
        S.dEv=[{id:0,night}];
        S.sleepRun={day:S.day,phase:"ready",nightReading:true,queued:[]};
        S.pendingDayEnd={day:S.day,phase:"night-peek",queued:[]};
        save();showNightPeek();
      },{step,legacy});
    }
    const pair=page.locator('#nightPair img');
    await open(4);
    await pair.waitFor({timeout:3000});
    assert.equal(await pair.getAttribute('src'),'sil-stage4.png?v=original');
    assert.match(await pair.evaluate(el=>getComputedStyle(el).filter),/^blur\(1\.2px\)/);
    assert(await page.locator('#nightOther').isHidden());
    assert(await page.evaluate(()=>S.sleepRun.sawUncle&&nightFragment().storyStep===4));
    await page.reload();
    await pair.waitFor({timeout:3000});
    for(const step of [6,11,0]){
      await open(step);
      assert.equal(await pair.count(),0);
      assert.equal(await page.locator('#nightOther').isVisible(),step!==0);
    }
    for(const stage of [1,2,3,4,5]){
      await open(stage);
      await pair.waitFor({timeout:3000});
      assert.equal(await pair.getAttribute('src'),'sil-stage'+(stage<3?12:stage)+'.png?v=original');
      assert.equal(await page.locator('#nightPair').evaluate(e=>getComputedStyle(e).animationName),'none');
      assert.equal(await pair.evaluate(e=>getComputedStyle(e).opacity),'0.8');
    }
    await page.emulateMedia({reducedMotion:'no-preference'});
    for(const stage of [1,2,3,4,5]){
      await open(stage,stage===4);
      await pair.waitFor({timeout:3000});
      if(stage<3){
        assert.equal(await page.locator('#nightPair').evaluate(e=>getComputedStyle(e).animationName),'pairBreath');
      }else{
        await page.waitForFunction(n=>{
          const img=document.querySelector('#nightPair img');
          return img?.currentSrc.endsWith('sil-stage'+n+'.gif?v=original')&&img.naturalWidth===1600;
        },stage,{timeout:6000});
      }
      const bounds=stage<3?[.238,.799,.043,.948]:({
        3:[.054,.957,.406,.978],4:[.149,.957,.48,.978],5:[.2,.78,.133,.954]
      })[stage];
      for(const [width,height] of [[390,844],[320,568],[844,390]]){
        await page.setViewportSize({width,height});
        for(const index of [0,1,2]){
          await page.evaluate(i=>{S.sleepRun.nightLine=i;paintNightLine()},index);
          assert(await page.evaluate(([l,x,t,y])=>{
            const r=$('nightPair').firstChild.getBoundingClientRect(),w=$('nightWindow').getBoundingClientRect();
            return r.width>0&&r.x+r.width*l>=w.x&&r.x+r.width*x<=w.right&&r.y+r.height*t>=w.y&&r.y+r.height*y<=$('nightVoice').getBoundingClientRect().top;
          },bounds),stage+' at '+width+'px silhouette bounds');
        }
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS stage 1–5, reduced motion, reload, legacy, animated GIF, mobile bounds');
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

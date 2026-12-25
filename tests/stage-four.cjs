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
    assert.equal(await pair.getAttribute('src'),'sil-stage4.png?v=plumB');
    assert.match(await pair.evaluate(el=>getComputedStyle(el).filter),/plumB.*blur\(1\.2px\)/);
    assert(await page.locator('#nightOther').isHidden());
    assert(await page.evaluate(()=>S.sleepRun.sawUncle&&nightFragment().storyStep===4));
    await page.reload();
    await pair.waitFor({timeout:3000});
    for(const step of [3,5,0]){
      await open(step);
      assert.equal(await pair.count(),0);
      assert.equal(await page.locator('#nightOther').isVisible(),step!==0);
    }
    await page.emulateMedia({reducedMotion:'no-preference'});
    await open(4,true);
    await page.waitForFunction(()=>document.querySelector('#nightPair img')?.src.endsWith('sil-stage4.gif?v=plumB')&&document.querySelector('#nightPair img').naturalWidth===1600,null,{timeout:5000});
    await page.waitForTimeout(1100);
    for(const [width,height] of [[390,844],[320,568],[844,390]]){
      await page.setViewportSize({width,height});
      for(const index of [0,1,2]){
        await page.evaluate(i=>{S.sleepRun.nightLine=i;paintNightLine()},index);
        assert(await page.evaluate(()=>{
          const r=$('nightPair').firstChild.getBoundingClientRect(),w=$('nightWindow').getBoundingClientRect();
          return r.width>0&&r.x+r.width*.149>=w.x&&r.x+r.width*.957<=w.right&&r.y+r.height*.48>=w.y&&r.y+r.height*.978<=$('nightVoice').getBoundingClientRect().top;
        }),width+'px silhouette bounds');
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS stage 4 only, reduced motion, reload, legacy, animated GIF, mobile bounds');
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

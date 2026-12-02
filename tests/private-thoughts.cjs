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
    await page.clock.install();await page.goto('http://127.0.0.1:'+server.address().port);
    async function fixture(aff=55){
      await page.evaluate(aff=>{
        cancelScenePresentation();resetMomReading();closePane();hideSqOpts();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(el=>el.classList.remove('on'));
        $('gameUI').inert=false;S=def();Object.assign(S,{day:4,aff,momIntroSeen:true,cohabToday:true});
        S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));
        S.nstory.read=Object.fromEntries(NSTORY.map(x=>[x[0],true]));
        S.memSeen=MEMORIES.map(x=>x[0]);mq=[];tab='';busy=backLock=mbLock=dayLock=0;
        Object.assign(presentationPrefs,{textSpeed:0,music:0,sfx:0,ambient:0});
        ensureDailyBase();render();
      },aff);
    }
    await fixture();
    assert.equal(await page.locator('#privateThoughts').isVisible(),false);
    for(let place=0;place<5;place++){
      await fixture(100);
      const elapsed=await page.evaluate(place=>{goNow(place);return S.trip.end-Date.now()},place);
      assert(elapsed<=120000&&elapsed>119000);
    }
    console.log('PASS all five destinations use 120 seconds');
    assert.deepEqual(await page.evaluate(()=>PLACE_META.map(place=>place.tag)),[
      '補些日用品，帶點喜歡的小點心','逛逛櫥窗，挑些日常小物','坐下歇歇，喝杯暖暖的飲品','沿著綠蔭散步，吹吹微風','聽聽海浪，看看遠方的天空'
    ]);
    await fixture(100);await page.evaluate(()=>{tab='go';render()});
    assert((await page.locator('#pane').innerText()).includes('約 2 分鐘'));

    assert.deepEqual(await page.evaluate(()=>PLACE_META.map(place=>[place.meet,place.mMul])),[[.32,.55],[.75,.95],[1.2,1.3],[.65,.85],[1.15,1.25]]);
    await page.evaluate(()=>{S.uncleStarted=true;render()});
    assert.equal(await page.locator('#mnum').innerText(),'不明');
    console.log('PASS approved warm descriptions, hidden relationship label and unchanged outing probabilities');

    async function openNight(aff,met=false,place=0){
      await fixture(aff);
      await page.evaluate(({met,place})=>{
        S.outToday=true;S.trip={id:place,place:PLACES[place][1],end:Date.now(),acts:[],metUncle:met};
        back();render();
      },{met,place});
      await page.clock.runFor(1100);
      assert(await page.evaluate(()=>returnWindowOpen()));
      assert(!await page.locator('#nightPeek').isVisible());
      await page.locator('#mb').click();
      await page.clock.runFor(500);
      await page.locator('#sleepBtn').click();
      assert(await page.locator('#nightPeek').isVisible());
      assert(!await page.locator('#nightWindow').isVisible());
      await page.locator('#nightEnter').click();
    }
    for(const aff of [24,25,49,50,54,55]){
      await openNight(aff);
      assert.equal(await page.locator('#nightPortrait').evaluate(el=>el.classList.contains('fog')),aff<25);
      assert.equal(await page.locator('#nightLine').isVisible(),aff>=50);
      assert.equal(await page.locator('[data-thought-topic="alu"]').isEnabled(),aff>=55);
      assert(!await page.locator('#nightOther').isVisible());
      if(aff>=50)assert(await page.evaluate(()=>PLACE_TH[0][0].includes($('nightLine').textContent)));
    }
    await page.locator('[data-thought-topic="alu"]').click();
    const before=await page.evaluate(()=>[S.day,S.aff,S.m,S.trips,S.uncleStep,$('nightLine').textContent]);
    assert.equal(await page.locator('#focusPad').count(),0);
    await page.reload();
    assert(await page.evaluate(()=>nightReading()));
    assert.equal(await page.locator('#privateThoughtView').innerText(),'此項想法內容待補。');
    assert.deepEqual(await page.evaluate(()=>[S.day,S.aff,S.m,S.trips,S.uncleStep,$('nightLine').textContent]),before);
    for(const [width,height] of [[320,568],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      assert(await page.locator('#nightPeek').evaluate(el=>el.offsetWidth===innerWidth&&el.offsetHeight===innerHeight));
      await page.locator('#nightContinue').scrollIntoViewIfNeeded();
      assert(await page.locator('#nightContinue').evaluate(el=>el.getBoundingClientRect().height>=44));
      assert.equal(await page.locator('#nightPortrait').evaluate(el=>el.getBoundingClientRect().width),width<=360?64:76);
      const date=await page.locator('#nightDate').boundingBox(),title=await page.locator('#nightTitle').boundingBox();
      assert(date.x+date.width<title.x);
    }
    await page.locator('#nightContinue').click();assert(await page.evaluate(()=>daySummaryOpen()));
    await page.reload();assert(await page.evaluate(()=>daySummaryOpen()&&!nightReading()&&S.trips===1));
    await page.setViewportSize({width:390,height:844});await openNight(60,true);
    assert(await page.locator('#nightOther').isVisible());
    await page.emulateMedia({reducedMotion:'no-preference'});
    await openNight(60);
    assert(await page.locator('#nightDetails').evaluate(el=>el.inert));
    assert(await page.locator('#nightPeek.opening-note').isVisible());
    assert(!await page.locator('#nightWindow').isVisible());
    await page.clock.runFor(800);
    assert(await page.locator('#nightWindow').isVisible());
    assert(!await page.locator('#nightDetails').evaluate(el=>el.inert));
    assert.equal(await page.locator('#nightLine').evaluate(el=>getComputedStyle(el).filter),'none');
    assert.equal(await page.locator('#nightWindow').evaluate(el=>getComputedStyle(el,'::after').content),'none');
    assert(await page.locator('#nightWindow').evaluate(el=>el.getBoundingClientRect().height>=innerHeight*.3));
    assert.equal(await page.locator('#nightDate').textContent(),'第4天');
    for(const place of [0,1,2,3,4]){
      await openNight(60,true,place);
      assert.equal(await page.locator('#nightPlace').innerText(),await page.evaluate(place=>'原定地點・'+PLACES[place][1],place));
    }
    await page.reload();
    assert.equal(await page.locator('#nightPlace').innerText(),'原定地點・海邊');
    assert.equal(await page.locator('#nightPeek').locator('.nightMoon,.nightShutters,#focusPad').count(),0);
    await openNight(60);
    await page.evaluate(()=>document.getElementById('nightContinue').click());
    await page.clock.runFor(850);
    assert(!await page.locator('#nightPeek').isVisible());
    assert(await page.evaluate(()=>daySummaryOpen()));
    assert.deepEqual(errors,[]);
    console.log('PASS nightly gates, same-day silhouette, fixed fragment, direct heart text, independent topics, reload and mobile layouts');
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1)});

const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const server=http.createServer((request,response)=>{
  try{
    const file=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
    response.setHeader('Content-Type',file.endsWith('.woff2')?'font/woff2':'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root,file)));
  }catch{response.writeHead(404);response.end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.clock.install();await require('./open-game.cjs')(page, 'http://127.0.0.1:'+server.address().port);
    async function fixture(aff=20,unread=[20],hair=false){
      await page.evaluate(({aff,unread,hair})=>{
        cancelScenePresentation();resetMomReading();closePane();hideSqOpts();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(element=>element.classList.remove('on'));
        $('gameUI').inert=false;S=def();Object.assign(S,{day:4,aff,momIntroSeen:true,cohabToday:!hair,heroIntroPending:false});
        S.seen=STORY.filter(event=>!hair||event[0]!==100).map(event=>event[0]);
        S.memSeen=MEMORIES.filter(event=>!unread.includes(event[0])).map(event=>event[0]);S.memPending=unread.slice();
        tab='';mq=[];busy=backLock=mbLock=dayLock=0;
        Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();
      },{aff,unread,hair});
    }
    async function advance(){await require('./reach-memory-end.cjs')(page);await page.locator('#mb').click();await page.clock.runFor(300);}
    await fixture();
    assert.equal(await page.locator('#mt').innerText(),'浮現一段塵封的回憶');
    assert(await page.locator('#mask.memory-notice.on').isVisible());
    assert.deepEqual(await page.locator('#mt').evaluate(element=>{
      const range=document.createRange();range.selectNodeContents(element);
      return {sourceSize:getComputedStyle(element).fontSize,visibleSize:getComputedStyle(element,'::after').fontSize,label:element.dataset.uiLabel,sourceWidth:range.getBoundingClientRect().width};
    }),{sourceSize:'0px',visibleSize:'18px',label:'浮現一段塵封的回憶',sourceWidth:0});
    assert.equal(await page.locator('#mp').textContent(),'');
    assert.equal(await page.locator('#memoryEventTitle').innerText(),await page.evaluate(()=>memByAff(20)[1]));
    assert.equal(await page.locator('#mask').getAttribute('aria-describedby'),'memoryEventTitle');
    assert(await page.evaluate(()=>S.memoryReading.phase==='notice'&&!S.memSeen.includes(20)));
    await page.locator('#mask').dispatchEvent('click');
    assert(await page.evaluate(()=>S.memoryReading.phase==='notice'&&!S.memSeen.includes(20)));
    await page.reload();
    assert(await page.locator('#mask.memory-notice.on').isVisible());
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.locator('#mb').click();
    assert(await page.evaluate(()=>S.memoryReading.phase==='body'&&!S.memSeen.includes(20)));
    assert(await page.locator('#mask.memory-opening').count());
    assert.equal(await page.locator('.memoryPhoto').evaluate(photo=>getComputedStyle(photo).animationName),'memoryPhotoFlip');
    assert.equal(await page.locator('#mask').getAttribute('aria-busy'),'true');
    await page.clock.runFor(240);
    assert(await page.locator('#mask.memory-opening').count());
    assert.equal(await page.locator('#mp').textContent(),'');
    await page.clock.runFor(420);
    assert.equal(await page.locator('#mp').textContent(),await page.evaluate(()=>memBody(memByAff(20))));
    assert.equal(await page.locator('#mask').getAttribute('aria-describedby'),'mp');
    assert(await page.evaluate(()=>S.memSeen.filter(id=>id===20).length===1));
    assert.equal(await page.locator('#mask.memory-notice').count(),0);
    await page.reload();
    assert(await page.evaluate(()=>S.memoryReading.phase==='body'&&S.memSeen.filter(id=>id===20).length===1));
    await advance();assert.equal(await page.locator('#mask.on').count(),0);
    await page.reload();assert.equal(await page.locator('#mask.on').count(),0);
    await fixture();
    await page.locator('#mb').click();
    await page.clock.runFor(250);
    assert(await page.locator('#mask.memory-opening').count());
    await page.reload();
    assert(await page.evaluate(()=>S.memoryReading.phase==='body'&&S.memSeen.filter(id=>id===20).length===1));
    assert.equal(await page.locator('#mask.memory-opening').count(),0);
    assert.equal(await page.locator('#mp').textContent(),await page.evaluate(()=>memBody(memByAff(20))));
    await advance();
    console.log('PASS notice hides original body, explicit Continue, reload during flip resumes body once');
    await page.emulateMedia({reducedMotion:'reduce'});
    await fixture(100,[95],true);
    assert(await page.evaluate(()=>S.memoryReading.phase==='notice'&&!S.finalMemoryConfirmed&&!S.seen.includes(100)));
    await page.evaluate(()=>confirmFinalMemoryFromContinue());
    assert(await page.evaluate(()=>!S.finalMemoryConfirmed&&!S.seen.includes(100)));
    await advance();
    assert(await page.evaluate(()=>S.memoryReading.phase==='body'&&!S.finalMemoryConfirmed&&!S.seen.includes(100)));
    await advance();
    assert(await page.evaluate(()=>S.finalMemoryConfirmed&&S.seen.includes(100)&&S.cohabOffer===100));
    await page.locator('#cohabOfferSkip').click();
    await page.emulateMedia({reducedMotion:'no-preference'});
    await fixture(100,[95],true);
    await page.evaluate(()=>{S.homeActCounts={hair:1};S.cohabToday=true;save()});
    await page.locator('#mb').click();
    await page.clock.runFor(660);
    assert(await page.evaluate(()=>S.memoryReading.phase==='body'&&!S.finalMemoryConfirmed));
    await require('./reach-memory-end.cjs')(page);
    await page.locator('#mb').click();
    assert.equal(await page.evaluate(()=>uiTransit.name),'memory-exit');
    await page.clock.runFor(290);
    assert(await page.evaluate(()=>S.finalMemoryConfirmed&&S.cohabOffer===100&&
      $('cohabOffer').open&&!S.cohabScene&&S.seen.filter(id=>id===100).length===1));
    await page.reload();
    assert(await page.evaluate(()=>S.cohabOffer===100&&S.seen.filter(id=>id===100).length===1));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('#cohabOfferSkip').click();
    console.log('PASS final memory must be confirmed in the body, then the photo closes into the hair offer, which survives reload');
    await fixture(50,[20,35,50]);
    for(const id of [20,35,50]){
      assert(await page.evaluate(id=>S.memoryReading.id===id&&S.memoryReading.phase==='notice',id));
      await advance();assert.equal(await page.locator('#mp').textContent(),await page.evaluate(id=>memBody(memByAff(id)),id));
      await advance();
    }
    assert.equal(await page.locator('#mask.on').count(),0);
    assert(await page.evaluate(()=>[20,35,50].every(id=>S.memSeen.filter(item=>item===id).length===1)));
    console.log('PASS multiple unlocks maintain order and each notice/body occurs once');
    await fixture(20,[]);await page.evaluate(()=>replayMem(0));
    assert.equal(await page.locator('#mask.memory-notice').count(),0);
    assert.equal(await page.locator('#mp').textContent(),await page.evaluate(()=>memBody(memByAff(20))));
    await advance();assert.equal(await page.locator('#mask.on').count(),0);
    console.log('PASS replay opens original body directly and closes once');
    for(const [width,height] of [[320,568],[390,844],[844,390]]){
      await page.setViewportSize({width,height});await fixture();
      assert(await page.locator('#mask .box').evaluate(element=>{const r=element.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height>=204&&r.height<=260;}));
      assert(await page.locator('#mb').evaluate(element=>{const button=element.getBoundingClientRect(),box=element.closest('.box').getBoundingClientRect(),photo=document.querySelector('.memoryPhoto').getBoundingClientRect(),title=document.querySelector('#mt').getBoundingClientRect();return button.height>=44&&button.width>=box.width-42&&title.top>photo.bottom&&button.top>title.bottom;}));
    }
    assert.deepEqual(errors,[]);console.log('PASS compact mobile notice, reduced motion and no browser errors');
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1)});

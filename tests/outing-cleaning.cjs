const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const documented = fs.readFileSync(path.join(root, 'docs/game-script.md'), 'utf8')
  .split('## 外出 / 執拾房屋\n')[1].split('\n## ')[0];
const expectedCopy = Array.from(
  documented.matchAll(/^### (.+)（(.+)）\n\n(.+)\n\n(.+)$/gm),
  ([, name, location, description, reaction]) => [name, location, description, reaction]
);
assert.equal(expectedCopy.length, 9);
const mimeTypes = {'.html':'text/html; charset=utf-8','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server = http.createServer((request, response) => {
  const name = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).slice(1) ||
    'xiaoying-tongju-riji.html';
  try {
    const content = fs.readFileSync(path.join(root, name));
    response.setHeader('Content-Type', mimeTypes[path.extname(name)] || 'application/octet-stream');
    response.end(content);
  } catch {
    response.writeHead(404).end();
  }
});

async function beginTrip(page, step, found = [], {stormReturned = false, legacy = false, ending = false} = {}) {
  await page.evaluate(({step, found, stormReturned, legacy, ending}) => {
    cancelScenePresentation();resetMomReading();closePane();hideSqOpts();
    document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(node => node.classList.remove('on'));
    $('gameUI').inert=false;
    S=def();
    Object.assign(S,{
      day:step>0?24:5,aff:60,m:90,uncleStep:step,uncleStarted:step>0,
      cleaningFound:found,momIntroSeen:true,cohabToday:true,heroIntroPending:false
    });
    if(ending)S.endingFlow={version:1,route:'confess',stage:'days',index:0};
    S.seen=STORY.map(item=>item[0]);S.memSeen=MEMORIES.map(item=>item[0]);
    S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
    if(stormReturned)S.nstory.milestones['10-return']=true;
    S.homeActToday=true;
    tab='';mq=[];busy=backLock=mbLock=dayLock=0;
    Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});
    Math.random=()=>.99;
    ensureDailyBase();render();
    if(ending){
      S.trip=makeOutingTrip(0,false);
      S.outToday=true;
      render();
    }else goNow(0);
    if(legacy){delete S.cleaningFound;delete S.trip.cleaningContext;delete S.trip.cleaning;save();}
  },{step,found,stormReturned,legacy,ending});
}

const status = page => page.evaluate(() => ({
  trip:S.trip?.cleaning,
  context:S.trip?.cleaningContext,
  found:S.cleaningFound,
  end:S.trip?.end,
  homeActToday:S.homeActToday
}));

async function checkCleaningLayout(page) {
  await page.clock.runFor(80);
  await page.waitForFunction(()=>{
    const panel=$('outingCleaning').getBoundingClientRect();
    return panel.top>$('tripInspect').getBoundingClientRect().bottom&&panel.bottom<$('roomContact').getBoundingClientRect().top;
  },null,{timeout:3000});
  const layout = await page.evaluate(()=>{
    const panel=$('outingCleaning').getBoundingClientRect(),meter=$('roomTripProgress').getBoundingClientRect();
    const clock=$('roomTripClock').getBoundingClientRect();
    return {panelTop:panel.top,panelBottom:panel.bottom,meterBottom:meter.bottom,
      clockHeight:clock.height,height:innerHeight};
  });
  assert(layout.clockHeight>0&&layout.meterBottom<layout.panelTop,JSON.stringify(layout));
  assert(layout.panelBottom<=layout.height);
}

async function select(page, location, expected) {
  const before = await status(page);
  await page.locator('#roomClean').click();
  const option = page.locator('[data-cleaning-location="'+location+'"]');
  assert((await option.boundingBox()).height>=44);
  await option.click();
  assert.equal(await page.locator('#cleaningTitle').textContent(),'整理中…');
  assert(await page.locator('#cleaningCopy').isHidden());
  assert.equal(await page.locator('#outingCleaning[data-found]').count(),0);
  await page.clock.runFor(1500);
  assert.equal(await page.locator('#outingCleaning').getAttribute('data-search'),'pause');
  await page.clock.runFor(500);
  assert.equal(await page.locator('#outingCleaning').getAttribute('data-search'),'show');
  assert.equal(await page.locator('#cleaningArt').isVisible(),!!expected);
  if(expected){
    assert.equal(await page.locator('#foundObject').getAttribute('href'),'#find-'+expected);
    assert(await page.locator('#foundObject').evaluate(el=>el.getBBox().width>0));
  }
  await page.clock.runFor(500);
  assert.equal(await page.locator('#outingCleaning[data-found]').count(),expected===null?0:1);
  const state = await status(page);
  assert.deepEqual(state.trip,{location,item:expected,phase:'reading'});
  assert.equal(state.homeActToday,before.homeActToday);
  if(expected===null){
    assert.equal(await page.locator('#cleaningDescription').textContent(),'你把這裡收拾整齊了，沒發現甚麼特別的東西。');
    assert(await page.locator('#cleaningReaction').isHidden());
  }
  return state;
}

(async () => {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:process.env.NTR_CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now()+1000));
    await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:'+server.address().port+'/');
    assert.deepEqual(await page.evaluate(()=>OUTING_CLEANING_ITEMS.map(item=>
      [item.name,OUTING_CLEANING_LOCATIONS[item.location],item.description,item.reaction])),expectedCopy);
    assert.equal(await page.locator('#roomClean').count(),0);

    await beginTrip(page,3,[],{legacy:true});
    const legacyEnd=(await status(page)).end;
    await page.reload();
    assert.equal((await status(page)).end,legacyEnd);
    assert.deepEqual((await status(page)).context,{step:3,stormReturned:false});
    const button=page.locator('#roomClean');
    assert(await button.evaluate(button=>{
      const box=button.getBoundingClientRect();
      return box.x>=0&&box.right<=innerWidth&&box.bottom<=innerHeight&&box.width>=44&&box.height>=44;
    }));
    await button.tap();
    await page.touchscreen.tap(8,18);
    assert(await page.locator('#outingCleaning').isHidden());
    assert(await page.evaluate(()=>!S.trip.cleaning));
    await button.tap();
    for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]]){
      await page.setViewportSize({width,height});
      await checkCleaningLayout(page);
      assert(await page.locator('#cleaningChoices').evaluate(choices=>{
        const rects=[...choices.querySelectorAll('button')].map(button=>button.getBoundingClientRect());
        return rects.every((rect,index)=>rect.height>=44&&rect.width>=44&&
          rect.top===rects[0].top&&(!index||rect.left>=rects[index-1].right));
      }));
    }
    await page.setViewportSize({width:320,height:640});
    const timerText=await page.locator('#roomTripClock').textContent();
    await page.clock.runFor(1200);
    assert.equal(await page.locator('#roomTripClock').textContent(),timerText);
    await page.locator('[data-cleaning-location=sofa]').tap();
    await page.clock.runFor(2500);
    assert.equal(await page.locator('#cleaningTitle').textContent(),'發圈');
    const hairTieReaction='你拿起小紅常戴的髮圈，讓你重新意識到自己正在跟女生同居的事實';
    assert.equal(await page.locator('#cleaningReaction').textContent(),hairTieReaction);
    assert.equal(await page.locator('#cleaningReaction.is-speech').count(),0);
    await page.evaluate(()=>{
      chooseOutingCleaningLocation('sofa');
      chooseOutingCleaningLocation('laundry');
    });
    assert.deepEqual((await status(page)).found,['hair-tie']);
    assert.equal((await status(page)).end,legacyEnd);
    await page.reload();
    assert(await page.locator('#outingCleaning').isVisible());
    assert.equal(await page.evaluate(()=>S.bookDays['ihair-tie']),24);
    assert.deepEqual((await status(page)).trip,{location:'sofa',item:'hair-tie',phase:'reading'});
    assert(await page.evaluate(()=>validSaveRecord(createSaveRecord(S,Date.now()))));
    await page.locator('#cleaningContinue').tap();
    assert.equal((await status(page)).trip.phase,'done');
    assert.equal(await page.evaluate(()=>S.trip.clock.now),870);
    assert.equal(await button.locator('.roomDockLabel').textContent(),'執拾房屋');
    assert.equal(await button.locator('.roomDockState').innerText(),'不耗時');
    await button.tap();
    assert.equal(await page.locator('#cleaningTitle').textContent(),'發圈');
    assert.equal(await page.locator('#outingCleaning').getAttribute('data-fresh'),null);
    assert.equal(await page.locator('#cleaningReaction').textContent(),hairTieReaction);
    assert.deepEqual((await status(page)).found,['hair-tie']);
    await page.locator('#cleaningContinue').tap();

    const cases=[
      [2,'sofa',['hair-tie'],null],
      [3,'sofa',['hair-tie'],'snack-receipt'],
      [3,'laundry',[],'bra'],
      [3,'laundry',['bra'],'bird-feed'],
      [3,'table',['lip-balm'],null],
      [4,'table',[],'lip-balm'],
      [4,'table',['lip-balm'],'medicated-oil'],
      [8,'sofa',['hair-tie','snack-receipt'],null],
      [9,'sofa',['hair-tie','snack-receipt'],'massager'],
      [9,'laundry',['bra','bird-feed'],'lingerie'],
      [10,'table',['lip-balm','medicated-oil'],null],
      [10,'table',['lip-balm','medicated-oil'],'unknown-key',{stormReturned:true}],
      [11,'table',['lip-balm','medicated-oil','unknown-key'],null,{stormReturned:true}]
    ];
    const pool = await page.evaluate(()=>Object.fromEntries(OUTING_CLEANING_ITEMS.map(item=>[item.id,item.name])));
    for(const [step,location,found,item,options] of cases){
      await beginTrip(page,step,found,options);
      const current=await select(page,location,item);
      assert.deepEqual(current.found,item?[...found,item]:found);
      if(!item)continue;
      const [name,,description,reaction]=expectedCopy.find(entry=>entry[0]===pool[item]);
      assert.equal(await page.locator('#cleaningTitle').textContent(),name);
      assert.equal(await page.locator('#cleaningDescription').textContent(),description);
      assert.equal(await page.locator('#cleaningReaction').textContent(),reaction);
    }

    await beginTrip(page,2,['hair-tie']);
    await page.evaluate(()=>{S.uncleStep=3;});
    await select(page,'sofa',null); // Still uses the departure snapshot.
    await page.reload();
    assert(await page.locator('#outingCleaning').isVisible());
    assert.equal(await page.locator('#cleaningTitle').textContent(),'整理完畢');
    assert.equal((await status(page)).trip.item,null);

    await beginTrip(page,0);
    await page.locator('#roomClean').tap();
    await page.evaluate(()=>{advanceOuting(S.trip,Infinity);});
    await page.locator('[data-cleaning-location=table]').dispatchEvent('click');
    await page.clock.runFor(1000);
    assert(await page.locator('#outingCleaning').isHidden());
    assert(await page.locator('#mask.return-window').isVisible());
    assert.deepEqual(await page.evaluate(()=>[S.trips,S.cleaningFound]),[1,[]]);

    await beginTrip(page,0);
    await select(page,'table','lip-balm');
    await page.evaluate(()=>{advanceOuting(S.trip,Infinity);save();});
    await page.clock.runFor(1000);
    assert(await page.locator('#outingCleaning').isVisible());
    await page.reload();
    assert(await page.locator('#outingCleaning').isVisible());
    assert(await page.evaluate(()=>S.trips===0&&!!S.trip));
    await page.locator('#cleaningContinue').tap();
    await page.clock.runFor(1000);
    assert(await page.locator('#mask.return-window').isVisible());
    await page.clock.runFor(1000);
    assert.deepEqual(await page.evaluate(()=>[S.trips,S.dEv.length,S.cleaningFound]),[1,1,['lip-balm']]);
    await page.locator('#mb').press('Enter');
    await page.clock.runFor(300);
    await page.locator('#sleepBtn').tap();
    await page.locator('#daySummaryContinue').tap();
    await page.clock.runFor(900);
    assert.equal(await page.evaluate(()=>S.day),6);
    await page.evaluate(()=>goNow(0));
    await select(page,'table',null);
    assert.deepEqual((await status(page)).found,['lip-balm']);

    await beginTrip(page,11,[],{ending:true,stormReturned:true});
    assert.equal(await page.locator('#roomClean').count(),0);

    await page.emulateMedia({reducedMotion:'no-preference'});
    for(const [location,item,animation] of [
      ['table','lip-balm','cleaningWipe'],['sofa','hair-tie','cleaningLift'],['laundry','bra','cleaningFold']
    ]){
      await beginTrip(page,0);
      await page.locator('#roomClean').click();
      await page.locator('[data-cleaning-location="'+location+'"]').dispatchEvent('click');
      assert.equal(await page.locator('#outingCleaning').getAttribute('data-phase'),'reveal');
      assert.equal(await page.locator('#cleaningTitle').textContent(),'整理中…');
      assert(await page.locator('#cleaningCopy').isHidden());
      assert.equal(await page.locator('#cleaningMotion svg').evaluate(icon=>getComputedStyle(icon).animationName),animation);
      assert.deepEqual((await status(page)).found,[item]);
      if(location==='laundry'){
        await page.reload();
        assert.equal(await page.locator('#outingCleaning').getAttribute('data-fresh'),null);
      }else{
        if(location==='table'){
          await page.evaluate(()=>{advanceOuting(S.trip,Infinity);save();maybeReturnHome();});
          assert.equal(await page.locator('#outingCleaning').getAttribute('data-phase'),'reveal');
          assert.equal(await page.evaluate(()=>S.trips),0);
        }
        await page.clock.runFor(2490);
        assert.equal(await page.locator("#outingCleaning").getAttribute("data-phase"),"reveal");
        await page.clock.runFor(20);
        assert.notEqual(await page.locator('#outingCleaning').getAttribute('data-fresh'),null);
      }
      assert.equal(await page.locator('#outingCleaning').getAttribute('data-phase'),'reading');
      assert.equal(await page.locator('#cleaningTitle').textContent(),pool[item]);
      for(const [width,height] of [[320,568],[390,844],[844,390]]){
        await page.setViewportSize({width,height});
        await page.locator("#outingCleaning").evaluate(el=>el.getAnimations().forEach(a=>a.finish()));
        assert(await page.locator('#outingCleaning').evaluate(el=>{
          const r=el.getBoundingClientRect();
          return Math.abs(r.top+r.height/2-innerHeight/2)<2&&r.bottom<=innerHeight&&el.scrollHeight<=el.clientHeight+1&&$('cleaningCopy').clientHeight>=36;
        }));
        assert(await page.locator('#cleaningContinue').evaluate(button=>button.offsetHeight>=44));
      }
      await page.setViewportSize({width:320,height:640});
      await page.locator('#cleaningContinue').click();
      if(location==='table'){
        await page.clock.runFor(2600);
        assert(await page.locator('#mask.return-window').isVisible());
        assert.equal(await page.evaluate(()=>S.trips),1);
        continue;
      }
      await page.locator('#roomClean').click();
      assert.equal(await page.locator('#outingCleaning').getAttribute('data-phase'),'reading');
      assert.equal(await page.locator('#outingCleaning').getAttribute('data-fresh'),null);
    }

    await beginTrip(page,0,['lip-balm']);
    await select(page,'table',null);
    assert.notEqual(await page.locator('#outingCleaning').getAttribute('data-fresh'),null);
    assert(await page.locator('#cleaningMotion').isHidden());
    assert.deepEqual(errors,[]);
    console.log('PASS centered picker and visible clock, three one-tap motions, instant reread, mobile, exact copy, unlock order, saved results, reading after expiry and one return');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});

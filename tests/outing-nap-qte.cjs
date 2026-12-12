const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');

const root=path.resolve(__dirname,'..');
const server=http.createServer((request,response)=>{
  const file=new URL(request.url,'http://localhost').pathname.slice(1)||'xiaoying-tongju-riji.html';
  try{response.end(fs.readFileSync(path.join(root,file)));}
  catch{response.writeHead(404).end();}
});

async function setup(browser,url,options={}){
  const page=await browser.newPage({reducedMotion:'reduce',...options});
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now()+1000));
  await require('./open-game.cjs')(page, url);
  return page;
}

async function startOuting(page,{storm=false}={}){
  await page.evaluate(storm=>{
    cancelScenePresentation();resetMomReading();hideSqOpts();clearMoodPeek();
    document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(node=>node.classList.remove('on'));
    $('gameUI').inert=false;S=def();
    Object.assign(S,{day:storm?23:8,aff:60,m:storm?90:0,uncleStep:storm?9:0,
      uncleStarted:storm,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
    S.seen=STORY.map(item=>item[0]);S.memSeen=MEMORIES.map(item=>item[0]);
    S.nstory.read=Object.fromEntries(NSTORY.map(item=>[item[0],true]));
    if(storm)delete S.nstory.read[100];
    S.outingNotes={day:S.day,slots:[0,3],chosen:null,risk:[0,0]};
    tab='';mq=[];busy=backLock=mbLock=dayLock=0;
    Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});
    Math.random=()=>.99;
    outingNapQte.random=()=>.6;
    ensureDailyBase();render();
  },storm);
  await page.locator('.dock [data-t=go]').click();
  await page.locator('.outingNote').first().click();
  await page.locator('#dlg').click();
  await page.clock.runFor(900);
  if(storm)await page.evaluate(()=>{S.trip.metUncle=true;});
  assert(await page.locator('#roomNap').isVisible());
}

async function positionAt(page,position){
  await page.evaluate(position=>{
    outingNapQte.now=()=>outingNapQte.run.startedAt+OUTING_NAP.legMs*position;
  },position);
}

async function verifyClockAboveNap(page){
  const {nap,clock,progress,viewportHeight}=await page.evaluate(()=>({
    nap:$('outingNapQte').getBoundingClientRect().toJSON(),
    clock:$('roomTripClock').getBoundingClientRect().toJSON(),
    progress:$('roomTripProgress').getBoundingClientRect().toJSON(),
    viewportHeight:innerHeight
  }));
  assert(clock.height>0&&clock.top>=0&&clock.bottom<nap.top&&progress.bottom<nap.top,JSON.stringify({clock,progress,nap,viewportHeight}));
  assert(nap.bottom<=viewportHeight&&nap.bottom>=viewportHeight-25);
}

async function measureRail(page){
  const {width,fullWidth,segments,centred}=await page.evaluate(()=>{
    const rail=document.querySelector('.nap-qte__rail');
    const dialog=rail.closest('dialog');
    const box=rail.getBoundingClientRect();
    const segments=[...rail.querySelectorAll('[data-zone]')].map(node=>node.getBoundingClientRect());
    const scale=dialog.style.getPropertyValue('--rail-scale');
    dialog.style.setProperty('--rail-scale','1');
    const full=rail.getBoundingClientRect();
    dialog.style.setProperty('--rail-scale',scale);
    return {width:box.width,fullWidth:full.width,segments:segments.map(segment=>segment.toJSON()),
      centred:Math.abs(box.left+box.right-full.left-full.right)<.1};
  });
  assert(centred);
  assert(Math.abs(width*2-fullWidth)<.1);
  assert(Math.abs(segments[0].width+segments[2].width-fullWidth*.2)<.1);
  assert(Math.abs(segments[1].width-fullWidth*.05)<.1);
  assert(Math.abs(segments[0].right-segments[1].left)<.1);
  assert(Math.abs(segments[1].right-segments[2].left)<.1);
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({executablePath:process.env.NTR_CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await setup(browser,url);
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await startOuting(page);
    assert(await page.evaluate(()=>[...document.querySelectorAll('.roomDockAction')].every(button=>{
      const children=[...button.children].filter(el=>el.getClientRects().length);
      const icon=children[0].getBoundingClientRect(),label=children.at(-1).getBoundingClientRect();
      const bounds=button.getBoundingClientRect();
      return Math.abs((icon.top+label.bottom)/2-bounds.top-bounds.height/2)<2;
    })));
    await page.locator('#roomNap').click();
    assert(await page.locator('#outingNapQte').isVisible());
    assert.equal(await page.locator('#roomNap small').textContent(),'縮短等待時間');
    assert(await page.locator('#outingNapSkip').isVisible());
    assert.equal(await page.locator('#outingNapClock').count(),0);
    await verifyClockAboveNap(page);
    await measureRail(page);
    for(const [leg,expected] of [[0,0],[.5,.5],[1,1],[1.5,.5],[2,0]]){
      await positionAt(page,leg);
      assert.equal(await page.evaluate(()=>outingNapQte.position()),expected);
    }
    await page.evaluate(()=>{outingNapQte.now=()=>performance.now();});
    const remaining=await page.evaluate(()=>tripSeconds());
    const displayed=await page.locator('#roomTripClock').textContent();
    await page.clock.runFor(4000);
    assert.equal(await page.evaluate(()=>tripSeconds()),remaining-4);
    assert.notEqual(await page.locator('#roomTripClock').textContent(),displayed);

    await page.emulateMedia({reducedMotion:'no-preference'});
    const route=()=>page.evaluate(()=>[S.day,S.aff,S.m,S.uncleStep,S.trip.metUncle,S.trips]);
    const before=await route();
    for(const [position,kind,seconds,input] of [
      [.1,'miss',0,'click'],[.4,'good',20,'space'],[.55,'great',40,'click'],[.7,'good',20,'click']
    ]){
      await positionAt(page,position);
      const deadline=await page.evaluate(()=>S.trip.end);
      if(input==='space')await page.keyboard.press('Space');
      else await page.locator('#outingNapConfirm').click();
      assert.equal(await page.locator('#outingNapResult').getAttribute('data-result'),kind);
      assert.equal(await page.locator('#outingNapResult span').textContent(),seconds?'−'+seconds+' 秒':'未縮短外出時間');
      assert.equal(await page.evaluate(()=>S.trip.end),deadline-seconds*1000);
      if(seconds){
        assert(await page.evaluate(()=>$('tripInspect').classList.contains('nap-time-cut')));
        assert.equal(await page.locator('#roomTripTimeCut').textContent(),'−'+seconds+' 秒');
        assert(await page.locator('#roomTripTimeCut').isVisible());
        assert(await page.locator('#roomTripCutTrail').isVisible());
      }else assert(await page.locator('#roomTripTimeCut').isHidden());
      await page.keyboard.press('Space');
      await page.evaluate(()=>{$('outingNapConfirm').click();outingNapQte.now=()=>performance.now();});
      await page.clock.runFor(550);
      assert(await page.locator('#outingNapConfirm').isVisible());
      assert.equal(await page.evaluate(()=>S.trip.end),deadline-seconds*1000);
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(GAME_PROGRESS_KEY)).trip.end),deadline-seconds*1000);
    }
    await page.clock.runFor(220);
    assert(await page.locator('#roomTripTimeCut').isHidden());
    assert.deepEqual(await route(),before);
    const deadline=await page.evaluate(()=>S.trip.end);
    await page.reload();
    assert(await page.locator('#outingNapQte').isHidden());
    assert.equal(await page.evaluate(()=>S.trip.end),deadline);
    assert(await page.locator('#roomTripProgress').isVisible());

    await page.locator('#roomNap').click();
    await page.evaluate(()=>{S.trip.end=Date.now()+200;});
    await page.clock.runFor(1400);
    assert(await page.locator('#outingNapQte').isHidden());
    assert(await page.locator('#mask.return-window').isVisible());
    assert.deepEqual(await page.evaluate(()=>[S.trip,S.trips,S.dEv.length]),[null,1,1]);
    await page.clock.runFor(2000);
    assert.equal(await page.evaluate(()=>S.trips),1);
    assert.deepEqual(errors,[]);

    const mobile=await setup(browser,url,{viewport:{width:320,height:640},isMobile:true,hasTouch:true});
    await startOuting(mobile);
    await mobile.locator('#roomNap').tap();
    for(const [width,height] of [[320,640],[320,480],[844,390]]){
      await mobile.setViewportSize({width,height});
      await verifyClockAboveNap(mobile);
    }
    await mobile.setViewportSize({width:320,height:640});
    await measureRail(mobile);
    assert((await mobile.locator('#outingNapConfirm').boundingBox()).height>=44);
    await mobile.locator('#outingNapSkip').tap();
    await mobile.clock.runFor(1100);
    assert(await mobile.locator('#mask.return-window').isVisible());
    assert.equal(await mobile.evaluate(()=>S.trips),1);

    await startOuting(mobile,{storm:true});
    assert(await mobile.evaluate(()=>stormDue()));
    await mobile.locator('#roomNap').tap();
    await mobile.evaluate(()=>{S.trip.end=Date.now()+7000;});
    await positionAt(mobile,.55);
    await mobile.locator('#outingNapConfirm').tap();
    assert.equal(await mobile.locator('#outingNapResult').getAttribute('data-result'),'great');
    assert.equal(await mobile.locator('#outingNapResult span').textContent(),'−7 秒');
    assert.equal(await mobile.locator('#roomTripClock').textContent(),'00:00');
    assert.equal(await mobile.locator('#roomTripTimeCut').textContent(),'−7 秒');
    assert(await mobile.locator('#roomTripTimeCut').isVisible());
    assert(await mobile.locator('#roomTripTimeCut').evaluate(tag=>{
      const timer=$('roomTripClock').getBoundingClientRect(),bounds=tag.getBoundingClientRect();
      return bounds.left>timer.right&&bounds.right<$('tripInspect').getBoundingClientRect().right;
    }));
    await mobile.clock.runFor(1700);
    assert(await mobile.locator('#outingNapQte').isHidden());
    assert.deepEqual(await mobile.evaluate(()=>[S.day,S.uncleStep,S.stormStay?.phase,S.trips]),[23,10,'night',1]);
    assert(await mobile.locator('#nstorySkip').isVisible());
    assert.equal(await mobile.locator('#cohabTitle').textContent(),'沒有回音的雨夜');
    console.log('PASS half rail, centred gold, both green zones, uninterrupted timer, chained rounds, persisted deductions, natural return, tester skip and storm handoff');
  }finally{
    await browser.close();
    server.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});

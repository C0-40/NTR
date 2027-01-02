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
    Object.assign(S,{day:storm?36:1,aff:60,m:storm?90:0,uncleStep:storm?9:0,
      uncleStarted:storm,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
    S.seen=STORY.map(item=>item[0]);S.memSeen=MEMORIES.map(item=>item[0]);
    S.nstory.read=Object.fromEntries(NSTORY.map(item=>[item[0],true]));
    if(storm)delete S.nstory.read[100];
    S.outingNotes={day:S.day,slots:[0,3],chosen:null,risk:[0,0]};
    tab='';mq=[];busy=backLock=mbLock=dayLock=0;
    Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});
    Math.random=()=>.99;
    if(storm)S.outingMisses=2;
    outingNapQte.random=()=>.6;
    ensureDailyBase();render();
  },storm);
  await page.locator('.dock [data-t=go]').click();
  if(storm)await page.locator("#outingCards [data-action=fixed]").click();
  else{
    await page.locator("#outingCards [data-action=pick3]").click();await page.clock.runFor(950);
    await page.locator("#outingCards [data-action=offer]").click();
    await page.locator("#outingCards .stage").press("Enter");await page.clock.runFor(2100);
  }
  await page.locator('#dlg').click();
  // A second outing can run with full motion (1690 ms departure).
  await page.clock.runFor(1900);
  if(storm)assert.equal(await page.evaluate(()=>S.trip.clock.arrival),1320);
  assert(await page.locator('#roomNap').isVisible());
}

async function positionAt(page,position){
  await page.evaluate(position=>{
    outingNapQte.now=()=>outingNapQte.run.startedAt+OUTING_NAP.legMs*position;
  },position);
}

async function verifyClockClearOfNap(page){
  const {nap,clock,progress,viewportHeight}=await page.evaluate(()=>({
    nap:$('outingNapQte').getBoundingClientRect().toJSON(),
    clock:$('roomTripClock').getBoundingClientRect().toJSON(),
    progress:$('roomTripProgress').getBoundingClientRect().toJSON(),
    viewportHeight:innerHeight
  }));
  if(await page.evaluate(()=>document.documentElement.hasAttribute("data-wide"))){
    assert(clock.height>0&&clock.top>=0&&clock.right<nap.left&&progress.right<nap.left);
    assert(nap.top>=0&&nap.bottom<=viewportHeight);
    return;
  }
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
    const counts=await page.evaluate(()=>['early','middle','late'].map(period=>[false,true].map(met=>{
      const bins=[0,0,0,0,0];
      for(let i=0;i<100;i++){
        const minute=drawReturnTime(period,met,()=>(i+.5)/100);
        if(minute%30)throw Error('Invalid interval');
        bins[OUTING_TIME.ranges.findIndex(([a,b])=>minute>=a&&minute<=b)]++;
      }
      return bins;
    })));
    assert.deepEqual(counts,[
      [[25,60,13,2,0],[10,45,33,10,2]],
      [[20,55,20,4,1],[5,20,35,30,10]],
      [[15,50,25,8,2],[2,3,20,40,35]]
    ]);
    assert(await page.evaluate(()=>[...document.querySelectorAll('.roomDockAction')].every(button=>{
      const children=[...button.children].filter(el=>el.getClientRects().length);
      const icon=children[0].getBoundingClientRect(),label=children.at(-1).getBoundingClientRect();
      const bounds=button.getBoundingClientRect();
      if(document.documentElement.hasAttribute("data-wide")){
        const name=button.querySelector(".roomDockLabel").getBoundingClientRect();
        return icon.right<=name.left&&[icon,name].every(r=>Math.abs(r.top+r.height/2-bounds.top-bounds.height/2)<2);
      }
      return Math.abs((icon.top+label.bottom)/2-bounds.top-bounds.height/2)<2;
    })));
    await page.locator('#roomNap').click();
    assert(await page.locator('#outingNapQte').isVisible());
    assert.equal(await page.locator('#roomNap small').textContent(),'30～90 分鐘');
    assert(await page.locator('#outingNapSkip').isVisible());
    assert.equal(await page.locator('#outingNapClock').count(),0);
    await verifyClockClearOfNap(page);
    await measureRail(page);
    for(const [leg,expected] of [[0,0],[.5,.5],[1,1],[1.5,.5],[2,0]]){
      await positionAt(page,leg);
      assert.equal(await page.evaluate(()=>outingNapQte.position()),expected);
    }
    await page.evaluate(()=>{outingNapQte.now=()=>performance.now();});
    assert.equal(await page.locator('#roomTripClock').textContent(),'14:00');
    await page.clock.fastForward(120000);
    assert.equal(await page.locator('#roomTripClock').textContent(),'14:00');
    await page.emulateMedia({reducedMotion:'no-preference'});
    const route=()=>page.evaluate(()=>[S.day,S.aff,S.m,S.uncleStep,S.trip.metUncle,S.trips]);
    const before=await route();
    await page.evaluate(()=>S.trip.clock.arrival=1320);
    for(const [position,kind,minutes,input] of [
      [.1,'miss',30,'click'],[.4,'good',60,'space'],[.55,'great',90,'click'],[.7,'good',60,'click']
    ]){
      if(kind!=='miss')await page.locator('#roomNap').click();
      await positionAt(page,position);
      const now=await page.evaluate(()=>S.trip.clock.now);
      if(input==='space')await page.keyboard.press('Space');
      else await page.locator('#outingNapConfirm').click();
      assert.equal(await page.locator('#outingNapResult').getAttribute('data-result'),kind);
      assert.equal(await page.locator('#outingNapResult span').textContent(),'＋'+minutes+' 分鐘');
      assert.equal(await page.locator('#roomTripTimeCut').textContent(),'＋'+minutes+' 分鐘');
      await page.keyboard.press('Space');
      await page.evaluate(()=>{$('outingNapConfirm').click();outingNapQte.now=()=>performance.now();});
      await page.clock.runFor(800);
      assert(await page.locator('#outingNapQte').isHidden());
      assert.equal(await page.evaluate(()=>S.trip.clock.now),now+minutes);
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(GAME_PROGRESS_KEY)).trip.clock.now),now+minutes);
    }
    assert.deepEqual(await route(),before);
    assert.equal(await page.locator('#roomTripLabel').textContent(),'已超過預計返家時間');
    await page.clock.runFor(1000);
    assert.equal(await page.locator('#roomReturnHint').textContent(),'已超過預計返家時間');
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>S.trip.clock),{now:1080,arrival:1320});
    await page.evaluate(()=>{S.trip.clock={now:990,arrival:1020};paintRoomTrip()});
    await page.locator('#roomNap').click();
    await positionAt(page,.55);
    await page.locator('#outingNapConfirm').click();
    assert.equal(await page.locator('#roomTripClock').textContent(),'17:00');
    assert.equal(await page.locator('#outingNapResult span').textContent(),'＋30 分鐘');
    await page.clock.runFor(2500);
    assert(await page.locator('#outingNapQte').isHidden());
    assert(await page.locator('#mask.return-window').isVisible());
    assert.deepEqual(await page.evaluate(()=>[S.trip,S.trips,S.dEv.length]),[null,1,1]);
    await page.clock.runFor(2000);
    assert.equal(await page.evaluate(()=>S.trips),1);
    await page.locator("#mb").click();
    await page.clock.runFor(1200);
    assert.deepEqual(errors,[]);

    const mobile=await setup(browser,url,{viewport:{width:320,height:640},isMobile:true,hasTouch:true});
    await startOuting(mobile);
    await mobile.locator('#roomNap').tap();
    for(const [width,height] of [[320,640],[320,480],[844,390]]){
      await mobile.setViewportSize({width,height});
      await verifyClockClearOfNap(mobile);
    }
    await mobile.setViewportSize({width:320,height:640});
    await measureRail(mobile);
    assert((await mobile.locator('#outingNapConfirm').boundingBox()).height>=44);
    await mobile.locator('#outingNapSkip').tap();
    await mobile.clock.runFor(1800);
    assert(await mobile.locator('#mask.return-window').isVisible());
    assert.equal(await mobile.evaluate(()=>S.trips),1);

    await startOuting(mobile,{storm:true});
    assert(await mobile.evaluate(()=>stormDue()));
    await mobile.locator('#roomNap').tap();
    await mobile.evaluate(()=>{S.trip.clock={now:1305,arrival:1320};});
    await positionAt(mobile,.55);
    await mobile.locator('#outingNapConfirm').tap();
    assert.equal(await mobile.locator('#outingNapResult').getAttribute('data-result'),'great');
    assert.equal(await mobile.locator('#outingNapResult span').textContent(),'＋15 分鐘');
    assert.equal(await mobile.locator('#roomTripClock').textContent(),'22:00');
    assert.equal(await mobile.locator('#roomTripTimeCut').textContent(),'＋15 分鐘');
    assert(await mobile.locator('#roomTripTimeCut').isVisible());
    assert(await mobile.locator('#roomTripTimeCut').evaluate(tag=>{
      const timer=$('roomTripClock').getBoundingClientRect(),bounds=tag.getBoundingClientRect();
      return bounds.left>timer.right&&bounds.right<$('tripInspect').getBoundingClientRect().right;
    }));
    await mobile.clock.runFor(2500);
    assert(await mobile.locator('#outingNapQte').isHidden());
    assert.deepEqual(await mobile.evaluate(()=>[S.day,S.uncleStep,S.stormStay?.phase,S.trips]),[36,10,'night',1]);
    assert(await mobile.locator('#nstorySkip').isVisible());
    assert.equal(await mobile.locator('#cohabTitle').textContent(),'沒有回音的雨夜');
    await startOuting(page);
    const samples=await page.evaluate(()=>{
      const trip=S.trip;
      trip.leftEarly=true;addOutingUnease(trip,"leftEarly");
      trip.clock={now:1080,arrival:1320};
      S.delayVisits={};S.unease=0;
      const trace=[];
      for(const step of [30,30,30,30,60]){
        advanceOuting(trip,step);paintRoomTrip();
        trace.push([S.unease,$("gameUI").dataset.outingLight,$("delayLine").hidden]);
      }
      save();
      return trace;
    });
    assert.deepEqual(samples,[[3,'day',true],[6,'day',true],[10,'day',true],[15,'day',true],[20,'day',true]]);
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>[S.unease,S.delayVisits,S.trip.clock]),[20,{1110:1,1170:1,1260:1},{now:1260,arrival:1320}]);
    assert.equal(await page.locator('#roomReturnHint').textContent(),'已遲到 180 分鐘');
    const results=await page.evaluate(()=>{
      const trip=S.trip;
      trip.clock={now:1080,arrival:1110};
      advanceOuting(trip,90);
      const exact=[trip.clock.now,S.unease,S.delayVisits[1110]];
      trip.clock={now:1080,arrival:1320};
      S.delayVisits={1110:2,1170:5,1260:8};S.unease=21;
      advanceOuting(trip,90);paintRoomTrip();
      const cross=[S.unease,$("roomUneaseGain").textContent,$("delayLine").textContent];
      S.unease=48;
      advanceOuting(trip,90);paintRoomTrip();
      const last=[S.unease,$("roomUneaseGain").textContent,$("delayLine").textContent];
      return {exact,cross,last,counts:S.delayVisits};
    });
    assert.deepEqual(results,{
      exact:[1110,20,1],cross:[31,'+10','都這個時間了，她到底去了哪裡……'],
      last:[50,'+2','……不會是發生甚麼事了吧？'],counts:{1110:3,1170:6,1260:9}
    });
    assert.deepEqual(errors,[]);
    console.log('PASS autonomous delay, no bonus at arrival, aggregated gains, cap, lighting, reload and separate third visits');
    console.log('PASS half rail, centred gold, both green zones, idle clock, single rounds, persisted actions, capped return, tester skip and storm handoff');
  }finally{
    await browser.close();
    server.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});

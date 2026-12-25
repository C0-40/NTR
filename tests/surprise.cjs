const assert=require('node:assert/strict'), fs=require('node:fs'), http=require('node:http');
const {chromium}=require('playwright');
const server=http.createServer((req,res)=>{
  if(req.url==='/')res.end(fs.readFileSync(__dirname+'/../xiaoying-tongju-riji.html'));
  else res.writeHead(404).end();
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.NTR_CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(5500);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.clock.install();
    await require('./open-game.cjs')(p,'http://127.0.0.1:'+server.address().port);
    await p.clock.pauseAt(await p.evaluate(()=>Date.now()+1000));
    const tick=(ms=500)=>p.clock.runFor(ms);
    const tap=async selector=>{await p.locator(selector).tap();await tick()};
    async function start(day=21,days=[],offset=0,clock={now:840,arrival:1080},flowers=0){
      await p.evaluate(({day,days,offset,clock,flowers})=>{
        cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));
        mq=[];busy=dayLock=backLock=mbLock=0;tab='';$('gameUI').inert=false;
        S=def();Object.assign(S,{day:day-offset,calendarOffset:offset,surpriseDays:days,cards:{version:2,black:2,flowers,bonus:0},uncleStep:5,
          uncleStarted:true,aff:60,m:10,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
        S.seen=STORY.map(e=>e[0]);
        S.memSeen=MEMORIES.map(e=>e[0]);
        S.nstory.read=Object.fromEntries(NSTORY.map(e=>[e[0],true]));
        Math.random=()=>0;presentationPrefs.textSpeed=0;ensureDailyBase();
        goNow(0);S.trip.clock=clock;render();save();
      },{day,days,offset,clock,flowers});
      await tick();
    }
    const status=()=>p.evaluate(()=>[S.surpriseDays,S.trip?.clock.now,S.homeActToday,S.aff]);
    const inBounds=selector=>p.locator(selector).evaluate(e=>{
      const r=e.getBoundingClientRect();
      return r.width>0&&r.height>=44&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1;
    });
    for(const day of [20,36]){
      await start(day);
      assert.equal(await p.locator('#roomSurprise').count(),0);
    }
    await start(21,[],3);
    await p.evaluate(()=>{S.trip.auto=true;paintDock()});
    assert.equal(await p.locator('#roomSurprise').count(),0);
    await p.reload();
    for(const [width,height] of [[320,568],[390,844],[740,360]]){
      await p.setViewportSize({width,height});await tick();
      for(const id of ['#roomSurprise','#roomNap'])assert(await inBounds(id),width+id);
      await tap('#roomSurprise');assert(await inBounds('#giftMake'));
      await tap('#giftBack');
    }
    assert.deepEqual(await status(),[[],840,false,60]);
    console.log('PASS calendar boundaries, auto exclusion, mobile controls and cancel');
    await p.setViewportSize({width:360,height:740});
    await p.evaluate(()=>{delete S.surpriseDays;save();if(!validSaveState(S))throw Error("legacy save")});
    await p.reload();
    assert.deepEqual(await status(),[[],840,false,60]);
    await tap('#roomSurprise');
    await p.evaluate(()=>{$('giftMake').click();$('giftMake').click()});
    assert.deepEqual(await status(),[[21],870,false,60]);
    await p.reload();
    assert(await p.locator('#surprisePanel').isVisible());
    assert.equal(await p.locator('#giftCount').innerText(),'製作進度　1 / 5');
    await tap('#giftBack');
    assert(await p.locator('#roomSurprise').isDisabled());
    await p.evaluate(()=>{openSurprise();notebook.open(0)});
    assert.match(await p.locator('#notebook').innerText(),/製作驚喜[\s\S]*1 \/ 5/);
    await tap('#notebook [data-close]');
    assert(await p.evaluate(()=>validSaveState(S)&&[[20],[21,21],[21,22],[36],null].every(days=>!validSaveState({...S,surpriseDays:days}))));
    console.log('PASS early chapter jump, old save, duplicate clicks, reading reload, notebook and validation');
    for(const day of [22,23,24,35]){
      const days=(await status())[0];
      await start(day,days,3,undefined,4);
      await tap('#roomSurprise');await tap('#giftMake');
      assert.deepEqual(await status(),[[...days,day],870,false,60]);
      assert.equal(await p.evaluate(()=>S.cards.flowers),days.length<3?2:1);
      await tap('#giftBack');
    }
    assert(await p.evaluate(()=>middleGoalsComplete()));
    await p.evaluate(()=>notebook.open(0));
    assert.match(await p.locator('#notebook').textContent(),/✓ 製作驚喜/);
    await tap('#notebook [data-close]');
    await start(26,[21,22,23,24,25]);
    assert(await p.locator('#roomSurprise').isDisabled());
    console.log('PASS five independent days, final day, notebook completion, no sixth credit');
    // Insufficient stock, including after 19:30, never consumes time or the daily action.
    await p.setViewportSize({width:320,height:568});
    for(const [now,flowers] of [[900,2],[1170,0],[1260,0]]){
      await start(28,[21,22,23],0,{now,arrival:1320},flowers);
      await tap('#roomSurprise');
      assert(await p.locator('#giftMake').isDisabled());
      assert(await inBounds('#giftMake'));
      assert(await p.evaluate(()=>$('surprisePanel').scrollWidth<=$('surprisePanel').clientWidth));
      await p.evaluate(()=>$('giftMake').onclick());
      await tap('#giftBack');
      assert.deepEqual(await status(),[[21,22,23],now,false,60]);
      assert.equal(await p.evaluate(()=>S.cards.flowers),flowers);
    }
    for(const [now,light] of [[1080,'dusk'],[1169,'dusk'],[1170,'late'],[1260,'late']]){
      await start(28,[21,22,23,24],0,{now,arrival:1320},1);
      await tap('#roomSurprise');
      assert.equal(await p.locator('#giftCost').innerText(),'需要 1 朵');
      assert.equal(await p.locator('#surprisePanel').getAttribute('data-light'),light);
      await p.evaluate(()=>{$('giftMake').click();$('giftMake').onclick()});
      assert.deepEqual(await status(),[[21,22,23,24,28],now+30,false,60]);
      assert(await p.evaluate(()=>!S.cards.flowers&&S.trip.surpriseSpent===1&&validSaveState(S)));
      await tap('#giftBack');
    }
    console.log('PASS insufficient stock, 18:00 discount, 19:30 and 21:00 still cost one');
    await start(28,[21,22,23],0,{now:1070,arrival:1140},4);
    await tap('#roomSurprise');await tap('#giftMake');
    assert(await p.evaluate(()=>S.trip.surpriseSpent===3&&S.trip.clock.now===1080&&S.cards.flowers===1&&validSaveState(S)));
    await p.reload();
    assert.equal(await p.locator('#giftCost').innerText(),'已用 3 朵');
    assert(await p.evaluate(()=>S.cards.flowers===1&&S.surpriseDays.length===4));
    await tap('#giftBack');await tick(1500);
    // Actual rolls pay out on return, after spending, without changing skill or black faces.
    for(const [place,met] of [[3,false],[1,true],[0,false],[4,false]]){
      await start(29,[21],0,undefined,3);
      await p.evaluate(({place,met})=>{
        S.uncleStep=6;S.cards.bonus=1;
        Math.random=()=>met?.999:0;
        const r=outingDeck.commit(place);
        if(r.met!==met)throw Error("wrong roll");
        S.trip=makeOutingTrip(place,false,r);startTripClock(S.trip);render();save();
      },{place,met});
      await tap('#roomSurprise');
      if(place===0){
        assert(await p.locator('#giftMake').isDisabled());
        assert(await p.evaluate(()=>S.cards.flowers===0&&S.aff===66));
        await tap('#giftBack');continue;
      }
      await tap('#giftMake');await tap('#giftBack');
      assert(await p.evaluate(()=>S.cards.flowers===1&&S.cards.black===2&&S.cards.bonus===1&&S.aff===60));
      const result=await p.evaluate(()=>{
        const first=outingDeck.settle(S.trip);
        outingDeck.settle(S.trip);
        return [first.lost,S.cards.flowers,S.cards.bonus,S.surpriseDays.length,S.aff];
      });
      assert.deepEqual(result,[met?1:0,place===3?2:0,1,2,place===4?63:60]);
    }
    console.log('PASS price fixed at start, reload, shop cash-out, encounter loss, park and beach returns');
    await start(21,[],0,{now:1070,arrival:1140});
    await tap('#roomSurprise');await tap('#giftMake');
    assert(await p.evaluate(()=>S.trip.overduePending&&S.trip.clock.now===1080));
    await tap('#giftBack');await tick(1500);
    assert(await p.evaluate(()=>!S.trip.overduePending&&isInquiryTime(S.trip)));
    await start(21,[],0,{now:950,arrival:960});
    await tap('#roomSurprise');await tap('#giftMake');
    assert(await p.evaluate(()=>tripDue()&&S.trip.surpriseElapsed===10));
    await p.reload();await tick();
    assert(await p.locator('#surprisePanel').isVisible());
    await tap('#giftBack');await tick(1800);
    assert(await p.evaluate(()=>returnWindowOpen()&&S.trips===1&&!S.trip&&S.surpriseDays.length===1));
    assert.deepEqual(errors,[]);
    console.log('PASS 18:00 checkpoint, early arrival, modal reload and one return');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());

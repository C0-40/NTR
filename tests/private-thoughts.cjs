const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const root=require('node:path').resolve(__dirname,'..');
const handoff=fs.readFileSync(root+'/docs/status-thoughts-handoff-2026-12-03.md','utf8');
const topics=['alu','uncle','intimacy'];
const approved=Object.fromEntries(topics.map((topic,index)=>{
  const section=handoff.split('\n## '+(index+3)+'. ')[1].split('\n## ')[0];
  const entries={};
  for(const [,first,last,text] of section.matchAll(/^【第(\d+)(?:至(\d+))?階段[^】]*】\n\n([^\n]+)/gm)){
    for(let step=Number(first);step<=Number(last||first);step++)entries[step]=text;
  }
  assert.equal(Object.keys(entries).length,topic==='alu'?11:12);
  return [topic,entries];
}));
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
    await page.clock.install();await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:'+server.address().port);
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(PRIVATE_THOUGHTS.map(topic=>[topic.id,topic.entries]))),approved);
    async function fixture(aff=55){
      await page.evaluate(aff=>{
        cancelScenePresentation();resetMomReading();closePane();hideSqOpts();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(el=>el.classList.remove('on'));
        $('gameUI').inert=false;S=def();Object.assign(S,{day:6,aff,momIntroSeen:true,cohabToday:true});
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
      const elapsed=await page.evaluate(place=>{goNow(place);return S.trip.clock.now},place);
      assert(elapsed===840);
    }
    console.log('PASS all destinations start at 14:00');
    assert.deepEqual(await page.evaluate(()=>PLACE_META.map(place=>place.tag)),[
      '補些日用品，帶點喜歡的小點心','逛逛櫥窗，挑些日常小物','坐下歇歇，喝杯暖暖的飲品','沿著綠蔭散步，吹吹微風','聽聽海浪，看看遠方的天空'
    ]);
    await fixture(100);await page.evaluate(()=>{tab='go';render()});
    assert(!/約.*分鐘/.test(await page.locator('#pane').innerText()));

    assert.deepEqual(await page.evaluate(()=>PLACE_META.map(place=>[place.meet,place.mMul])),[[.32,.55],[.75,.95],[1.2,1.3],[.65,.85],[1.15,1.25]]);
    await page.evaluate(()=>{S.uncleStarted=true;render()});
    assert.equal(await page.locator('#mnum').innerText(),'0');
    console.log('PASS approved warm descriptions, public relationship label and place metadata');

    async function openNight(aff,met=false,place=0,enter=true,{step=1,unread=[],event=false}={}){
      await fixture(aff);
      await page.evaluate(({met,place,step,unread,event})=>{
        if(event)S.day=9;
        S.uncleStep=step;S.unease=50;S.m=event?100:0;
        unread.forEach(id=>delete S.nstory.read[id]);
        S.outToday=true;S.trip={id:place,place:PLACES[place][1],end:Date.now(),acts:[],metUncle:met};
        back();render();
      },{met,place,step,unread,event});
      await page.clock.runFor(1100);
      assert(await page.evaluate(()=>returnWindowOpen()));
      assert(!await page.locator('#nightPeek').isVisible());
      await page.locator('#mb').click();
      await page.clock.runFor(500);
      await page.locator('#sleepBtn').click();
      assert.equal(await page.locator('#daySummaryTitle').innerText(),event?'5月28日結束':'5月25日結束');
      assert(await page.locator('#daySummary').isVisible());
      assert(!await page.locator('#nightPeek').isVisible());
      if(aff===100)assert(!await page.locator('#daySummaryKicker').isVisible());
      await page.locator('#daySummaryContinue').click();
      await page.clock.runFor(200);
      assert(await page.locator('#nightPeek').isVisible());
      assert.equal(await page.locator('#nightPeek').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(40, 31, 36)');
      assert(!await page.locator('#daySummary').isVisible());
      assert(await page.getByRole('button',{name:'進入下一天',exact:true}).isVisible());
      assert(!await page.locator('#nightWindow').isVisible());
      if(enter){
        await page.locator('#nightEnter').click();
        if(await page.locator('#nightLoading').isVisible())await page.clock.runFor(2500);
      }
    }
    for(const aff of [24,25,49,50,54,55,100,0]){
      await openNight(aff);
      assert.equal(await page.locator('#nightPortrait').evaluate(el=>getComputedStyle(el).filter),'none');
      assert(await page.locator('#nightLine').isVisible());
      assert.equal(await page.locator('#nightLine').evaluate(el=>getComputedStyle(el).color),'rgb(255, 246, 239)');
      const topics=await page.locator("[data-thought-topic]").all();
      assert.equal(topics.length,3);
      for(const topic of topics)assert(await topic.isEnabled());
      assert(!await page.locator('#nightOther').isVisible());
      assert(await page.evaluate(()=>PLACE_TH[0][0].includes($('nightLine').textContent)));
    }
    await page.locator('[data-thought-topic="alu"]').click();
    const before=await page.evaluate(()=>[S.day,S.aff,S.m,S.trips,S.uncleStep,$('nightLine').textContent]);
    assert.equal(await page.locator('#focusPad').count(),0);
    await page.reload();
    assert(await page.evaluate(()=>nightReading()));
    assert.equal(await page.locator('#privateThoughtView').innerText(),approved.alu[1]);
    assert.deepEqual(await page.evaluate(()=>[S.day,S.aff,S.m,S.trips,S.uncleStep,$('nightLine').textContent]),before);
    for(const [width,height] of [[320,568],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      assert(await page.locator('#nightPeek').evaluate(el=>el.offsetWidth===innerWidth&&el.offsetHeight===innerHeight));
      const advance=page.getByRole('button',{name:'進入下一天',exact:true});
      const button=await advance.boundingBox();
      assert(button.width>=44&&button.height>=44&&button.y<26);
      assert.equal(await advance.innerText(),'');
      const scene=page.locator('#nightSheet .outingSceneBody');
      assert(await scene.evaluate(el=>el.scrollWidth<=el.clientWidth));
      await scene.evaluate(el=>el.scrollTop=el.scrollHeight);
      assert.deepEqual(await advance.boundingBox(),button);
      await scene.evaluate(el=>el.scrollTop=0);
      const heart=page.getByRole('region',{name:'小紅的心聲'});
      const portrait=await heart.locator('#nightPortrait').boundingBox();
      const card=await heart.locator('.nightVoice').boundingBox();
      assert(await heart.locator('#nightVoiceTitle').isHidden());
      assert(await page.locator('.privateThoughtChoices').isHidden());
      const view=await page.locator('#privateThoughtView').boundingBox();
      const panel=await page.locator('#privateThoughts').boundingBox();
      assert(view.y>=panel.y&&view.y+view.height<=panel.y+panel.height+1);
      const line=await heart.locator('#nightLine').boundingBox();
      assert.equal(portrait.height,portrait.width);
      assert(portrait.width>=60&&portrait.width<=160);
      assert(portrait.x<card.x&&portrait.x+portrait.width<=card.x);
      assert(line.x>=card.x&&line.x+line.width<=card.x+card.width+1);
      const date=await page.locator('#nightDate').boundingBox(),title=await page.locator('#nightPlace').boundingBox();
      assert(date.x+date.width<title.x&&title.x+title.width<button.x);
    }
    await page.getByRole('button',{name:'進入下一天',exact:true}).click();
    await page.clock.runFor(350);
    await page.reload();
    assert(await page.evaluate(()=>S.day===7&&!daySummaryOpen()&&!nightReading()&&S.trips===1));
    await page.setViewportSize({width:390,height:844});await openNight(60,true,0,true,{step:9});
    assert(await page.evaluate(()=>S.dEv[0].met&&!S.dEv[0].night.uncleEvent));
    assert(await page.locator('#nightOther').isHidden());
    // Older saves used the raw encounter to choose a pair even without a story event.
    await page.evaluate(()=>{delete nightFragment().uncleEvent;nightFragment().approach=0;save()});
    await page.reload();
    assert(await page.locator('#nightOther').isHidden());
    await openNight(60,true,0,true,{event:true});
    assert(await page.evaluate(()=>S.dEv[0].night.uncleEvent&&S.uncleStep===2));
    assert(await page.locator('#nightPair img').isVisible());
    await page.evaluate(()=>{delete nightFragment().uncleEvent;save()});
    await page.reload();
    assert(await page.locator('#nightPair img').isVisible());
    await page.emulateMedia({reducedMotion:'no-preference'});
    await openNight(60,false,0,false);
    assert.equal(await page.locator('#nightOffer #nightQuestion:visible').textContent(),'要窺探小紅今天外出狀態嗎？');
    assert(await page.locator('.peekDoor').isVisible());
    assert(await page.locator('#nightEnter').evaluate(el=>getComputedStyle(el).backgroundImage.includes('rgb(151, 88, 97)')));
    assert(await page.locator('#nightOther').isHidden());
    for(const [width,height] of [[320,568],[390,844],[844,390]]){
      await page.setViewportSize({width,height});
      const {button,body,dialog}=await page.evaluate(()=>({
        button:$('nightContinue').getBoundingClientRect().toJSON(),
        body:document.querySelector('.outingSceneBody').getBoundingClientRect().toJSON(),
        dialog:$('nightPeek').getBoundingClientRect().toJSON()
      }));
      assert(button.top>=body.height*.73&&button.height>=44);
      assert(dialog.bottom-button.bottom>=0&&dialog.bottom-button.bottom<=30);
      assert(await page.locator('.nightContinueLabel').isVisible());
    }
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>{
      window.peekCues=[];
      const fx=sceneCue,play=playGameAudio;
      sceneCue=(key,...args)=>{peekCues.push(key);fx(key,...args)};
      playGameAudio=(key,...args)=>{if(['door','peek'].includes(key))peekCues.push(key);play(key,...args)};
      $('nightEnter').click();
      const loading=$('nightLoading');
      const lead=document.querySelector('.nightLead');
      return $('nightPeek').dataset.transition==='opening'&&$('nightSheet').inert&&$('nightDetails').hidden&&
        !loading.hidden&&document.activeElement===loading&&
        getComputedStyle(lead.querySelector('.homeDoor')).animationName==='homeDoorOpen'&&getComputedStyle(lead.querySelector('.peekDoor i')).animationName==='slitSpread'&&getComputedStyle(lead).visibility==='visible'&&!nightReading();
    }));
    await page.clock.runFor(850);
    assert(await page.getByRole('status').filter({hasText:'正在打開外出紀錄'}).isVisible());
    assert(!await page.locator('#nightContinue').isVisible());
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{$('nightEnter').click();$('nightContinue').click()});
    assert(await page.evaluate(()=>S.day===6&&S.pendingDayEnd.phase==='night-peek'&&!$('nightLoading').hidden));
    await page.clock.runFor(950);
    assert.equal(await page.locator('#nightLine').textContent(),await page.evaluate(()=>nightFragment().lines[0]));
    assert.deepEqual(await page.evaluate(()=>peekCues),['peek','handle']);
    await page.clock.runFor(1250);
    assert.deepEqual(await page.evaluate(()=>peekCues),['peek','handle','thought']);
    assert(await page.locator('#nightLine').textContent());
    assert(!await page.locator('#nightLoading').isVisible());
    assert(await page.locator('#nightWindow').isVisible());
    assert(await page.locator('.peekDoor').isHidden());
    assert.equal(await page.locator('#nightWindow img').first().evaluate(image=>getComputedStyle(image).animationName),'nightSilhouetteReveal');
    const fragmentButton=await page.locator('#nightContinue').boundingBox();
    assert(fragmentButton.y<30&&fragmentButton.x>300&&fragmentButton.height>=44);
    assert(await page.locator('.nightContinueLabel').isHidden());
    const icon=page.locator('#nightContinue svg');
    assert(await icon.evaluate(svg=>{
      const box=svg.getBBox();
      return svg.getBoundingClientRect().width===24&&box.x>0&&box.y>0&&box.x+box.width<24&&box.y+box.height<24;
    }));
    assert(await page.evaluate(()=>!$('nightSheet').inert&&document.activeElement===$('nightTitle')));
    assert.equal(await page.locator('#nightLine').evaluate(el=>getComputedStyle(el).filter),'none');
    assert.equal(await page.locator('#nightWindow').evaluate(el=>getComputedStyle(el,'::after').content),'none');
    assert(await page.locator('#nightWindow').evaluate(el=>el.getBoundingClientRect().height>=innerHeight*.38));
    assert.equal(await page.locator('#nightDate').textContent(),'5月25日');
    for(const place of [0,1,2,3,4]){
      await openNight(60,true,place);
      assert.equal(await page.locator('#nightPlace').innerText(),await page.evaluate(place=>'原定地點・'+PLACES[place][1],place));
    }
    await page.reload();
    assert.equal(await page.locator('#nightPlace').innerText(),'原定地點・海邊');
    assert.equal(await page.locator('#nightPeek').locator('.nightMoon,.nightShutters,#focusPad').count(),0);

    await openNight(60,false,0,false);
    await page.locator('#nightEnter').click();
    assert(await page.locator('#nightLoading').isVisible());
    await page.reload();
    assert(await page.evaluate(()=>S.day===6&&nightReading()&&$('nightLoading').hidden&&S.trips===1));

    await openNight(60,false,0,false);
    await page.locator('#nightContinue').click();
    assert(await page.evaluate(()=>$('nightPeek').dataset.transition==='skipping'&&$('nightDetails').hidden&&
      getComputedStyle(document.querySelector('.peekDoor i')).animationName!=='slitSpread'&&S.day===6));
    await page.evaluate(()=>{$('nightEnter').click();$('nightContinue').click();});
    await page.clock.runFor(850);
    assert(!await page.locator('#nightPeek').isVisible());
    assert(await page.evaluate(()=>S.day===7&&!daySummaryOpen()&&S.trips===1));

    await openNight(60,false,0,false);
    await page.locator('#nightContinue').click();
    await page.reload();
    await page.clock.runFor(1500);
    assert(await page.evaluate(()=>S.day===7&&!$('nightPeek').open&&S.trips===1));

    // A previous-version save taken while reading shows the summary before restoring the fragment.
    await page.emulateMedia({reducedMotion:'reduce'});
    await openNight(60);
    assert(await page.evaluate(()=>nightReading()&&$('nightLoading').hidden&&!nightTransitionTimer));
    const legacyLine=await page.locator('#nightLine').innerText();
    await page.evaluate(()=>{nightFragment().beliefs={};S.pendingDayEnd=null;S.sleepRun.phase='night-peek';save()});
    await page.reload();
    assert(await page.evaluate(()=>daySummaryOpen()&&!document.getElementById('nightPeek').open&&S.trips===1));
    await page.locator('#daySummaryContinue').click();
    assert(await page.evaluate(()=>nightReading()&&S.trips===1));
    assert.equal(await page.locator('#nightLine').innerText(),legacyLine);
    await page.locator('[data-thought-topic="uncle"]').click();
    assert.equal(await page.locator('#privateThoughtView').innerText(),approved.uncle[1]);
    await page.locator('#privateThoughtBack').click();
    await page.locator('[data-thought-topic="intimacy"]').click();
    assert.equal(await page.locator('#privateThoughtView').innerText(),approved.intimacy[1]);

    async function reachUneaseSummary(aff,unease,{first=false,auto=false}={}){
      await fixture(aff);
      await page.evaluate(({unease,first,auto})=>{
        S.unease=unease;S.uneaseIntroduced=!first;S.uncleStep=1;S.outToday=!auto;
        if(!auto)S.dEv=[{id:0,night:{day:S.day,aff:S.aff,lines:['測試'],beliefs:{},approach:-1}}];
        sleepDay();
      },{unease,first,auto});
      if(auto){
        for(let i=0;i<20&&!await page.locator('#daySummary').isVisible();i++){
          await page.clock.runFor(200);
          if(await page.locator('#automaticReview').isVisible())await page.evaluate(()=>continueAutomaticReview());
        }
      }
      assert(await page.locator('#daySummary').isVisible());
    }
    await reachUneaseSummary(98,20);
    assert.equal(await page.locator('#daySummaryUnease').textContent(),'不安度不足（20／30）');
    assert(await page.evaluate(()=>S.aff===98&&S.unease===20&&!S.uneaseMaxAffinitySeen));
    await page.reload();
    await page.getByRole('button',{name:'進入下一天',exact:true}).click();
    await page.clock.runFor(450);
    assert(await page.evaluate(()=>S.day===7&&!$('nightPeek').open));
    assert(await page.locator('#roomUnease').isHidden());
    await page.evaluate(()=>goNow(0));
    assert.equal(await page.locator('#roomUneaseValue').textContent(),'35／50');
    await page.reload();
    assert.equal(await page.locator('#roomUneaseValue').textContent(),'35／50');
    assert(await page.evaluate(()=>S.aff===98&&S.unease===35));

    await reachUneaseSummary(98,30);
    assert(await page.evaluate(()=>S.aff===98&&S.unease===30&&hasNightPeek()));
    await page.reload();
    await page.locator('#daySummaryContinue').click();
    assert(await page.locator('#nightPeek').isVisible());
    await page.locator('#nightEnter').click();
    assert(await page.locator('#privateThoughtLock').isVisible());
    assert(await page.locator('[data-thought-topic="alu"]').isDisabled());
    await page.evaluate(()=>selectThoughtTopic('alu'));
    assert(await page.locator('#privateThoughtView').isHidden());
    await page.locator('#nightContinue').click();
    await page.clock.runFor(450);
    assert(await page.evaluate(()=>S.day===7&&S.unease===30));

    await openNight(60,false,0,false);
    await page.evaluate(()=>{S.unease=30;save()});
    await page.locator('#nightEnter').click();
    assert(await page.locator('[data-thought-topic="alu"]').isDisabled());
    const meter=page.getByRole('meter',{name:'欲求度'});
    for(const [value,title] of [[0,'清澀'],[19,'清澀'],[20,'覺醒'],[39,'覺醒'],[40,'悶騷'],[59,'悶騷'],[60,'飢渴'],[79,'飢渴'],[80,'沉淪'],[100,'沉淪']]){
      await page.evaluate(value=>{S.desire.value=value;paintNightDesire()},value);
      assert.equal(await page.locator('#nightDesireTitle').innerText(),title);
      assert.equal(await page.locator('#nightDesireValue').innerText(),value+' / 100');
      assert.equal(await meter.getAttribute('aria-valuenow'),String(value));
      assert.deepEqual(await meter.locator('span').evaluateAll(spans=>spans.map(span=>span.style.getPropertyValue('--desire-fill'))),
        [0,20,40,60,80].map(start=>Math.min(100,Math.max(0,(value-start)*5))+'%'));
    }
    console.log('PASS five exact desire bands and segment fills are visible while private thoughts are locked');

    await reachUneaseSummary(98,50);
    await page.reload();
    await page.locator('#daySummaryContinue').click();
    await page.locator('#nightEnter').click();
    assert(await page.locator('[data-thought-topic="alu"]').isEnabled());
    await page.locator('#nightContinue').click();
    await page.clock.runFor(450);
    await reachUneaseSummary(100,49);
    await page.locator('#daySummaryContinue').click();
    await page.locator('#nightEnter').click();
    assert(await page.locator('[data-thought-topic="alu"]').isDisabled());

    await reachUneaseSummary(60,15,{first:true});
    assert(await page.evaluate(()=>S.uneaseIntroduced&&S.unease===30));
    await page.locator('#daySummaryContinue').click();
    assert(await page.locator('#nightPeek').isVisible());

    await reachUneaseSummary(60,15,{auto:true});
    assert(await page.evaluate(()=>S.unease===15&&!hasNightPeek()));
    assert(await page.locator('#daySummaryUnease').isVisible());
    console.log('PASS unease threshold, first opportunity, daily cap snapshot, fresh accumulation at affinity 100, reload and sleep-settled outing');

    for(const [step,unread,expected] of [[5,[45],4],[6,[45],4],[6,[],6],[10,[100],9],[11,[],11]]){
      await openNight(60,false,0,true,{step,unread});
      for(const topic of topics){
        await page.locator('[data-thought-topic="'+topic+'"]').click();
        assert.equal(await page.locator('#privateThoughtView').innerText(),approved[topic][expected]);
        await page.locator('#privateThoughtBack').click();
      }
      assert.equal(await page.evaluate(()=>S.uncleStep),step);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS full-screen loading, locked advance, reload and reduced motion, same-day silhouette, thoughts, and mobile layouts');
    console.log('PASS quoted thoughts at all mapped stages, old-fragment hydration, pending identity/promise/rain safeguards, and stage11');
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1)});

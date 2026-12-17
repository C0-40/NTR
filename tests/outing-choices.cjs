const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const server=http.createServer((request,response)=>{
  const name=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
  try{response.end(fs.readFileSync(path.join(root,name)));}
  catch{response.writeHead(404);response.end();}
});

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:320,height:640},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.clock.install({time:new Date("2026-12-10T12:00:00Z")});
    await page.clock.pauseAt(new Date("2026-12-10T12:00:01Z"));
    await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:'+server.address().port+'/?test=1');

    async function fixture(day,step,random=.99,extra={}){
      await page.evaluate(({day,step,random,extra})=>{
        cancelScenePresentation();resetMomReading();closePane();hideSqOpts();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(el=>el.classList.remove('on'));
        S=def();Object.assign(S,{day,uncleStep:step,momIntroSeen:true,aff:100,cohabToday:true,...extra});
        S.seen=STORY.map(event=>event[0]);S.memSeen=MEMORIES.map(event=>event[0]);
        S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
        S.nstory.milestones['10-return']=true;
        S.outingNotes={day,slots:[0,3],chosen:null,risk:[0,0]};
        mq=[];tab='';busy=backLock=mbLock=dayLock=0;
        Math.random=()=>random;ensureDailyBase();render();save();
      },{day,step,random,extra});
    }
    async function beginManual(slot){
      await page.locator('.dock [data-t="go"]').click();
      await page.locator('.outingNote').nth(slot).click();
      await page.locator('#dlg').click();
      await page.clock.runFor(850);
    }
    async function returnHome(){
      await page.locator('#roomNap').click();await page.locator('#outingNapSkip').click();
      await page.clock.runFor(1100);
      const chapter=page.locator('#nstorySkip');
      if(await chapter.isVisible())await chapter.click();
      else if(await page.locator('#mask.return-window').isVisible())await page.locator('#mb').click();
      else assert(await page.evaluate(()=>!S.trip&&!S.pendingObs&&!S.roomTransit));
      await page.clock.runFor(350);
    }
    async function nextDay(){
      if(await page.locator('#automaticReview').isVisible())await page.locator('#automaticReviewContinue').click();
      if(await page.locator('#daySummary').isVisible())await page.locator('#daySummaryContinue').click();
      if(await page.locator('#nightPeek').isVisible())await page.locator('#nightContinue').click();
      await page.clock.runFor(450);
    }
    async function sleep(){
      await page.locator('#sleepBtn').click();
      await page.clock.runFor(900);
    }
    async function unlockLateOnDay29(){
      await fixture(29,10,.1,{m:90,uncleStarted:true});
      await sleep();
      assert(await page.evaluate(()=>S.uncleStep===11&&maskOpen()&&!S.lateOutingCompleted));
      await page.locator('#mb').click();
      await page.clock.runFor(350);
    }

    await fixture(23,6,.1);
    await page.locator('.dock [data-t="go"]').click();
    const notes=page.locator('.outingNote');
    assert.equal(await page.locator('#pane h2').innerText(),'想提議去哪裡？');
    assert.equal(await page.locator('.outingEncounterHint').innerText(),'小紅外出時，有機會遇見強叔。');
    assert(!/約.*分鐘/.test(await page.locator('#pane').innerText()));
    assert.equal(await notes.locator('.outingNoteName .uiIcon').count(),2);
    assert.notEqual(await notes.nth(0).locator('.outingNoteName path').first().getAttribute('d'),
      await notes.nth(1).locator('.outingNoteName path').first().getAttribute('d'));
    assert(await page.locator('#outingChoiceShade').isVisible());
    assert(await page.evaluate(()=>{
      const pane=$('pane').getBoundingClientRect();
      const notes=[...document.querySelectorAll('.outingNotes button')].map(el=>el.getBoundingClientRect());
      return Math.abs(pane.top+pane.height/2-innerHeight/2)<3&&notes.length===2&&
        notes[0].top===notes[1].top&&notes[0].right<notes[1].left&&notes[0].width===notes[1].width&&
        document.activeElement?.dataset.noteSlot==='0';
    }));
    await page.keyboard.press('Escape');
    assert(!await page.locator('#outingChoiceShade').isVisible());
    await page.locator('.dock [data-t="go"]').click();
    await notes.nth(0).click();
    assert(await notes.nth(0).isDisabled());
    assert(await notes.nth(1).isEnabled());
    assert.equal(await page.locator('#pane [role="status"] strong').innerText(),'小紅婉拒了你的提議');
    assert.equal(await page.locator('.outingNoteSpeech').innerText(),'小紅：唔……今天不太想去那邊。你再挑一個嘛。');
    assert.equal(await notes.nth(0).locator('.outingRejectSeal').innerText(),'婉拒');
    assert(await notes.nth(1).evaluate(el=>el.classList.contains('is-alternative')));
    assert(await page.evaluate(()=>!S.trip&&!S.outToday&&!S.roomTransit));
    await page.reload();
    await page.locator('.dock [data-t="go"]').click();
    assert(await notes.nth(0).isDisabled());
    await page.locator('#pane .pane-x').click();
    await sleep();
    assert(await page.evaluate(()=>S.sleepRun.autoTrip.id===3&&S.outingNotes.chosen===1&&S.trips===1));
    await nextDay();
    await page.locator('.dock [data-t="go"]').click();
    assert(await page.evaluate(()=>S.outingNotes.slots[0]===0&&S.outingNotes.carriedSlot===0&&S.outingNotes.risk[0]===1));
    const retained=notes.nth(0);
    const retainedLabel=retained.locator('.outingCarriedLabel');
    const hunch=retained.locator(':scope > span + .outingHunch');
    const hunchText='這個地方……總有點不好的預感。【遭遇強叔機率提升】';
    assert.equal(await retainedLabel.innerText(),'上次留下');
    assert(await retainedLabel.evaluate(el=>{
      const chip=el.getBoundingClientRect(),note=el.closest('.outingNote').getBoundingClientRect();
      const name=el.parentElement.querySelector('.outingNoteName').getBoundingClientRect();
      return name.right<chip.left&&chip.top<name.bottom&&chip.bottom>name.top&&chip.top-note.top<22&&note.right-chip.right<12;
    }));
    assert.equal(await hunch.innerText(),hunchText);
    assert.equal(await notes.nth(1).locator('.outingCarriedLabel,.outingHunch').count(),0);
    assert(!(await notes.nth(0).innerText()).includes('%'));
    assert(await notes.nth(0).isEnabled());
    await page.evaluate(()=>{Math.random=()=>0});
    await retained.click();
    assert(await page.evaluate(()=>S.roomTransit?.place===0&&S.outingNotes.rejectedSlot==null));
    assert.equal(await page.locator('.outingRejectSeal').count(),0);
    console.log('PASS carried hint survives reload and an encounter-marked location cannot be refused');

    await fixture(6,0,.99);
    await page.evaluate(()=>{S.outingNotes={day:6,slots:[0,3],risk:[1,0],carriedSlot:0};render()});
    await page.locator('.dock [data-t="go"]').click();
    assert.equal(await notes.nth(0).locator('.outingHunch').innerText(),'這個地方……總有點不好的預感。');
    assert(await page.locator('.outingEncounterHint').isHidden());
    assert(!/約.*分鐘/.test(await page.locator('#pane').innerText()));
    await notes.nth(0).click();
    assert(await page.locator('#dlg').isVisible());
    assert(await page.locator('#av').isVisible());
    assert(await page.locator('.topHud').isHidden());
    assert(await page.locator('.dock').isHidden());
    await page.reload();
    assert(await page.locator('.topHud').isHidden());
    await page.locator('#dlg').click();
    await page.clock.runFor(800);
    assert(await page.locator('.topHud').isVisible());
    console.log('PASS Day 6 has no uncle label and departure hides controls until the exit transition completes');

    await page.emulateMedia({reducedMotion:'no-preference'});
    await fixture(15,4,.699);
    await page.locator('.dock [data-t="go"]').click();
    assert(await page.evaluate(()=>{
      document.querySelector('[data-note-slot="1"]').click();
      const rejected=document.querySelector('.outingNote.is-rejected');
      const seal=rejected?.querySelector('.outingRejectSeal');
      return rejected&&getComputedStyle(rejected).animationName==='outingNoteRefused'&&
        getComputedStyle(seal).animationName==='outingRejectInk'&&document.activeElement?.dataset.noteSlot==='0';
    }));
    await page.evaluate(()=>{Math.random=()=>0});
    await notes.nth(0).click();
    assert(await page.evaluate(()=>scenePresentation.phase==='departure-dialogue'));
    if(await page.evaluate(()=>isTyping($('say'))))await page.locator('#dlg').press('Enter');
    await page.locator('#dlg').press('Enter');
    await page.clock.runFor(850);
    assert(await page.evaluate(()=>S.trip.id===0&&S.outingNotes.rejectedSlot===1));
    await page.emulateMedia({reducedMotion:'reduce'});
    await fixture(15,4,.7);await beginManual(0);
    assert(await page.evaluate(()=>S.trip.id===0&&S.outingNotes.rejectedSlot==null));
    console.log('PASS 70% boundary, one veto, paper animation, seal, and focus on the alternative');

    for(const [day,risk,random,expected] of [
      [3,2,0,false],[6,0,.25,false],[7,1,.44,true],[15,2,.44,true],
      [16,0,.24,true],[16,1,.45,false],[16,2,.44,true],[16,2,.45,false]
    ]){
      assert.equal(await page.evaluate(({day,risk,random})=>{
        S.day=day;S.uncleStep=6;S.outingMisses=0;S.outingNotes={day,slots:[0,3],risk:[risk,0]};
        Math.random=()=>random;return uncleAppearRoll(0);
      },{day,risk,random}),expected);
    }
    assert.deepEqual(await page.evaluate(()=>{
      S.day=17;S.outingNotes={day:16,slots:[0,3],risk:[2,0],chosen:1};
      const {risk,slots}=todaysOutingNotes();
      return [risk,slots[0],slots[1]!==3];
    }),[[2,0],0,true]);
    console.log('PASS day boundaries, per-note increments, and the two-increment cap');

    await fixture(16,6,.99,{aff:90});
    await beginManual(0);
    assert(await page.evaluate(()=>!S.trip.metUncle));
    await page.reload();
    await page.evaluate(()=>{Math.random=()=>.99});
    assert(await page.evaluate(()=>!S.trip.metUncle));
    await returnHome();
    assert.equal(await page.evaluate(()=>S.outingMisses),1);
    await sleep();await nextDay();await sleep();
    assert(await page.evaluate(()=>!S.sleepRun.autoTrip.metUncle&&S.outingMisses===2&&S.trips===2));
    await page.reload();await page.evaluate(()=>{Math.random=()=>.99});
    assert.equal(await page.evaluate(()=>S.outingMisses),2);
    await nextDay();await beginManual(0);
    assert(await page.evaluate(()=>S.day===18&&!S.trip.metUncle));
    await returnHome();await sleep();await nextDay();await beginManual(0);
    assert(await page.evaluate(()=>S.day===19&&!S.trip.metUncle));
    await returnHome();await sleep();await nextDay();await beginManual(0);
    assert(await page.evaluate(()=>S.day===20&&S.trip.metUncle));
    await returnHome();
    assert(await page.evaluate(()=>S.outingMisses===0&&S.trips===5));
    console.log('PASS four manual/automatic misses guarantee the fifth settled encounter, with no reroll after reload');

    await fixture(25,9,.49);
    await page.locator('.dock [data-t="go"]').click();
    assert.equal(await notes.count(),2);
    await fixture(25,10,.99);
    await page.evaluate(()=>{
      delete S.nstory.read[100];
      delete S.nstory.milestones['10-return'];
      S.outingNotes.ownOuting=false;
      save();
    });
    await page.reload();
    await page.evaluate(()=>{Math.random=()=>.99});
    await page.locator('.dock [data-t="go"]').click();
    assert.equal(await notes.count(),0);
    assert.equal(await page.locator('#say').textContent(),'不用你提議了，我今天想自己出外逛逛……');
    assert(await page.evaluate(()=>!S.nstory.read[100]&&!S.nstory.milestones['10-return']&&S.roomTransit?.kind==='departure'&&!S.trip));
    const selected=await page.evaluate(()=>S.roomTransit.place);
    await page.reload();
    assert.equal(await page.locator('#say').textContent(),'不用你提議了，我今天想自己出外逛逛……');
    await page.locator('#dlg').click();await page.clock.runFor(850);
    assert(await page.evaluate(place=>S.trip?.id===place&&S.outToday,selected));
    console.log('PASS daily post-rain autonomy with no read/return flags, including legacy saves with a failed 50% roll');

    // These tests exercise the empty-room branch under both encounter outcomes.
    // daily-lines.cjs checks the independent 70% draw and both morning flows.
    await page.addInitScript(()=>addEventListener("DOMContentLoaded",()=>{window.leavesBeforeWake=()=>true}));
    await page.evaluate(()=>{window.leavesBeforeWake=()=>true});
    const intro=()=>page.evaluate(()=>S.trip?.morningIntro);
    const progress=page.locator('#roomTripProgress');
    const cue=page.locator('#morningCue');
    const card=page.locator('#tripInspect');
    async function expectMorningIntro(met){
      assert(await page.evaluate(met=>S.trip.leftEarly&&S.trip.metUncle===met&&S.outToday&&!maskOpen(),met));
      assert(!await page.locator('#av').isVisible());
      assert(!await page.locator('#roomNap').isVisible());
      assert(!await progress.isVisible());
    }
    async function finishMorning(){
      for(let checks=0;checks<50&&await intro();checks++)await page.clock.runFor(100);
      assert.equal(await intro(),undefined);
      assert(await progress.isVisible());
      assert.equal(await page.locator('#roomTripLabel').innerText(),'小紅已經出門了');
      assert.equal(await page.locator('#roomTripClock').innerText(),'14:00');
      assert(await page.locator('#roomNap').isVisible());
    }

    await fixture(25,10,.99,{outToday:true});
    await page.evaluate(()=>{
      delete S.nstory.read[100];delete S.nstory.milestones['10-return'];
      S.dEv=[{night:{day:S.day,aff:S.aff,lines:['前一日心聲'],beliefs:{}},id:0}];
      S.outingNotes={day:26,slots:[0,3],risk:[0,0],chosen:null};
    });
    await sleep();await nextDay();
    assert.equal(await intro(),'empty');
    await expectMorningIntro(false);
    assert(!await cue.isVisible()&&!await card.isVisible());
    const trip=await page.evaluate(()=>[S.trip.uid,S.trip.id,S.trip.metUncle,S.trips]);
    await page.reload();
    assert.equal(await intro(),'empty');
    assert.deepEqual(await page.evaluate(()=>[S.trip.uid,S.trip.id,S.trip.metUncle,S.trips]),trip);
    await page.clock.runFor(850);
    assert.equal(await intro(),'call');
    const searchBox=await cue.boundingBox();
    assert.equal(searchBox.height,104);
    assert((await cue.locator('b').boundingBox()).y<searchBox.y);
    assert.match(await cue.innerText(),/阿祿[\s\S]*……小紅？/);
    assert(!await card.isVisible()&&!await progress.isVisible());
    await page.reload();
    assert.equal(await intro(),'call');
    await page.clock.runFor(1020);
    assert.equal(await intro(),'notice');
    assert.deepEqual(await cue.boundingBox(),searchBox);
    assert(await cue.locator('b').isHidden());
    assert.equal(await cue.innerText(),'你在家找不到小紅，她已經先出外了');
    assert(!await card.isVisible()&&!await progress.isVisible());
    await page.reload();
    assert.equal(await intro(),'notice');
    assert.equal(await page.evaluate(()=>S.morningOutingCount),1);
    await page.clock.runFor(1700);
    assert.equal(await intro(),'card',await page.evaluate(()=>JSON.stringify({trip:S.trip?.morningIntro,phase:scenePresentation.phase,day:S.day,count:S.morningOutingCount})));
    assert(await card.isVisible());
    assert(await cue.isHidden());
    assert(await progress.isHidden());
    await page.reload();
    assert.equal(await intro(),'card');
    await page.clock.runFor(490);
    assert.equal(await intro(),undefined);
    assert.equal(await progress.evaluate(el=>el.value),0);
    assert.equal(await page.locator('#roomTripClock').innerText(),'14:00');
    assert.deepEqual(await page.evaluate(()=>[S.trip.uid,S.trip.id,S.trip.metUncle,S.trips]),trip);
    await page.reload();
    assert(!await cue.isVisible());
    assert(await progress.isVisible());
    await returnHome();
    assert(await page.locator('.dock [data-t="home"]').isEnabled());
    assert(await page.locator('.dock [data-t="go"]').isDisabled());
    assert(await page.evaluate(()=>S.trips===1&&S.outingMisses===0&&S.uncleStep===10&&!S.lateOutingCompleted));
    await page.evaluate(()=>{Math.random=()=>.1});
    await sleep();await nextDay();
    assert.equal(await intro(),'empty');
    await expectMorningIntro(false); // Missing rain return acknowledgement still blocks an encounter;
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await page.locator('#morningShade').evaluate(el=>getComputedStyle(el).animationName),'morningShadeIn');
    await page.clock.runFor(850);
    assert.equal(await cue.evaluate(el=>getComputedStyle(el).animationName),'morningCueIn');
    assert.equal(await cue.locator('span').innerText(),'……小紅？已經出外了嗎？');
    await page.clock.runFor(1450);
    assert.equal(await intro(),'listen');
    assert(await cue.isHidden());
    await page.clock.runFor(360);
    assert.equal(await cue.innerText(),'你在家找不到小紅，她已經先出外了');
    await page.clock.runFor(1620);
    assert.equal(await card.evaluate(el=>getComputedStyle(el).animationName),'morningCardIn');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.clock.runFor(480);
    assert.equal(await progress.evaluate(el=>el.value),0);
    await returnHome();
    assert(await page.evaluate(()=>S.day===27&&S.trips===2&&S.outingMisses===0));
    for(const [number,line] of [[3,'……小紅，到底去了哪兒……'],[4,'……'],[5,'……']]){
      await page.evaluate(()=>{Math.random=()=>.99});
      await sleep();await nextDay();
      await page.clock.runFor(850);
      assert.equal(await cue.locator('span').innerText(),line);
      assert.equal(await page.evaluate(()=>S.morningOutingCount),number);
      await finishMorning();
      await returnHome();
    }
    console.log('PASS five mornings, exact dialogue and narration rotation, action clock start and reload without replaying a beat');

    for(const random of [.1,.99]){
      await unlockLateOnDay29();
      await page.evaluate(random=>{
        S.outingNotes={day:30,slots:[0,3],risk:[0,0],chosen:null};
        Math.random=()=>random;
      },random);
      await nextDay();
      assert(await page.evaluate(()=>S.day===30&&S.uncleStep===11&&S.trip.leftEarly&&!canOfferFinalEnding()));
      await expectMorningIntro(random===.1);
      await finishMorning();
      await page.reload();
      assert(await page.evaluate(()=>S.trip.leftEarly&&!endingMode()));
      await returnHome();
      assert(await page.evaluate(()=>S.day===30&&S.lateOutingCompleted&&endingMode()&&S.trips===2));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS late autonomous plan is stable, with a reserved late outing ahead of the day-30 ending');
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

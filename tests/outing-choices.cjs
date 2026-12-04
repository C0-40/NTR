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
    await page.clock.install();
    await page.goto('http://127.0.0.1:'+server.address().port);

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
      await page.locator('#roomNap').click();
      await page.clock.runFor(1100);
      await page.locator('#mb').click();
      await page.clock.runFor(350);
    }
    async function nextDay(){
      if(await page.locator('#automaticReview').isVisible())await page.locator('#automaticReviewContinue').click();
      await page.locator('#daySummaryContinue').click();
      await page.locator('#nightContinue').click();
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

    await fixture(8,4,.1);
    await page.locator('.dock [data-t="go"]').click();
    const notes=page.locator('.outingNote');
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
    assert.match(await notes.nth(0).innerText(),/不好的預感/);
    assert(!(await notes.nth(0).innerText()).includes('%'));
    assert(await notes.nth(0).isEnabled());
    console.log('PASS rejected suggestion survives reload and automatic outing preserves the unused note');

    await page.emulateMedia({reducedMotion:'no-preference'});
    await fixture(15,4,.49);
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
    await fixture(15,4,.5);await beginManual(0);
    assert(await page.evaluate(()=>S.trip.id===0&&S.outingNotes.rejectedSlot==null));
    console.log('PASS 50% boundary, one veto, paper animation, seal, and focus on the alternative');

    for(const [day,risk,random,expected] of [
      [5,2,0,false],[6,0,.6,false],[7,1,.69,true],[15,2,.79,true],
      [16,0,.7,false],[16,1,.79,true],[16,2,.89,true],[16,2,.9,false]
    ]){
      assert.equal(await page.evaluate(({day,risk,random})=>{
        S.day=day;S.outingMisses=0;S.outingNotes={day,slots:[0,3],risk:[risk,0]};
        Math.random=()=>random;return uncleAppearRoll(0);
      },{day,risk,random}),expected);
    }
    assert.deepEqual(await page.evaluate(()=>{
      S.day=17;S.outingNotes={day:16,slots:[0,3],risk:[2,0],chosen:1};
      const {risk,slots}=todaysOutingNotes();
      return [risk,slots[0],slots[1]!==3];
    }),[[2,0],0,true]);
    console.log('PASS day boundaries, per-note increments, and the two-increment cap');

    await fixture(16,0);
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
    assert(await page.evaluate(()=>S.day===18&&S.trip.metUncle));
    await returnHome();
    assert(await page.evaluate(()=>S.outingMisses===0&&S.trips===3));
    console.log('PASS two manual/automatic misses guarantee the third settled encounter, with no reroll after reload');

    await fixture(25,9,.49);
    await page.locator('.dock [data-t="go"]').click();
    assert.equal(await notes.count(),2);
    await fixture(25,10,.49);
    await page.evaluate(()=>{delete S.nstory.read[100];delete S.nstory.milestones['10-return']});
    await page.locator('.dock [data-t="go"]').click();
    assert.equal(await notes.count(),1);
    assert(await page.evaluate(()=>S.outingNotes.ownOuting&&!S.nstory.read[100]&&!S.nstory.milestones['10-return']));
    await fixture(25,10,.5);
    await page.locator('.dock [data-t="go"]').click();
    assert.equal(await notes.count(),2);
    await page.reload();
    await page.evaluate(()=>{Math.random=()=>0});
    await page.locator('.dock [data-t="go"]').click();
    assert.equal(await notes.count(),2);
    assert.equal(await page.evaluate(()=>S.outingNotes.ownOuting),false);
    console.log('PASS post-rain stage gate with no read/return flags, 50% boundary and same-day reload');

    await fixture(25,11,.1);
    await sleep();
    await nextDay();
    assert.equal(await page.locator('#roomTripLabel').innerText(),'小紅已經出門了');
    assert(await page.locator('#roomTripProgress').isVisible());
    assert(!await page.locator('#av').isVisible());
    assert(await page.evaluate(()=>S.day===26&&S.earlyOutingSeen&&S.trip.leftEarly&&S.trip.metUncle&&!maskOpen()));
    await page.reload();
    assert(await page.evaluate(()=>S.trip.leftEarly&&S.trip.departureRead&&S.trips===1));
    await returnHome();
    assert(await page.locator('.dock [data-t="home"]').isEnabled());
    await sleep();await nextDay();
    assert(await page.evaluate(()=>S.day===27&&!S.trip));
    await page.evaluate(()=>{Math.random=()=>.1});
    await page.locator('.dock [data-t="go"]').click();
    assert.equal(await notes.count(),1);
    assert.equal(await notes.innerText(),'讓小紅出門');
    await notes.click();await page.locator('#dlg').click();await page.clock.runFor(850);
    assert(await page.evaluate(()=>S.trip&&!S.trip.leftEarly&&S.outingNotes.chosen!=null));

    await fixture(25,11,.99);
    await sleep();
    await page.evaluate(()=>{S.outingNotes={day:26,slots:[0,3],risk:[0,0],chosen:null,ownOuting:true}});
    await nextDay();
    assert(await page.evaluate(()=>S.day===26&&!S.trip&&!S.outingNotes.ownPlan.metUncle));
    const plannedPlace=await page.evaluate(()=>S.outingNotes.slots[S.outingNotes.ownPlan.slot]);
    await page.reload();await page.evaluate(()=>{Math.random=()=>0});
    await sleep();
    assert(await page.evaluate(id=>S.sleepRun.autoTrip.id===id&&!S.sleepRun.autoTrip.metUncle,plannedPlace));
    await nextDay();
    assert(await page.evaluate(()=>S.day===27&&S.trip.leftEarly&&S.trip.metUncle&&S.outingMisses===2));

    await unlockLateOnDay29();await nextDay();
    assert(await page.evaluate(()=>S.day===30&&S.uncleStep===11&&S.trip.leftEarly&&!canOfferFinalEnding()));
    assert.equal(await page.locator('#roomTripLabel').innerText(),'小紅已經出門了');
    await page.reload();
    assert(await page.evaluate(()=>S.trip.leftEarly&&!endingMode()));
    await returnHome();
    assert(await page.evaluate(()=>S.day===30&&S.lateOutingCompleted&&endingMode()&&S.trips===2));

    await unlockLateOnDay29();await page.evaluate(()=>{
      S.outingNotes={day:30,slots:[0,3],risk:[0,0],chosen:null,ownOuting:true};Math.random=()=>.99;
    });await nextDay();
    assert(await page.evaluate(()=>S.day===30&&S.uncleStep===11&&!S.trip&&!S.outingNotes.ownPlan.metUncle&&!canOfferFinalEnding()));
    await page.reload();
    await beginManual(0);
    assert(await page.evaluate(()=>S.trip&&!S.trip.metUncle&&!S.trip.leftEarly));
    await returnHome();
    assert(await page.evaluate(()=>S.day===30&&S.lateOutingCompleted&&endingMode()));
    assert.deepEqual(errors,[]);
    console.log('PASS late autonomous plan is stable, with a reserved late outing ahead of the day-30 ending');
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

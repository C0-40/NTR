const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const handoff=fs.readFileSync(path.join(root,'docs/living-room-dialogue-handoff-2026-12-04.md'),'utf8');
const script=fs.readFileSync(path.join(root,'docs/game-script.md'),'utf8');
const dialogue=section=>[...section.matchAll(/^\d\. 小紅：(.+)$/gm)].map(match=>match[1]);
const approved=fs.readFileSync(path.join(root,'docs/uncle-route-text-handoff-2026-12-08.md'),'utf8');
const sections=approved.split(/^## \d+\. /m);
const nt=[[],...sections.slice(4,15).map((chapter,i)=>{
  if(i===2)return [];
  const block=chapter.split(/^### 回家後的客廳對話[^\n]*\n/m)[1].split(/^### /m)[0];
  return block.split(/^第[一二三]則\n/m).slice(1).map(text=>text.trim());
})];
const flat=dialogue(handoff.split('## 7．')[1].split('## 8．')[0]);
const talk=Array.from({length:6},(_,i)=>script.split('## 在家對話 / TALK-'+i+'\n')[1].split('## ')[0].trim().split('\n\n')[1].split('\n'));
assert(talk.every(group=>group.length===5));
assert.equal(nt.length,12);
assert.equal(nt.flat().length,30);
assert(nt.slice(1).every((lines,i)=>lines.length===(i===2?0:3)));
assert.equal(flat.length,4);
const html=fs.readFileSync(path.join(root,'xiaoying-tongju-riji.html'),'utf8');
assert.equal(html,fs.readFileSync(path.join(root,'小櫻的同居日記.html'),'utf8'));
for(const [key,lines] of [['FLAT_TALK',flat],...nt.slice(1).map((lines,i)=>['NT-'+(i+1),lines])]){
  const part=script.split('## 在家對話 / '+key+'\n')[1].split(/^## /m)[0];
  assert.deepEqual([...part.matchAll(/^小紅：(.+)$/gm)].map(match=>match[1]),lines);
}
const server=http.createServer((request,response)=>{
  try{
    const name=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
    response.setHeader('Content-Type',name.endsWith('.png')?'image/png':name.endsWith('.woff2')?'font/woff2':'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root,name)));
  }catch{response.writeHead(404);response.end()}
});

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.NTR_CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    page.on('dialog',dialog=>dialog.accept());
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.clock.install();
    await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:'+server.address().port+'/?test=1');
    assert.deepEqual(await page.evaluate(()=>[NT,FLAT_TALK,TALK]),[nt,flat,talk]);

    async function fixture(step=0,aff=60,m=0){
      await page.evaluate(({step,aff,m})=>{
        cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(el=>el.classList.remove('on'));
        $('gameUI').inert=false;S=def();
        Object.assign(S,{day:24,aff,m,uncleStep:step,uncleStarted:step>0,momIntroSeen:true,cohabToday:true});
        S.seen=STORY.map(event=>event[0]);S.cohabSeen=S.seen.slice();S.memSeen=MEMORIES.map(event=>event[0]);
        mq=[];tab='';busy=backLock=mbLock=dayLock=0;
        Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});
        Math.random=()=>.99;ensureDailyBase();render();save();
      },{step,aff,m});
    }
    async function speak(expected){
      await page.locator('#dlg').click();
      assert.equal(await page.locator('#say').innerText(),expected);
    }

    for(const [step,lines] of nt.entries()){
      if(!lines.length)continue;
      await fixture(step);
      assert.deepEqual(await page.evaluate(step=>[0,1,2,3].map(()=>rotateLivingRoomLine(step,NT[step])),step),[...lines,lines[0]]);
    }
    await fixture(8);
    for(const [aff,tier] of [[0,0],[19,0],[20,1],[39,1],[40,2],[59,2],[60,3],[79,3],[80,4],[99,4],[100,5]]){
      await page.evaluate(aff=>{S.aff=aff;S.pendingChat='舊插話';},aff);
      await speak(talk[tier][aff%20===0?0:1]);
    }

    for(const [tier,lines] of talk.entries()){
      await fixture(0,tier*20);
      assert.deepEqual(await page.evaluate(()=>Array.from({length:6},()=>nextTalkLine())),[...lines,lines[0]]);
    }
    await fixture(0,96);
    assert.deepEqual(await page.evaluate(()=>{
      S.storyEdition=1;S.seen=storyList().map(e=>e[0]).filter(id=>id!==100);S.finalMemoryConfirmed=false;
      S.memSeen=S.memSeen.filter(id=>id!==95);
      S.homeActCounts={video:1};S.homeQteCounts={video:1};
      homeActNow(4,true,false);
      return [S.aff,homeActCount(HOME_ACTS[5]),S.seen.includes(100),S.cohabOffer];
    }),[100,0,true,100]);
    assert.deepEqual(await page.evaluate(()=>Array.from({length:4},()=>nextTalkLine())),talk[5].slice(1));
    await page.reload();
    assert.equal(await page.evaluate(()=>S.cohabOffer),100);
    await page.evaluate(()=>{chooseCohabOffer(false);presentationPrefs.textSpeed=0;S.uncleStep=11;S.m=0});
    for(const face of ['bittersmile2','smile']){
      await speak(talk[5][0]);await speak(talk[5][1]);
      assert.equal(await page.evaluate(()=>ex),face);
      for(const line of talk[5].slice(2))await speak(line);
    }
    await fixture(4,60,29);
    const middleDeparture=await page.evaluate(()=>{
      Math.random=()=>.99;
      return ACTIVE_OUTING_PLACES.map(id=>outingDeparture({id,metUncle:true}));
    });
    assert.deepEqual(middleDeparture,await page.evaluate(()=>ACTIVE_OUTING_PLACES.map(id=>OUTING_LOCATION_TEXT[id].middle[1].departure)));

    await fixture(2,60,16);
    await page.evaluate(()=>{
      S.nstory.read[1]=S.nstory.read[20]=true;
      S.cards={version:2,flowers:0,black:6,bonus:0};
      S.outingTextCycles={'0:early':1};
      Math.random=()=>.1;
      setTab('go');
    });
    await page.getByRole('button',{name:/^超市/}).click();
    await page.locator('#outingCards [data-action="offer"]').click();
    await page.locator('#outingCards .stage').press('Enter');
    const departure=await page.evaluate(()=>OUTING_LOCATION_TEXT[0].early[0].departure);
    assert.equal(await page.locator('#say').innerText(),departure);
    assert(await page.evaluate(()=>S.roomTransit.trip.metUncle&&!S.roomTransit.trip.outingText&&livingRoomNTStep()===0));
    await page.reload();
    assert.equal(await page.locator('#say').innerText(),departure);
    await page.locator('#dlg').click();await page.clock.runFor(500);
    assert.equal(await page.evaluate(()=>S.trip.depart),departure);
    await page.locator('#roomNap').click();await page.locator('#outingNapSkip').click();await page.clock.runFor(1100);
    assert(await page.evaluate(()=>returnWindowOpen()&&S.uncleStep===3&&S.pendingObs.homeStep===3&&S.outingTextCycles['0:early']===1));
    assert.equal(await page.locator('#mp').innerText(),await page.evaluate(()=>OUTING_LOCATION_TEXT[3].early[1].home));
    assert(await page.evaluate(()=>nightFragment().uncleEvent&&nightFragment().lines.join('')===uncleArcByStep(3).th.join('')&&S.dEv[0].id===0));
    await page.locator('#obsBtn').click();
    assert.equal(await page.locator('#mp').innerText(),await page.evaluate(()=>OUTING_LOCATION_TEXT[3].early[1].trace));
    await page.locator('#mb').click();await page.clock.runFor(400);
    assert.equal(await page.evaluate(()=>livingRoomNTStep()),0);
    await page.evaluate(()=>{Math.random=()=>.99});
    await speak(talk[3][0]);
    await page.evaluate(()=>{S.livingRoomEvent={day:S.day,step:4};S.livingRoomCycle[4]=2;});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.evaluate(()=>{Math.random=()=>.99;presentationPrefs.textSpeed=1;});
    // Keep the second click inside the 1 ms typewriter run even on a slow renderer.
    await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+500)));
    await page.locator('#dlg').click();
    assert(await page.evaluate(()=>$('say')._typeRun&&S.livingRoomCycle['nt-2026-12-08-4']===1));
    await page.locator('#dlg').click();
    assert.equal(await page.locator('#say').innerText(),nt[4][0]);
    await page.clock.resume();
    assert.equal(await page.evaluate(()=>S.livingRoomCycle['nt-2026-12-08-4']),1);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{presentationPrefs.textSpeed=0;storeManualSave(1)});
    assert.equal(await page.evaluate(()=>readSaveSlot(1).record?.state.livingRoomCycle['nt-2026-12-08-4']),1,await page.evaluate(()=>$('saveFeedback').textContent));
    await speak(nt[4][1]);
    await page.reload();
    await page.evaluate(()=>{Math.random=()=>.99;presentationPrefs.textSpeed=0});
    await speak(nt[4][2]);
    await Promise.all([page.waitForNavigation(),page.evaluate(()=>loadSaveSlot(1))]);
    await page.evaluate(()=>{Math.random=()=>.99;presentationPrefs.textSpeed=0});
    for(const index of [1,2,0])await speak(nt[4][index]);

    await page.evaluate(()=>{Math.random=()=>.99;sleepDay()});
    await page.locator('#daySummaryContinue').click();
    await page.locator('#nightEnter').click();
    await page.locator('#nightContinue').click();
    await page.clock.runFor(1800);
    assert(await page.evaluate(()=>S.day===25&&livingRoomNTStep()===0));
    await page.evaluate(()=>replayN(0));
    await page.locator('#mb').click();await page.clock.runFor(400);
    await speak(talk[3][1]);

    await fixture(6,60,49);
    await page.evaluate(()=>{S.livingRoomEvent={day:S.day,step:6};Math.random=()=>.2});
    await speak(flat[0]);await speak(flat[1]);
    await page.reload();
    await page.evaluate(()=>{presentationPrefs.textSpeed=0;Math.random=()=>.99});
    await speak(nt[6][0]);
    await page.evaluate(()=>{Math.random=()=>.2});
    for(const index of [2,3,0])await speak(flat[index]);
    await page.evaluate(()=>{Math.random=()=>.99});
    await speak(nt[6][1]);

    await page.evaluate(()=>{const end=livingRoomDialogueDue;tickLivingRoomDialogue(end-1,false)});
    assert.equal(await page.locator('#say').innerText(),nt[6][1]);
    await page.clock.runFor(5500);
    assert.equal(await page.locator('#say').innerText(),nt[6][2]);
    await page.evaluate(()=>setTab('go'));
    await page.clock.runFor(6000);
    assert.equal(await page.locator('#say').innerText(),nt[6][2]);
    await page.locator('#outingCards [data-action="close"]').click();
    await page.clock.runFor(5500);
    assert.equal(await page.locator('#say').innerText(),nt[6][0]);
    await fixture(0,20);
    await speak(talk[1][0]);
    await page.clock.runFor(5500);
    assert.equal(await page.locator('#say').innerText(),talk[1][1]);

    await speak(talk[1][2]);await speak(talk[1][3]);
    await page.evaluate(()=>save());await page.reload();
    await page.evaluate(()=>{presentationPrefs.textSpeed=0});
    await speak(talk[1][4]);await speak(talk[1][0]);
    assert.deepEqual(errors,[]);
    console.log('PASS 30 exact NT lines and unchanged FLAT, ordered TALK and six bands, special departure and reload, independent rotation, typewriter, save-slot restore, rollover and historical replay');
  }finally{await browser.close();server.close()}
})().catch(error=>{console.error(error);process.exit(1)});

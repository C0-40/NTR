const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const {applyApprovedRainMessage}=require('./approved-rain-message.cjs');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'xiaoying-tongju-riji.html'), 'utf8');
const approved = fs.readFileSync(path.join(root, 'docs/nstory-approved-2026-11-21.md'), 'utf8');
const expected = [...approved.matchAll(/^### NSTORY \d+：([^\n]+)\n([\s\S]*?)(?=^### NSTORY |^## 五、)/gm)]
  .map(match => [match[1].trim(), match[2].trim()]);
const daisyApproved=fs.readFileSync(path.join(root,'docs/daisy-approved-2026-11-21.md'),'utf8');
function daisyBody(title){
  const heading='### '+title+'\n';
  const start=daisyApproved.indexOf(heading)+heading.length;
  assert(start>=heading.length,'Missing approved heading '+title);
  return daisyApproved.slice(start).split(/^### |^## /m)[0].trim();
}
const revisedStory={40:['窗邊的雛菊',daisyBody('窗邊的雛菊')],90:['停電',daisyBody('停電')],100:['替她整理頭髮',daisyBody('替她整理頭髮')]};
const routeApproved=fs.readFileSync(path.join(root,'docs/uncle-route-text-handoff-2026-12-08.md'),'utf8');
const florist=routeApproved.match(/^小紅：花店的老闆娘說.+$/m)[0];
const daisyAnchor='小紅：當然，既然帶來了，就要好好照顧啊。';
revisedStory[40][1]=revisedStory[40][1].replace(daisyAnchor,daisyAnchor+'\n\n'+florist);
const overnightHome=routeApproved.match(/^### 她回來了｜翌日\n\n([^\n]+)/m)[1];
const overnightTrace=routeApproved.match(/^### 起疑觀察｜翌日返家後\n\n([^\n]+)/m)[1];
expected[4]=['沒有回音的雨夜',applyApprovedRainMessage(daisyBody('NSTORY 5：沒有回音的雨夜'))];
function arrayData(text,name){
  text=text.replaceAll('龜頭孛力介','龜頭孛力丸');
  const match=new RegExp('\\b'+name+'\\s*=\\s*\\[').exec(text);
  assert(match,'Missing data '+name);
  const start=text.indexOf('[',match.index);
  let depth=0,quote=null,escaped=false;
  for(let index=start;index<text.length;index++){
    const character=text[index];
    if(quote){
      if(escaped)escaped=false;
      else if(character==='\\')escaped=true;
      else if(character===quote)quote=null;
      continue;
    }
    if(character==='"'||character==="'"){quote=character;continue;}
    if(character==='[')depth++;
    if(character===']'&&--depth===0)return JSON.parse(JSON.stringify(vm.runInNewContext(text.slice(start,index+1),{OUTING_SECONDS:Number(text.match(/\bOUTING_SECONDS\s*=\s*(\d+)/)[1])})));
  }
  throw new Error('Unclosed data '+name);
}
assert(!source.includes('龜頭孛力介'),'Old forum alias remains in the game');
const actual=arrayData(source,'NSTORY');
const script=fs.readFileSync(path.join(root,'docs/game-script.md'),'utf8');
const rainScript=script.split('## 日常 / NSTORY-4\n')[1].split(/^## /m)[0].split('標題：沒有回音的雨夜\n\n')[1].trim();
assert.equal(rainScript,expected[4][1]);

const previous=require('node:child_process').execFileSync('git',['show','5a06d6b:xiaoying-tongju-riji.html'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
for(const name of ['CHAT_THREADS','STORY','NEAR_SAY','SOFT','HOME','FLAT_NIGHT','NIGHT','SQ','PLACES','PLACE_TH']){
 if(name==='CHAT_THREADS')continue; // Full final-post/afterword and earlier-post preservation checks live in endings.cjs.
  const expectedData=arrayData(previous,name);
  if(name==='STORY'){
    assert.equal(expectedData.length,8);
    for(const event of expectedData)if(revisedStory[event[0]])event.splice(1,2,...revisedStory[event[0]]);
  }
  if(name==='PLACES'){
    for(const place of expectedData)place[2]=120;
    for(const id of [3,4])expectedData[id][3]=0;
  }
  assert.deepEqual(arrayData(source,name),expectedData,'Unrelated data changed: '+name);
}
const currentArc=arrayData(source,'UNCLE_ARC'),previousArc=arrayData(previous,'UNCLE_ARC');
const newHome="翌日，小紅終於回到家中，看起來有些疲倦。\n\n阿祿：回來了？昨晚在朋友家還好嗎？\n\n小紅：嗯……雨聲太大，沒怎麼睡。\n\n阿祿：那先休息一下吧。\n\n小紅：……嗯。讓你擔心了。";
assert.equal(currentArc.find(event=>event.step===10).home,newHome);
currentArc.find(event=>event.step===10).home=previousArc.find(event=>event.step===10).home;
assert.deepEqual(currentArc.find(event=>event.step===5).th,['……為甚麼突然這樣！','對方的體溫傳過來了，吐息好重……','一切也太突然了，一時候拒絕不了……']);
assert.equal(currentArc.find(event=>event.step===1).trace,'她一邊收拾買回來的東西，一邊小聲哼歌。提起街角的事時，她偷偷看了你一眼，像是在等你說些甚麼。');
assert.deepEqual(currentArc.find(event=>event.step===6).th,["……他已經為上次的事道歉了……可是，我明明答應過阿祿，不再跟他聯絡……", "他說病已經治不好了……如果連我也不理他，他就真的只剩下一個人了……", "……只是過來看一眼而已……確認他沒事，我就回家……"]);
currentArc.find(event=>event.step===5).th=previousArc.find(event=>event.step===5).th;
currentArc.find(event=>event.step===6).th=previousArc.find(event=>event.step===6).th;
currentArc.find(event=>event.step===1).trace=previousArc.find(event=>event.step===1).trace;
require('./approved-uncle-gates.cjs')(previousArc);
assert.deepEqual(currentArc,previousArc,'Other main-story data changed');
assert.deepEqual(JSON.parse(JSON.stringify(actual.map(event => event.slice(1)))), expected);
assert(fs.readFileSync(path.join(root, '小櫻的同居日記.html')).equals(Buffer.from(source)));
const server = http.createServer((request, response) => {
  try {
    const name = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).slice(1) || 'xiaoying-tongju-riji.html';
    response.setHeader('Content-Type', name.endsWith('.png') ? 'image/png' : 'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root, name)));
  } catch { response.writeHead(404); response.end(); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install();
    await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:' + server.address().port + '/');
    async function fixture(step) {
      await page.evaluate(step => {
        cancelScenePresentation(); resetMomReading(); hideSqOpts(); closePane(); hideAutomaticReview(); hideDaySummary();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(element => element.classList.remove('on'));
        $('gameUI').inert = false;
        S = def();
        Object.assign(S, { day: step===10?36:24, aff: 100, m: 90, uncleStep: step - 1, uncleStarted: true, momIntroSeen: true, cohabToday: true });
        S.seen = STORY.map(event => event[0]); S.memSeen = MEMORIES.map(event => event[0]);
        for (const event of NSTORY) if (NSTORY_STEPS[event[0]] < step) S.nstory.read[event[0]] = true;
        mq = []; tab = ''; busy = backLock = mbLock = dayLock = 0;
        Object.assign(presentationPrefs, { textSpeed: 0, letterSound: false, music: 0, ambient: 0, sfx: 0 });
        Math.random = () => .9;
        ensureDailyBase(); render();
      }, step);
    }
    async function settle(latestCopy=false) {
      await page.evaluate(latestCopy => {
        S.trip = { id: 0, uid: 'test-outing', place: '超市', end: Date.now() - 1, acts: [], metUncle: true };
        if(latestCopy)S.trip.routeTextVersion=UNCLE_ROUTE_TEXT_VERSION;
        S.outToday = true; back(); render();
      },latestCopy);
      await page.clock.runFor(1000);
    }
    async function dismiss() {
      await page.locator('#mb').click();
      await page.clock.runFor(300);
    }
    async function expectChapter(event,index=0) {
      assert(await page.locator('#cohabDialogue').isVisible());
      assert.equal(await page.locator('#cohabTitle').innerText(),event[1]);
      assert.equal(await page.locator('#cohabText').innerText(),event[2].split('\n\n')[index].replace(/^(小紅|阿祿)：/,''));
    }
    async function readRemainder(event,index=0) {
      // Resume a full-text view already stored by an older release.
      await page.evaluate(()=>{const active=S.nstory.active;active.view='full';showNstoryText(active.id,active.kind)});
      assert.equal(await page.locator('#mp').innerText(),event[2].split('\n\n').slice(index).join('\n\n'));
    }
    const routeSections=routeApproved.split(/^## \d+\. /m);
    for(const step of [4,6,7,9,11]){
      const chapter=routeSections[step+3];
      const home=chapter.match(/^### 她回來了\n\n([^\n]+)/m)[1];
      const trace=chapter.match(/^### 起疑觀察\n\n([^\n]+)/m)[1];
      await fixture(step);
      if(step===11)await page.evaluate(()=>S.nstory.milestones['10-return']=true);
      await settle(true);
      assert.equal(await page.locator('#mp').innerText(),home);
      await page.locator('#obsBtn').click();
      assert.equal(await page.locator('#mp').innerText(),trace);
      await dismiss();
      assert(await page.evaluate(step=>!hasReturnObservation()&&livingRoomNTStep()===step,step));
    }
    console.log('PASS stages 4, 6, 7, 9 and 11 render exact return and one-time observation copy');
    await fixture(6);
    const sleepStart=await page.evaluate(()=>{Math.random=()=>.01;sleepDay();return [$("gameUI").className,scenePresentation.phase,S.uncleStep,!!S.sleepRun?.autoTrip]});
    assert(sleepStart[0].includes("b1-home")&&!sleepStart[0].includes("fx-return"),JSON.stringify(sleepStart));
    await page.clock.runFor(1100);
    assert(await page.evaluate(()=>S.uncleStep===6&&returnWindowOpen()&&!!S.sleepRun.autoTrip));
    await page.reload();
    assert(await page.locator('#obsBtn').isVisible());
    await page.locator('#obsBtn').click();
    assert.equal(await page.locator('#mp').innerText(),await page.evaluate(()=>uncleRouteReturn(6).trace));
    await page.reload();
    assert(await page.evaluate(()=>returnWindowOpen()&&$('obsBtn').hidden&&$('mp').innerText===uncleRouteReturn(6).trace&&S.trips===1));
    await dismiss();
    console.log('PASS sleep-settled stage 6 has one observation and restores its trace');

    await fixture(1);await settle(true);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.evaluate(()=>{finishNstoryScene();finishNstoryScene()});
    assert.equal(await page.locator('#cohabSceneCurtain svg').evaluate(el=>getComputedStyle(el).animationName),'memorySeal');
    assert.equal(await page.locator('#cohabSceneCurtain g:nth-child(7) ellipse').evaluate(el=>getComputedStyle(el).animationName),'chapterPetal');
    assert.equal(await page.locator("#cohabSceneCurtain").evaluate(el=>getComputedStyle(el).animationDuration),"1.8s");
    assert(await page.evaluate(()=>S.nstory.active&&uiTransit.name==='nstory-exit'));
    await page.clock.runFor(1850);
    assert(await page.evaluate(()=>!S.nstory.active&&S.nstory.read[1]&&!returnWindowOpen()&&!presentationHeld()));
    await page.emulateMedia({reducedMotion:'reduce'});
    const uncleDesire={value:0,awarded:[]};
    for(const [step,points] of [[3,5],[4,10],[7,15],[8,15],[9,0],[10,20],[11,25]]){
      await fixture(step);
      if(step===11)await page.evaluate(()=>S.nstory.milestones['10-return']=true);
      await page.evaluate(desire=>{S.desire=desire},uncleDesire);
      await settle();
      assert.equal(await page.evaluate(()=>S.uncleStep),step);
      uncleDesire.value+=points;
      if(points)uncleDesire.awarded.push('uncle-'+step);
      assert.deepEqual(await page.evaluate(()=>S.desire),uncleDesire);
      await page.reload();
      assert.deepEqual(await page.evaluate(()=>S.desire),uncleDesire);
    }
    assert.equal(uncleDesire.value,90);
    console.log('PASS all six awards, their 90-point total, the unscored stage 9, and reload after settlement');

    for (const [step, id] of [[1, 1], [2, 20], [5, 45], [8, 70]]) {
      const event=actual.find(event=>event[0]===id);
      await fixture(step);
      await page.evaluate(() => { if (S.uncleStep === 4) { S.nstory.read[45] = false; S.seen = S.seen.filter(id => id !== 80); } });
      await settle(true);
      assert.equal(await page.evaluate(() => S.uncleStep), step);
      const desire={value:step===8?15:0,awarded:step===8?['uncle-8']:[]};
      assert.deepEqual(await page.evaluate(()=>S.desire),desire);
      assert(await page.evaluate(step=>JSON.stringify(nightFragment().lines)===JSON.stringify(uncleArcByStep(step).th),step));
      await expectChapter(event);
      assert.equal(await page.evaluate(id => !!S.nstory.read[id], id), false);
      assert(!await page.locator('#obsBtn').isVisible());
      if (step === 5) assert(await page.evaluate(() => !canAdvanceUncle()&&livingRoomNTStep()===0));
      await page.locator('#cohabDialogue').press('Enter');
      await page.reload();
      await expectChapter(event,1);
      for(let index=1;index<event[2].split('\n\n').length;index++){
        await expectChapter(event,index);
        await page.evaluate(()=>continueCohabScene());
      }
      assert(await page.evaluate(id=>S.nstory.read[id]&&!S.nstory.active&&!S.pendingObs&&!returnWindowOpen(),id));
      assert(!await page.locator('#obsBtn').isVisible());
      await page.reload();
      assert(await page.evaluate(id=>S.nstory.read[id]&&!maskOpen()&&!presentationHeld(),id));
      if (step === 5) assert(await page.evaluate(() => noContact()&&!canAdvanceUncle()&&livingRoomNTStep()===5));
      const before = await page.evaluate(() => JSON.stringify([S.day, S.aff, S.m, S.uncleStep, S.trips, S.dEv, S.livingRoomEvent]));
      await page.evaluate(id => replayN(NSTORY.findIndex(event => event[0] === id)), id);
      await dismiss();
      assert.equal(await page.evaluate(() => JSON.stringify([S.day, S.aff, S.m, S.uncleStep, S.trips, S.dEv, S.livingRoomEvent])), before);
      assert.deepEqual(await page.evaluate(()=>S.desire),desire);
      if(step===5){
        assert.deepEqual(await page.evaluate(()=>nightFragment().beliefs),{});
        await page.evaluate(()=>{S.unease=50;sleepDay()});
        await page.clock.runFor(300);
        await page.locator('#daySummaryContinue').click();
        await page.locator('#nightEnter').click();
        const lines=await page.evaluate(()=>uncleArcByStep(5).th);
        const voice=page.locator('#nightVoice');
        const voiceWidth=(await voice.boundingBox()).width;
        const anchor=await page.locator('#nightPortrait').boundingBox();
        assert.equal(await page.locator('#nightLineCount').count(),0);
        await page.clock.runFor(5500);
        assert.equal(await page.locator('#nightLine').innerText(),lines[0]);
        await page.locator('#nightLine').click();
        await page.reload();
        assert.equal(await page.locator('#nightLine').innerText(),lines[1]);
        await page.locator('#nightLine').click();
        assert.equal(await page.locator('#nightLine').innerText(),lines[2]);
        assert(await page.locator('#nightNext').isHidden());
        assert.deepEqual(await page.locator('#nightPortrait').boundingBox(),anchor);
        assert((await voice.boundingBox()).width>voiceWidth);
        await page.locator('[data-thought-topic="uncle"]').click();
        assert.equal(await page.locator('#privateThoughtView').innerText(),await page.evaluate(()=>PRIVATE_THOUGHTS.find(topic=>topic.id==='uncle').entries[5]));
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.evaluate(()=>{presentationPrefs.textSpeed=30;S.sleepRun.nightLine=0;paintNightLine()});
        assert.equal(await page.locator('#nightLine .typeInk').count(),0);
        assert.equal(await page.locator('#nightLine').innerText(),lines[0]);
        assert.equal(await page.locator('#nightNext').innerText(),'▾');
        assert.equal(await voice.getAttribute('aria-label'),'小紅的心聲，下一句');
        await voice.click();
        assert.equal(await page.locator('#nightLine').innerText(),lines[1]);
        await voice.press('Enter');
        assert.equal(await page.locator('#nightLine').innerText(),lines[2]);
        assert(await page.locator('#nightNext').isHidden());
        await page.emulateMedia({reducedMotion:'reduce'});

        console.log('PASS stage 5 return completion is reflected in that night’s thoughts');
      }
      console.log('PASS stage ' + step + ' exact body, single return, explicit completion, reload and side-effect-free review');
    }
    await fixture(2);
    await page.evaluate(() => {outingDeck.deck().black=6;sleepDay()});
    for(let index=0;index<20 && !await page.locator('#cohabDialogue').isVisible();index++)await page.clock.runFor(100);
    const dayChapter=actual.find(event=>event[0]===20);
    await expectChapter(dayChapter);
    assert(await page.evaluate(()=>S.sleepRun.autoTrip&&S.trips===1&&S.sleepRun.autoTrip.acts.length===0));
    await page.reload();
    await expectChapter(dayChapter);
    assert.equal(await page.evaluate(()=>S.trips),1);
    await readRemainder(dayChapter);
    assert(!await page.locator('#obsBtn').isVisible());
    await dismiss();
    assert(await page.evaluate(()=>S.nstory.read[20]));
    console.log('PASS automatic outing delivers mandatory story without optional phone or observation');
    await fixture(10); await page.evaluate(()=>S.unease=50); await settle(true);
    assert(await page.evaluate(() => isStormNight() && S.pendingObs == null));
    assert.deepEqual(await page.evaluate(()=>S.desire),{value:20,awarded:['uncle-10']});
    assert(await page.evaluate(()=>JSON.stringify(nightFragment().lines)===JSON.stringify(uncleArcByStep(10).th)));
    const rainChapter=actual.find(event=>event[0]===100);
    await expectChapter(rainChapter);
    assert(!await page.locator('#silPair').isVisible());
    assert(await page.evaluate(() => isStormNight() && !S.trip && !S.pendingObs && !S.nstory.read[100]));
    let messageCount=0;
    for(const [index,line] of rainChapter[2].split('\n\n').entries()){
      await expectChapter(rainChapter,index);
      if(line.startsWith('『'))assert.equal(await page.locator('#cohabSpeaker').innerText(),messageCount++===0?'小紅的訊息':'阿祿的訊息');
      if(index===3){await page.reload();await expectChapter(rainChapter,index);}
      await page.evaluate(()=>continueCohabScene());
    }
    assert.equal(messageCount,4);
    assert(await page.evaluate(() => isStormNight() && S.nstory.read[100] && S.stormStay.nightShown && livingRoomNTStep()===0));
    assert.equal(await page.locator('#mask.on').count(),0);
    const beforeReview=await page.evaluate(()=>JSON.stringify([S.day,S.aff,S.m,S.trips,S.nstory]));
    await page.locator('#stormReviewBtn').click();
    assert.equal(await page.locator('#mp').innerText(),expected[4][1]);
    await dismiss();
    assert.equal(await page.evaluate(()=>JSON.stringify([S.day,S.aff,S.m,S.trips,S.nstory])),beforeReview);
    assert.equal(await page.locator('#mask.on').count(),0);
    await page.reload();
    assert.equal(await page.locator('#mask.on').count(),0);
    await page.evaluate(() => sleepDay());
    for (let i = 0; i < 80 && await page.evaluate(() => S.day===36&&!daySummaryOpen()); i++) {
      await page.clock.runFor(100);
      await page.evaluate(() => { busy = mbLock = 0; if ($("nightPeek").open) finishNightPeek(); else if (maskOpen() && !daySummaryOpen()) dismissMask(); });
    }
    if(await page.evaluate(() => daySummaryOpen())){
      await page.locator('#daySummaryContinue').click(); await page.clock.runFor(200);
      assert(await page.locator('#nightPeek').isVisible());
      await page.locator('#nightEnter').click();
      await page.locator('[data-thought-topic="intimacy"]').click();
      assert.equal(await page.locator('#privateThoughtView').innerText(),await page.evaluate(()=>PRIVATE_THOUGHTS.find(topic=>topic.id==='intimacy').entries[10]));
      await page.locator('#nightContinue').click();
      await page.clock.runFor(1800);
    }
    await page.clock.runFor(1800);
    assert.equal(await page.locator('#mt').innerText(), '她回來了');
    assert.equal(await page.locator('#mp').innerText(),overnightHome);
    assert.equal(await page.evaluate(()=>S.day),37);
    assert(await page.evaluate(()=>!S.trip&&S.nstory.returnPending));
    assert(await page.evaluate(()=>livingRoomNTStep()===0));
    await page.evaluate(() => observeTraces()); await page.clock.runFor(400);
    assert.equal(await page.locator('#mp').innerText(),overnightTrace);
    await page.reload();
    assert.equal(await page.locator('#mt').innerText(), '她回來了');
    assert.equal(await page.locator('#mp').innerText(),overnightHome);
    assert(await page.evaluate(()=>$('obsBtn').disabled&&S.uncleStep===10));
    await dismiss();
    assert(await page.evaluate(() => !isStormNight() && S.nstory.milestones['10-return'] && canAdvanceUncle() && livingRoomNTStep()===10));
    assert.deepEqual(await page.evaluate(()=>S.desire),{value:20,awarded:['uncle-10']});
    console.log('PASS single approved rain scene, side-effect-free review, sleep-only day advance, exact revised return and trace, and step11 gate');

    await fixture(6);
    await page.evaluate(() => {
      delete S.nstory; S.uncleStep = 5; S.seen.push('n1', 'n20', 'n45'); save();
    });
    await page.reload();
    assert(await page.evaluate(() => S.nstory.legacyBefore === 5 && Object.keys(S.nstory.read).length === 0 && canAdvanceUncle()));
    assert.equal(await page.locator('#mask.on').count(), 0);
    await page.evaluate(() => save()); await page.reload();
    assert(await page.evaluate(() => S.nstory.legacyBefore === 5 && Object.keys(S.nstory.read).length === 0));
    console.log('PASS legacy stage5 save avoids retroactive batches and preserves progress without marking new episodes read');
    await fixture(10); await settle();
    await page.evaluate(()=>{delete S.nstory;save()});
    await page.reload();
    assert(await page.evaluate(()=>S.nstory.legacyBefore===9&&S.nstory.milestones[10]&&isStormNight()));
    await expectChapter(rainChapter);await readRemainder(rainChapter);
    await dismiss();
    assert.equal(await page.locator('#mask.on').count(),0);
    console.log('PASS legacy overnight save retains one current-night required story');
    await page.evaluate(()=>{
      delete S.nstory;
      S.sleepRun={day:S.day,phase:'events',active:{sleepLine:true,title:'💔 街角的強叔',body:'舊稿'},queued:[['💔 空掉的房間','舊稿'],{endingPrep:1}]};
      migrateNstory();
    });
    assert(await page.evaluate(()=>S.sleepRun.active==null&&S.sleepRun.queued.length===1&&S.sleepRun.queued[0].endingPrep===1));
    console.log('PASS retired queue entries removed while ending entries survive');
    await fixture(11);
    await page.evaluate(()=>{
      delete S.nstory;S.uncleStep=10;S.pendingObs={homeStep:10,nightTxt:uncleArcByStep(10).home,trTxt:'既有觀察',met:true};save();
    });
    await page.reload();
    assert.equal(await page.locator('#mt').innerText(),'她回來了');
    assert(await page.evaluate(()=>S.nstory.legacyBefore===10&&Object.keys(S.nstory.read).length===0));
    await dismiss();
    assert(await page.evaluate(()=>canAdvanceUncle()));
    console.log('PASS old save during next-day return avoids replaying the past night and can continue');
    await fixture(3);
    await page.evaluate(()=>{
      delete S.nstory;S.uncleStep=2;S.pendingObs={homeStep:2,trTxt:'既有觀察',met:true};
      S.sleepRun={day:S.day,phase:'events',autoTrip:{id:0,acts:[]},active:null,queued:[]};save();
    });
    await page.reload();
    await expectChapter(dayChapter);await readRemainder(dayChapter);
    await dismiss();
    assert(await page.evaluate(()=>S.nstory.read[20]));
    console.log('PASS old automatic outing save delivers its current pending chapter');


    await fixture(10);await settle();
    await page.evaluate(()=>{
      S.nstory.active=null;S.stormStay.nightShown=false;
      S.sleepRun={day:S.day,phase:'events',active:{sleepLine:true,title:'暴風雨之夜',body:uncleArcByStep(10).stormText},queued:[]};
      save();
    });
    await page.reload();
    await expectChapter(rainChapter);
    assert(await page.evaluate(()=>S.sleepRun.active.nstory===100&&S.sleepRun.queued.length===0&&S.trips===1));
    await page.evaluate(()=>{S.sleepRun=null;save()});await readRemainder(rainChapter);await dismiss();
    assert.equal(await page.locator('#mask.on').count(),0);
    assert(await page.evaluate(()=>S.nstory.read[100]&&S.stormStay.nightShown));
    console.log('PASS saved legacy storm body redirects to one current NSTORY5 without duplicate settlement');

    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.setViewportSize({width:320,height:568});
    await fixture(1);await settle();
    assert(await page.evaluate(()=>{
      const title=$('cohabTitle').getBoundingClientRect(),button=$('nstorySkip').getBoundingClientRect();
      return $('cohabKicker').textContent==='主線篇章'&&getComputedStyle($('cohabPlay')).animationName==='nstoryRoomReveal'&&
        title.right<button.left&&button.right<=innerWidth&&button.height>=44;
    }));
    assert.deepEqual(await page.evaluate(()=>{
      presentationPrefs.textSpeed=25;
      showNstoryScene(nstoryById(1),S.nstory.active);
      const startedTyping=isTyping($('cohabText'));
      continueCohabScene();
      const firstTap=[S.nstory.active.index,isTyping($('cohabText'))];
      continueCohabScene();
      return [startedTyping,firstTap,S.nstory.active.index];
    }),[true,[0,false],1]);
    assert(await page.evaluate(()=>{
      const marker=$('cohabNextArrow');
      return !marker.hidden&&getComputedStyle(marker).animationName==='dialogueArrowFloat';
    }));
    await page.evaluate(()=>{
      const narration=nstoryTurns(nstoryById(100)).find(turn=>turn.speaker==='旁述');
      paintRoomSceneTurn(narration,'輕觸繼續 ▾');
    });
    assert(await page.evaluate(()=>{
      const panel=$('cohabDialogue');
      return panel.classList.contains('is-narration')&&!$('cohabSpeaker').textContent&&
        getComputedStyle($('cohabSpeaker')).display==='none'&&getComputedStyle(panel).borderInlineStartWidth==='3px';
    }));
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.locator('#cohabNextArrow').evaluate(el=>getComputedStyle(el).animationName),'none');
    console.log('PASS chapter-specific transition, narrow header and first-tap typewriter completion');

    await page.emulateMedia({reducedMotion:'reduce'});
    await fixture(1);await settle();
    const skip=page.locator('#nstorySkip');
    const firstChapter=actual[0];
    await expectChapter(firstChapter);
    await page.evaluate(()=>{S.nstory.active.autoPlay=true;save()});
    await page.reload();
    await page.clock.runFor(5500);
    await expectChapter(firstChapter);
    assert.equal(await skip.getAttribute('aria-label'),'跳過');
    await skip.click();
    assert(await page.evaluate(()=>S.nstory.read[1]&&!S.nstory.active&&!S.pendingObs&&!maskOpen()));
    await page.reload();
    assert(await page.evaluate(()=>!maskOpen()&&!S.nstory.active));
    for(const view of ['tail','skip']){
      await fixture(1);await settle();
      await page.evaluate(view=>{S.nstory.active.view=view;save()},view);
      await page.reload();
      assert(await page.evaluate(()=>S.nstory.read[1]&&!returnWindowOpen()&&!S.nstory.active&&!S.pendingObs));
    }

    await fixture(10);await settle();
    await expectChapter(rainChapter);
    await skip.click();
    assert(await page.evaluate(()=>isStormNight()&&S.nstory.read[100]&&S.stormStay.nightShown&&!S.nstory.active));
    await page.reload();
    assert(await page.evaluate(()=>isStormNight()&&!maskOpen()&&!S.nstory.active));
    console.log('PASS skipping a return chapter completes without a second modal, old autoplay does not resume, rain skip preserves the overnight stay');

    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

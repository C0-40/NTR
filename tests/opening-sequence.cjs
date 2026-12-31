const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),cp=require('node:child_process');
const {applyApprovedRainMessage}=require('./approved-rain-message.cjs');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'xiaoying-tongju-riji.html'),'utf8');
const previous=cp.execFileSync('git',['show','22c1d7c:xiaoying-tongju-riji.html'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
assert(fs.readFileSync(path.join(root,'小櫻的同居日記.html')).equals(Buffer.from(source)));
for(const name of ['STORY','NSTORY','UNCLE_ARC','CHAT_THREADS','PLACES']){
 const literal=text=>JSON.parse(JSON.stringify(vm.runInNewContext('('+text.match(new RegExp('var '+name+'=(\\[.*?\\]);','s'))[1]+')',{OUTING_SECONDS:120})));
 const previousData=literal(previous);
 if(name==='UNCLE_ARC')require('./approved-uncle-gates.cjs')(previousData);
 if(name==='NSTORY'){
  const rain=previousData.find(event=>event[0]===100);
  rain[2]=applyApprovedRainMessage(rain[2]);
 }
 if(name==='STORY'){
  const florist=fs.readFileSync(path.join(root,'docs/uncle-route-text-handoff-2026-12-08.md'),'utf8').match(/^小紅：花店的老闆娘說.+$/m)[0];
  const scene=previousData.find(event=>event[0]===40),anchor='小紅：當然，既然帶來了，就要好好照顧啊。';
  assert(scene[2].includes(anchor));
  scene[2]=scene[2].replace(anchor,anchor+'\n\n'+florist);
 }
 if(name==='PLACES')for(const id of [3,4])previousData[id][3]=0;
 if(name==='CHAT_THREADS'){
  previousData[0].publishDay=1;
  previousData[1].posts[3].who="Cyclebike2067";
  previousData[0].posts[0].meta='第1天・發佈';
 }
 assert.deepEqual(literal(source),previousData,name);
}
assert.equal(source.match(/var ENDING_SCRIPT=(\{[\s\S]*?\n\});/)[1],previous.match(/var ENDING_SCRIPT=(\{[\s\S]*?\n\});/)[1]);
const originalMessages=[...previous.matchAll(/class="momText">([^<]+)<\/span>/g)].map(m=>m[1]);
assert.equal(originalMessages.length,3);
const server=http.createServer((req,res)=>{try{const file=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';res.setHeader('Content-Type',file.endsWith('.woff2')?'font/woff2':'text/html; charset=utf-8');res.end(fs.readFileSync(path.join(root,file)));}catch{res.writeHead(404);res.end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{if(!localStorage.getItem('sakura_presentation_v1'))localStorage.setItem('sakura_presentation_v1',JSON.stringify({textSpeed:15,music:0,sfx:0,ambient:0}));});
 await page.clock.install();await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
 await require('./open-game.cjs')(page, 'http://127.0.0.1:'+server.address().port);await page.clock.runFor(700);
 const phase=()=>page.evaluate(()=>S.opening?S.opening.phase:null);
 async function fresh(){await page.evaluate(()=>{localStorage.removeItem('sakura_v1');localStorage.removeItem('ntr_opening_seen_v1')});await page.reload();await page.clock.runFor(700);}
 async function blocked(){const before=await page.evaluate(()=>[S.day,S.aff,S.m,S.trip,S.homeActToday,S.outToday]);await page.evaluate(()=>{homeAct(0);sleepDay();go(0)});assert.deepEqual(await page.evaluate(()=>[S.day,S.aff,S.m,S.trip,S.homeActToday,S.outToday]),before);}
 async function setPhase(phase,history=false){await page.evaluate(({phase,history})=>{
  cancelScenePresentation();hideSqOpts();$('mask').classList.remove('on');S=def();S.opening={version:1,phase,messageIndex:phase==='messages'?1:-1};S.momIntroSeen=!['notice','messages'].includes(phase);S.heroIntroPending=S.momIntroSeen;mq=[];tab='';busy=backLock=mbLock=dayLock=0;
  if(history)localStorage.setItem('ntr_opening_seen_v1','1');else localStorage.removeItem('ntr_opening_seen_v1');
  render(false);maybeMomIntro();save();
 },{phase,history});}
 assert.equal(await phase(),'notice');assert(await page.locator('#momOpen').isVisible());assert.equal(await page.locator('#openingSkip').isVisible(),false);
 assert.equal(await page.locator('#momPhone').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 0, 0)');
 assert(await page.locator('#momPhone .phone #momOpen').isVisible());
 assert.equal(await page.locator('#momOpen strong').textContent(),'你收到了未讀訊息');
 assert.equal(await page.locator('#momPhone .chromeTitle').isVisible(),false);
 assert.equal(await page.locator('#momBubbles').isVisible(),false);
 assert.equal(await page.locator('.topHud').isVisible(),false);assert.equal(await page.locator('#av').isVisible(),false);await blocked();
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'momOpen');
 await page.evaluate(()=>{window.__messageSounds=[];playMomMessageSound=()=>window.__messageSounds.push(momReading.index);presentationPrefs.music=.4;syncSceneAudio()});assert.equal(await page.evaluate(()=>soundRuntime.lastMusic),0);
 await page.locator('#momOpen').click();assert(await page.locator('#momPhone.opening-thread-in').isVisible());assert.equal(await phase(),'messages');assert.equal(await page.evaluate(()=>S.opening.messageIndex),0);assert.deepEqual(await page.evaluate(()=>__messageSounds),[0]);
 assert.equal(await page.locator('#momBubbles .msgBubble:not([hidden]) .momText').innerText(),originalMessages[0]);
 await page.evaluate(()=>{advanceMomReading();advanceMomReading();advanceMomReading()});assert.equal(await phase(),'messages');assert.equal(await page.evaluate(()=>S.opening.messageIndex),2);assert.deepEqual(await page.evaluate(()=>__messageSounds),[0,1,2]);
 const bubbles=()=>page.locator('#momBubbles .msgBubble:not([hidden]) .momText').allTextContents();
 const sender=()=>page.locator('#openingSender').textContent();
 const avatarColor=()=>page.locator('#openingSenderAvatar').evaluate(e=>getComputedStyle(e).backgroundColor);
 const motherColor=await avatarColor();
 const tapPhone=()=>page.clock.runFor(350).then(()=>page.locator('#openingSender').click());
 await page.reload();assert.equal(await phase(),'messages');assert.equal(await page.evaluate(()=>S.opening.messageIndex),2);assert.deepEqual(await bubbles(),originalMessages);
 await page.clock.runFor(350);
 assert.deepEqual(await page.evaluate(()=>{
  $('openingSender').click();$('openingSender').click();
  return [$('momPhone').classList.contains('opening-thread-out'),$('openingSender').textContent,S.opening.messageIndex];
 }),[true,'媽媽',3]);
 await page.reload();assert.equal(await sender(),'實習通知');
 assert.deepEqual(await bubbles(),['你好。考慮到你的腿傷和休養情況，我們將取消先前確認的實習安排，並把名額轉予另一位候選人。祝你早日康復。']);
 const internshipColor=await avatarColor();
 await page.clock.runFor(6000);assert.equal(await sender(),'實習通知');
 const threadTint=()=>page.locator('#momPhone .chromeTitle').evaluate(e=>getComputedStyle(e).backgroundColor);
 const internshipTint=await threadTint();
 await tapPhone();await page.clock.runFor(150);assert(await page.locator('#momPhone.opening-thread-in').isVisible());
 assert.equal(await sender(),'未知號碼');assert.notEqual(await threadTint(),internshipTint);
 assert.deepEqual(await bubbles(),['嗨，我是小紅']);
 const colors=[motherColor,internshipColor,await avatarColor()];
 assert.equal(new Set(colors).size,3);assert(colors.every(color=>color.startsWith('rgb(')));
 await page.clock.runFor(1850);assert.deepEqual(await bubbles(),['嗨，我是小紅','借住的事相信你已經聽姨姨說了']);
 await page.reload();assert.equal(await sender(),'未知號碼');assert.deepEqual(await bubbles(),['嗨，我是小紅','借住的事相信你已經聽姨姨說了']);
 await tapPhone();assert.deepEqual(await bubbles(),['嗨，我是小紅','借住的事相信你已經聽姨姨說了','我就快到你家，稍後上來']);
 await page.clock.runFor(5000);assert.equal(await phase(),'messages');assert.equal(await sender(),'未知號碼');
 await page.evaluate(()=>{window.__doorbells=0;const play=playUiSound;playUiSound=kind=>{if(kind==='doorbell')window.__doorbells++;return play(kind)}});
 await tapPhone();assert.equal(await phase(),'doorbell');assert.equal(await page.locator('#av').isVisible(),false);await blocked();
 await page.clock.runFor(340);assert(!await page.locator('#momPhone').isVisible());assert.equal(await page.evaluate(()=>__doorbells),1);
 await page.reload();await page.evaluate(()=>{window.__doorbells=0;playUiSound=kind=>{if(kind==='doorbell')window.__doorbells++}});
 await page.clock.runFor(425);assert.equal(await phase(),'chapter');assert.equal(await page.evaluate(()=>__doorbells),0);
 assert.equal(await page.locator('#mask.on').count(),0);assert(await page.locator('#openingChapter').isVisible());await blocked();
 await page.reload();assert.equal(await phase(),'chapter');assert.equal(await page.locator('#momOpen').isVisible(),false);await page.clock.runFor(550);await page.locator('#openingChapter').focus();await page.keyboard.press('Enter');assert.equal(await phase(),'narration');
 assert(!await page.locator('#nm').isVisible());assert.equal(await page.locator('#dlg').evaluate(el=>getComputedStyle(el).borderInlineStartWidth),'3px');assert.equal(await page.evaluate(()=>$('say')._typeRun.text),await page.evaluate(()=>HERO_ARRIVAL_TEXT));assert.equal(await page.locator('#av').isVisible(),false);await blocked();await page.reload();assert.equal(await phase(),'narration');
 await page.locator('#dlg').click();assert.equal(await phase(),'narration');assert.equal(await page.locator('#say').textContent(),await page.evaluate(()=>HERO_ARRIVAL_TEXT));await page.locator('#dlg').click();assert.equal(await phase(),'entrance');
 await page.clock.runFor(350);assert.equal(await phase(),'entrance');await page.reload();assert.equal(await phase(),'entrance');await page.clock.runFor(850);assert.equal(await phase(),'first-line');await blocked();
 const openingLines=[
  '很久不見了，阿祿，最近過得怎麼樣？',
  '啊……腿傷一定很辛苦吧。',
  '還有，才不要誤會！我剛好在找地方住，照顧你只是順便而已。'
 ];
 for(let i=0;i<openingLines.length;i++){
  await page.reload();assert.equal(await phase(),'first-line');
  assert(await page.locator('#dlg').evaluate(el=>getComputedStyle(el).backgroundImage.includes('rgb(226, 214, 204)')));
  assert.equal(await page.locator('#nm').innerText(),'小紅');
  assert.equal(await page.evaluate(()=>openingLineIndex()),i);
  assert.equal(await page.evaluate(()=>ex),['smile2','down','hmph2'][i]);
  await page.evaluate(()=>{if($('say')._typeRun)$('dlg').click()});
  assert.equal(await page.evaluate(()=>openingLineIndex()),i);
  assert.equal(await page.locator('#say').textContent(),openingLines[i]);
  await blocked();await page.locator('#dlg').click();
 }
 assert.equal(await phase(),'handoff');

 assert(await page.locator('.dock').evaluate(e=>e.inert));await page.reload();assert.equal(await phase(),'handoff');await page.clock.runFor(800);
 assert.equal(await phase(),'done');
 assert.deepEqual(await page.evaluate(()=>[S.momIntroSeen,S.heroIntroPending,S.day,S.aff,S.m,S.trip]),[true,false,1,0,0,null]);
 assert(await page.locator('#openingGuide').isVisible());
 await page.reload();
 assert.equal(await phase(),'done');assert.equal(await page.locator('#openingChrome').isVisible(),false);
 assert.equal(await page.evaluate(()=>presentationHeld()),false);assert(await page.locator('.dock').isVisible());
 assert(await page.evaluate(()=>!S.seen.includes(30)&&!S.cohabToday&&!S.cohabScene&&!S.cohabOffer));
 assert(await page.evaluate(()=>{
  const bar=document.querySelector('.affBar').getBoundingClientRect(),date=$('dayClock').getBoundingClientRect();
  return $('mbox').classList.contains('off')&&Math.abs(bar.top+bar.height/2-date.top-date.height/2)<2;
 }));
 console.log('PASS exact opening prose, unread notification inside the phone, sender colors, transitions, rapid taps/sounds/order, one doorbell after phone closes, chapter/room/entrance/three separate lines, input lock and reload at every scene phase');
 await page.evaluate(()=>{doReset();setOpeningPhase("notice")});assert.equal(await phase(),'notice');assert(await page.locator('#openingSkip').isVisible());await page.keyboard.press('Tab');assert(['openingSkip','momOpen'].includes(await page.evaluate(()=>document.activeElement.id)));await page.locator('#openingSkip').click();assert.equal(await phase(),'done');assert.deepEqual(await page.evaluate(()=>[S.day,S.aff,S.momIntroSeen,S.heroIntroPending]),[1,0,true,false]);
 await fresh();await page.locator('#momOpen').click();const delay=await page.evaluate(()=>messageReadDelay(OPENING_MESSAGES[0].text));await page.clock.runFor(1000);assert.equal(await page.evaluate(()=>S.opening.messageIndex),0);await page.reload();assert.equal(await page.evaluate(()=>S.opening.messageIndex),0);await page.clock.runFor(delay+150);assert.equal(await page.evaluate(()=>S.opening.messageIndex),1);await page.clock.runFor(15000);assert.equal(await phase(),'messages');assert.equal(await page.evaluate(()=>S.opening.messageIndex),2);
 console.log('PASS replay skip, optional acceleration, length-based automatic message timing, each conversation waits for reader and does not auto-dismiss');
 for(const legacy of [{momIntroSeen:false,heroIntroPending:false,expected:'notice'},{momIntroSeen:true,heroIntroPending:true,expected:'chapter'},{momIntroSeen:true,heroIntroPending:false,expected:null}]){
  await page.evaluate(legacy=>{cancelScenePresentation();S=def();delete S.opening;S.momIntroSeen=legacy.momIntroSeen;S.heroIntroPending=legacy.heroIntroPending;if(legacy.heroIntroPending)S.aff=40;save()},legacy);await page.reload();assert.equal(await phase(),legacy.expected);if(legacy.heroIntroPending){assert.equal(await page.evaluate(()=>S.aff),40);assert.equal(await page.locator('#cohabPlay').isVisible(),false);}
 }
 console.log('PASS old phone/unread-arrival/completed saves migrate without replaying completed opening');
 for(const [width,height] of [[320,568],[390,844],[844,390]]){
  await page.setViewportSize({width,height});
  for(const scene of ['notice','messages','chapter','narration','first-line']){
   await setPhase(scene);const selector=['notice','messages'].includes(scene)?'#momPhone .phone':scene==='chapter'?'#openingChapter':'#dlg';
   assert(await page.locator(selector).evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}),`${width}x${height} ${scene}`);
   assert.equal(await page.locator('.topHud').isVisible(),false);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  }
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 await fresh();await page.locator('#momOpen').click();
 await page.evaluate(()=>{advanceMomReading();advanceMomReading()});
 await tapPhone();assert.equal(await sender(),'實習通知');assert.equal(await page.locator('#momPhone.opening-thread-in,#momPhone.opening-thread-out').count(),0);
await setPhase('narration');assert.equal(await page.locator('#say').textContent(),await page.evaluate(()=>HERO_ARRIVAL_TEXT));await page.locator('#dlg').click();await page.clock.runFor(10);assert.equal(await phase(),'first-line');assert.equal(await page.locator('#av').evaluate(e=>getComputedStyle(e).animationName),'none');for(let i=0;i<3;i++)await page.locator('#dlg').click();await page.clock.runFor(10);assert.equal(await phase(),'done');
 console.log('PASS mobile portrait/landscape, keyboard focus, reduced motion, no horizontal scrolling and restored normal controls');
 assert.deepEqual(errors,[]);console.log('PASS unrelated mainline/ending data unchanged, matching HTML and no browser errors');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exit(1)});

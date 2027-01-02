const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'xiaoying-tongju-riji.html'),'utf8');
assert.equal(html,fs.readFileSync(path.join(root,'小櫻的同居日記.html'),'utf8'));
const handoff=fs.readFileSync(path.join(root,'docs/outing-text-handoff-2026-12-03.md'),'utf8');
const source=handoff.split('## 4. 超市')[1].split('## 8.')[0];
const sections=source.split(/^### [^\n]+定稿[^\n]*\n/m).slice(1);
const placeIds=[0,3,1,4],periods=['early','middle','late'],fields=['departure','thought','home','trace'];
assert.equal(sections.length,12);
const expected={};
for(const [sectionIndex,section] of sections.entries()){
  const columns=section.split(/^【[^】]+】\s*\n/m).slice(1)
    .map(group=>group.split(/^\s*---\s*$|^## /m)[0].trim().split(/\n\s*\n/));
  assert.equal(columns.length,4);
  assert(columns.every(text=>text.length===2));
  const id=placeIds[Math.floor(sectionIndex/3)],period=periods[sectionIndex%3];
  expected[id]??={};
  expected[id][period]=[0,1].map(index=>Object.fromEntries(fields.map((field,column)=>[field,columns[column][index]])));
}

for(const [id,period] of [[0,"early"],[3,"middle"],[4,"late"]]){
  const line=expected[id][period][1];
  assert(line.departure.includes("發訊息"));
  line.departure=line.departure.replace("發訊息","打電話");
}

const server=http.createServer((request,response)=>{
  try{
    const name=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
    response.setHeader('Content-Type',name.endsWith('.png')?'image/png':'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root,name)));
  }catch(e){response.writeHead(404);response.end()}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.clock.install();
    await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:'+server.address().port+'/?test=1');
    assert.deepEqual(await page.evaluate(()=>OUTING_LOCATION_TEXT),expected);
    assert.deepEqual(await page.evaluate(()=>ACTIVE_OUTING_PLACES),placeIds);
    assert.deepEqual(await page.evaluate(()=>ACTIVE_OUTING_PLACES.map(id=>PLACES[id][3])),[0,0,0,0]);

    async function fixture({day=8,aff=100,step=0,m=0,cycles=null,notes=null}={}){
      await page.evaluate(o=>{
        cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(el=>el.classList.remove('on'));
        $('gameUI').inert=false;S=def();
        Object.assign(S,{day:o.day,aff:o.aff,m:o.m,uncleStep:o.step,uncleStarted:o.step>0,momIntroSeen:true,cohabToday:true,
          outingTextCycles:o.cycles,outingNotes:o.notes});
        S.seen=STORY.map(e=>e[0]);S.memSeen=MEMORIES.map(e=>e[0]);S.nstory.read=Object.fromEntries(NSTORY.map(e=>[e[0],true]));
        S.nstory.milestones['10-return']=true;
        mq=[];tab='';busy=backLock=dayLock=mbLock=0;
        Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});
        Math.random=()=>.99;ensureDailyBase();render();
      },{day,aff,step,m,cycles,notes});
    }
    for(const [step,period] of [[0,'early'],[3,'early'],[4,'middle'],[10,'middle'],[11,'late']]){
      await fixture({step});
      assert.deepEqual(await page.evaluate(()=>{const trip={id:0};assignOutingText(trip);return trip.outingText}),{period,index:0});
    }
    await fixture({aff:0,notes:{day:8,slots:[0,2],chosen:null,lastChosenSlot:1}});
    assert.deepEqual(await page.evaluate(()=>todaysOutingNotes().slots),[0,4]);
    assert.equal(await page.evaluate(()=>S.outingNotes.lastChosenSlot),null);
    await fixture({aff:0,notes:{day:7,slots:[0,3],chosen:0,lastChosenSlot:null}});
    assert.deepEqual(await page.evaluate(()=>todaysOutingNotes().slots),[4,3]);

    async function safeRoll(place){
      await page.evaluate(()=>{Math.random=()=>0;setTab('go')});
      const cards=page.locator('#outingCards');
      await cards.locator('.card').filter({hasText:place}).click();
      await cards.locator('[data-action="offer"]').click();
      await cards.locator('.stage').press('Enter');
      await page.clock.runFor(850);
    }
    await fixture({day:2,aff:0});
    await safeRoll('海邊');
    await page.locator('#dlg').click();
    await page.clock.runFor(100);
    assert.equal(await page.evaluate(()=>S.trip.id),4);

    // Confirm matching passages through the visible departure, return, observation, and recap screens.
    let cycles=null;
    for(const index of [0,1,0]){
      const copy=expected[0].middle[index];
      await fixture({day:8,step:4,cycles,notes:{day:8,slots:[0,3],lastChosenSlot:null,chosen:null}});
      await safeRoll('超市');
      assert.equal(await page.locator('#say').innerText(),copy.departure);
      assert.deepEqual(await page.evaluate(()=>S.roomTransit.trip.outingText),{period:'middle',index});
      await page.reload();
      assert.equal(await page.locator('#say').innerText(),copy.departure);
      await page.locator('#dlg').click();await page.clock.runFor(500);
      await page.locator('#roomNap').click();await page.locator('#outingNapSkip').click();await page.clock.runFor(1100);
      assert.equal(await page.locator('#mp').innerText(),copy.home);
      const returnBox=page.locator('#mask .box');
      const returnColor=selector=>page.locator('#mask '+selector).evaluate(el=>getComputedStyle(el).color);
      assert.equal(await returnColor('#mt'),'rgb(80, 58, 53)');
      assert.equal(await returnColor('.returnNarrative'),'rgb(80, 58, 53)');
      assert.equal(await returnColor('#mb'),'rgb(80, 58, 53)');
      assert.equal(await returnBox.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(242, 234, 228)');
      assert.deepEqual(await page.evaluate(()=>S.dEv[0].outingText),{period:'middle',index});
      const heading=await page.locator('#mt').boundingBox();
      const observe=await page.locator('#obsBtn').boundingBox();
      assert(observe.x>heading.x&&observe.height>=44);
      assert(Math.abs(heading.y+heading.height/2-observe.y-observe.height/2)<2);
      assert((await returnBox.boundingBox()).height<340);
      await page.locator('#obsBtn').click();await page.clock.runFor(300);
      assert.equal(await page.locator('.returnObservationText').innerText(),copy.trace);
      assert.equal(await returnBox.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(55, 41, 41)');
      assert.equal(await returnColor('#mt'),'rgb(255, 246, 239)');
      assert.equal(await returnColor('.returnObservationText'),'rgb(255, 246, 239)');
      assert(await page.locator('#obsBtn').isHidden());
      assert.equal(await page.locator('#returnBack,#returnStatus').count(),0);
      await page.locator('#mb').click();await page.clock.runFor(450);
      await page.locator('#sleepBtn').click();
      await page.locator('#daySummaryContinue').click();await page.clock.runFor(200);
      await page.locator('#nightEnter').click();await page.clock.runFor(1800);
      assert.equal(await page.locator('#nightLine').innerText(),copy.thought);
      await page.reload();
      assert.equal(await page.locator('#nightLine').innerText(),copy.thought);
      cycles=await page.evaluate(()=>{ $('nightPeek').close(); return S.outingTextCycles });
      assert.equal(cycles['0:middle'],1-index);
    }

    // Advancing into the massage stage uses the revised special return and uses no general slot.
    await fixture({step:3,m:18,notes:{day:8,slots:[0,1],chosen:null,lastChosenSlot:null}});
    await page.evaluate(()=>{Math.random=()=>.1;goNow(0)});
    assert(await page.evaluate(()=>S.trip.metUncle&&!S.trip.outingText));
    await page.locator('#roomNap').click();await page.locator('#outingNapSkip').click();await page.clock.runFor(1100);
    assert(await page.evaluate(()=>S.uncleStep===4&&$('mp').innerText===UNCLE_ROUTE_RETURNS[4].home&&!S.outingTextCycles));

    // An encounter after the final step continues to use the ordinary outing copy.
    await fixture({day:21,step:11,m:90,notes:{day:21,slots:[1,4],chosen:null,lastChosenSlot:null}});
    await page.evaluate(()=>{Math.random=()=>.1;goNow(4)});
    assert(await page.evaluate(()=>S.trip.metUncle&&S.trip.outingText.period==='late'));
    await page.locator('#roomNap').click();await page.locator('#outingNapSkip').click();await page.clock.runFor(1100);
    assert.equal(await page.locator('#mp').innerText(),expected[4].late[0].home);
    assert.deepEqual(await page.evaluate(()=>S.dEv[0].night.lines),[expected[4].late[0].thought]);

    // A cafe outing already stored in an old save keeps its original place and settling logic.
    await fixture();
    await page.evaluate(()=>{
      S.trip={id:2,place:PLACES[2][1],end:Date.now()+2000,acts:[],metUncle:false,departureRead:true};
      S.outToday=true;render();save();
    });
    await page.reload();
    assert.equal(await page.evaluate(()=>S.trip.place),'咖啡店');
    assert.equal(await page.evaluate(()=>tripMinutesLeft()),15);
    await page.locator('#roomNap').click();await page.locator('#outingNapSkip').click();
    await page.clock.runFor(3100);
    assert(await page.evaluate(()=>returnWindowOpen()&&S.dEv[0].id===2&&!S.dEv[0].outingText));
    assert.deepEqual(errors,[]);
    console.log('PASS 96 expected passages, period boundaries, zero-affinity sea outing, 1→2→1 through UI, reload and legacy cafe');
  }finally{await browser.close();server.close()}
})().catch(error=>{console.error(error);process.exit(1)});

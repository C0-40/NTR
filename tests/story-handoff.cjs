const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const {events}=require('../docs/story-2027-01-02.json');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1))||'xiaoying-tongju-riji.html';
  if(name.includes('..')){res.writeHead(400);return res.end()}
  fs.readFile(path.join(root,name),(error,data)=>{if(error)res.writeHead(404);res.end(data)});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:360,height:740},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install();await p.clock.pauseAt(Date.now()+1000);
  await require('./open-with-greetings.cjs')(p,'http://127.0.0.1:'+server.address().port+'/');
  const rows=await p.evaluate(()=>[PROLOGUE_LINES,ARRIVAL_PARAGRAPHS,MEMORIES,STORY,NSTORY,uncleArcByStep(10).home,uncleRouteReturn(10).home]);
  const texts=events.map(e=>e.blocks.filter(t=>t.type==='text').flatMap(t=>t.paragraphs));
  const body=e=>texts[events.indexOf(e)].join('\n\n');
  assert.equal(texts.flat().length,1197);
  const script=fs.readFileSync(path.join(root,'docs/game-script.md'),'utf8');
  for(const event of events){
    assert(script.includes(event.title),event.key+' title');
    for(const block of event.blocks.filter(b=>b.type==='text')){
      assert.equal(script.split(block.paragraphs.join('\n\n')).length,2,event.key+' must appear exactly once in docs');
    }
  }
  assert.deepEqual(rows.slice(0,2),texts.slice(0,2));
  assert.deepEqual(rows[2],events.slice(2,8).map((e,i)=>[[20,35,50,65,80,95][i],e.title,...e.blocks.map(t=>t.paragraphs.join('\n\n'))]));
  for(const [n,prefix,ids] of [[3,'S',[30,40,70,50,60,85,100]],[4,'N',[1,20,45,70,100]]]){
    assert.deepEqual(rows[n],events.filter(e=>e.key.startsWith(prefix)).map((e,i)=>[ids[i],e.title,body(e)]));
  }
  assert.equal(rows[5],body(events.at(-1)));assert.equal(rows[6],rows[5]);
  console.log('PASS all 21 titles/keys and 1197 paragraphs, including original rain and memories');
  async function setup(day,aff,seen){
   await p.evaluate(({day,aff,seen})=>{
    cancelScenePresentation();resetMomReading();closePane();hideSqOpts();
    $('mask').classList.remove('on');$('gameUI').inert=false;
    S=def();Object.assign(S,{day,aff,momIntroSeen:true,heroIntroPending:false,seen,outToday:true});
    mq=[];tab='';busy=backLock=mbLock=dayLock=0;
    Object.assign(presentationPrefs,{textSpeed:0,music:0,sfx:0,ambient:0});
    ensureDailyBase();save();
   },{day,aff,seen});
  }
  await setup(10,0,[]);
  assert.deepEqual(await p.evaluate(()=>{
    const r=[];
    for(const limit of [1,30,40,50,60]){
      S.cohabToday=false;S.aff=limit-1;render();if(S.cohabOffer)throw Error('Early offer');
      S.aff++;render();r.push(S.cohabOffer);chooseCohabOffer(false);S.day++;
    }
    return r;
  }),[30,40,70,50,60]);
  const five=[30,40,70,50,60];
  await setup(15,100,five);
  assert.deepEqual(await p.evaluate(()=>{
    S.uncleStep=5;
    const before=chapterReady();
    S.nstory.read[45]=true;
    const ready=chapterReady();
    S.seen=S.seen.filter(id=>id!==60);
    return [before,ready,chapterReady()];
  }),[false,true,false]);
  await setup(34,79,five);
  assert(await p.evaluate(()=>{
    if(offerNightStory())return false;
    S.aff=100;S.cohabToday=true;render();
    return !S.cohabOffer&&!offerNightStory()&&!S.seen.includes(100);
  }));
  console.log('PASS early jump needs ID 60 and N3, card respects threshold and daily quota');
  await setup(34,80,five);
  await p.evaluate(()=>{render();sleepDay()});
  assert(await p.evaluate(()=>S.cohabOffer===85&&!S.nstory.read[45]&&S.cohabToday));
  await p.reload();assert(await p.evaluate(()=>S.cohabOffer===85&&S.sleepRun.phase==='events'));
  await p.evaluate(()=>{presentationPrefs.textSpeed=0;chooseCohabOffer(true)});
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.evaluate(()=>{
    for(let i=0;i<60&&$('cohabText').textContent!=='遵命。';i++)continueCohabScene();
    if($('cohabText').textContent!=='遵命。')throw Error('Missing last line before blackout');
    continueCohabScene();continueCohabScene();
  });
  await p.clock.runFor(720);
  assert(await p.evaluate(()=>uiTransit.name==='card-cut'&&!$('cohabText').textContent));
  await p.clock.runFor(720);
  assert.equal(await p.locator('#cohabText').textContent(),'最後一朵花也貼好了。終於完成了！');
  await p.emulateMedia({reducedMotion:'reduce'});await p.reload();
  assert(await p.evaluate(()=>cohabTurns(currentCohabEvent(85))[S.cohabScene.index].text==='最後一朵花也貼好了。終於完成了！'));
  await p.evaluate(()=>{S.aff=100;finishCohabScene(true)});
  assert(await p.evaluate(()=>!S.seen.includes(100)&&S.seen.filter(id=>id===85).length===1&&!S.cohabOffer));
  console.log('PASS daily thresholds, independent card, blackout, double tap, save and no same-night finale');
  await setup(35,100,[...five,85]);
  await p.evaluate(()=>{S.bookDays={s85:34};S.cohabToday=true;S.surpriseDays=[21,22,23,24,25];sleepDay()});
  assert(await p.evaluate(()=>S.cohabOffer===100&&middleGoalsComplete()&&S.desire.value===10));
  await p.reload();
  assert(await p.evaluate(()=>S.cohabOffer===100&&S.desire.value===10&&S.seen.length===7));
  assert(await p.evaluate(()=>{
    const record=JSON.parse(JSON.stringify(createSaveRecord(S,Date.now())));
    if(!validSaveRecord(record)||record.state.storyEdition!==2)return false;
    S.surpriseDays.pop();
    return !middleGoalsComplete();
  }));
  console.log('PASS June 23 before check, five surprises, same-day exception and single +10');
  for(const [id,title,idx] of [[80,'不想提起的事',1],[90,'停電',2],[30,'倒水',3]]){
    await setup(30,100,[30,40,50,60,70,80,90,100]);
    await p.evaluate(({id,idx})=>{delete S.storyEdition;S.cohabScene={id,index:idx};save()},{id,idx});
    await p.reload();
    assert.equal(await p.locator('#cohabTitle').innerText(),title);
    assert(await p.evaluate(idx=>S.cohabScene.index===idx&&storyList().length===8&&storyComplete()&&!S.seen.includes(85),idx));
  }
  console.log('PASS old 8-story progress, retired scenes and in-flight legacy text');
  assert.deepEqual(errors,[]);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});

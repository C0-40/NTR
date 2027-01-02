const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,"..");
const server=http.createServer((request,response)=>{
  try{
    const filename=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
    response.setHeader('Content-Type',filename.endsWith('.png')?'image/png':'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root,filename)));
  }catch{response.writeHead(404);response.end()}
});
(async()=>{
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try {
const p=await b.newPage({viewport:{width:390,height:776},reducedMotion:'reduce'});p.setDefaultTimeout(3000);p.setDefaultNavigationTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.clock.install();await p.clock.pauseAt(new Date(Date.now()+1000));await require(root+'/tests/open-game.cjs')(p, 'http://127.0.0.1:'+server.address().port+'/xiaoying-tongju-riji.html');
async function fixture(aff=60){await p.evaluate(aff=>{
cancelScenePresentation();resetMomReading();closePane();hideSqOpts();clearMoodPeek();
document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(e=>e.classList.remove('on'));
$('gameUI').inert=false;S=def();Object.assign(S,{day:12,aff,uncleStarted:true,pendingSq:0,momIntroSeen:true,cohabToday:true,heroIntroPending:false});
S.seen=STORY.map(x=>x[0]).concat(NSTORY.map(x=>'n'+x[0]));S.memSeen=MEMORIES.map(x=>x[0]);S.memPending=[];tab='';mq=[];busy=backLock=mbLock=dayLock=0;
  S.nstory.read=Object.fromEntries(NSTORY.map(event=>[event[0],true]));
Object.assign(presentationPrefs,{textSpeed:0,music:0,ambient:0,sfx:0});ensureDailyBase();render();
},aff)}
await fixture(68);
const book=p.locator('#notebook'),view=i=>book.locator('nav button').nth(i).click(),close=()=>book.locator('[data-close]').click();
await p.evaluate(()=>{Object.assign(S,{day:1,aff:0,seen:[],memSeen:[],cleaningFound:[]});render()});
await p.locator('#navStory').click();
assert.match(await book.innerText(),/首次增加親密度/);
assert.equal(await book.locator('.card').count(),3);
await view(1);assert.equal(await book.locator('.tile').count(),7);
assert.doesNotMatch(await book.innerText(),/一杯花茶/);
await view(3);assert.equal(await book.locator('.locked').count(),9);
await close();
await p.evaluate(()=>{Object.assign(S,{day:10,aff:48,seen:[30,40],memSeen:[20,35],cleaningFound:['hair-tie','lip-balm']});render()});
for(const width of [320,390]){
 await p.setViewportSize({width,height:width===320?640:844});
 await p.locator('#navStory').click();
 for(let i=0;i<4;i++){
  await view(i);
  if(width===390&&process.env.BOOK_CHECK)await p.screenshot({path:'/tmp/book'+i+'.png'});
  assert(await book.locator('article').evaluate(el=>el.scrollWidth===el.clientWidth));
  assert.doesNotMatch(await book.innerText(),/明天吃甚麼|不經意的發現|心願|胸罩|藥油|塗藥/);
  if(!i)assert.match(await book.innerText(),/還有 11 天/);
 }
 await close();
}
await p.locator('#navMem').click();
assert.equal(await book.locator('button.memento').count(),2);
assert.equal(await book.locator('.memento.closed').count(),4);
await view(3);
assert.equal(await book.locator('.locked').evaluateAll(els=>new Set(els.map(e=>e.outerHTML)).size),1);
await book.locator('[data-object="hair-tie"]').click();
assert.match(await book.innerText(),/沙發旁/);
assert.doesNotMatch(await book.locator('article').innerText(),/第.*天/);
await p.keyboard.press('Escape');assert.equal(await book.locator('.seal').count(),7);
await close();
await p.evaluate(()=>{S.day=20;S.aff=59;S.memSeen=[95,35];render()});
await p.locator('#navStory').click();assert.match(await book.innerText(),/今天是最後一天/);
await view(2);assert.equal(await book.locator('button.memento').first().getAttribute('data-memory'),'1');
await view(1);await book.locator('[data-story="0"]').click();assert(await p.locator('#mask.on').isVisible());
await fixture(100);await p.locator('#navStory').click();
assert.match(await book.innerText(),/全部同居事件及童年回憶已收集/);
await view(2);assert.equal(await book.locator('button.memento').count(),6);
await view(1);assert.equal(await book.locator('[data-story]').count(),7);
assert(await book.locator('[data-chapter]').count()>0);
await close();
await p.evaluate(()=>{
  S.trip=makeOutingTrip(0,false);S.trip.leftEarly=true;S.outToday=true;
  render();
});
await p.locator('#navStory').click();
await view(1);await book.locator('[data-story="0"]').click();
assert(await p.locator('#mask.on').isVisible());
assert.equal(await p.evaluate(()=>mq.length),0);
assert.deepEqual(errors,[]);
console.log('PASS goals, privacy, legacy saves, cards, shortcuts and replay');
}finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

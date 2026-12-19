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
assert.deepEqual(await p.evaluate(()=>{
  const css=getComputedStyle($('gameUI'));
  return ['--paper','--edge','--ink','--berry','--night','--gold'].map(k=>css.getPropertyValue(k).trim());
}),['#e2d6cc','#79564c','#503a35','#975854','#6d6067','#b39584']);
assert(!await p.locator('.b1-home .scene').evaluate(el=>getComputedStyle(el,'::before').filter.includes('sepia')));
for(const [width,height] of [[320,568],[360,740],[390,776],[430,932],[1024,900]]){
  await p.setViewportSize({width,height});
  await p.evaluate(()=>document.fonts.ready);
  for(const [day,expected] of [[1,"20/5"],[12,"31/5"],[21,"9/6"],[35,"23/6"]]){
    assert(await p.evaluate(({day,expected})=>{
      S.day=day;paintCalendar();
      const el=$('dayl'),r=el.getBoundingClientRect(),t=el.firstElementChild.getBoundingClientRect();
      return el.textContent===expected&&el.getAttribute('aria-label')===dateLabel(day)&&
        t.left>=r.left&&t.right<=r.right&&Math.abs(t.left+t.right-r.left-r.right)<2;
    },{day,expected}),width+' '+expected);
  }
  for(const both of [false,true]){
    const checks=await p.evaluate(both=>{
      S.uncleStarted=both;S.m=55;
      render();
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const mid=b=>(b.left+b.right)/2;
      const calendar=box('#dayl'),meters=box('.meterStack'),dlg=box('#dlg'),q=box('#qHomeBtn');
      return {
        theme:$('gameUI').classList.contains('b1-home'),
        day:Math.abs(mid(calendar)-mid(dlg))<1,
        dayCentre:[...document.querySelectorAll('#dayl span')].every(span=>{
          const rect=span.getBoundingClientRect(),paper=box('#dayl');
          return Math.abs(rect.top+rect.height/2-paper.top-paper.height*.61)<1;
        }),
        wrap:getComputedStyle($('say')).textWrap!=='balance',
        rows:Math.abs(meters.top+meters.height/2-calendar.top-calendar.height/2)<2,
        publicMeter:!!box('#mbox').height===both&&(!both||($('mnum').textContent==='55'&&
          $('mbarwrap').getAttribute('aria-valuenow')==='55'&&Math.abs(box('#mbar').width/box('#mbarwrap').width-.55)<.025)),
        question:q.width===0&&box('#navAsk').width===0,
        tools:meters.right<=calendar.left&&calendar.right<=box('#navStory').left,
        dialogue:dlg.bottom<box('.dock button').top&&dlg.top>calendar.bottom,
        name:box('#nm').width>0&&box('#nm').top>=calendar.bottom,
        actions:[...document.querySelectorAll('.dock button:not([data-t=herq])')].every(e=>e.clientHeight>=44&&e.scrollWidth<=e.clientWidth+1)
      };
    },both);
    for(const [key,value] of Object.entries(checks))assert.ok(value,width+' '+both+' '+key);
  }
}
// Check the active D1 surfaces at the narrowest phone width and a typical phone width.
for (const width of [320,390]) {
  await p.setViewportSize({width,height:width===320?568:776});
  for (const panel of ['home','go','qte']) {
    await fixture(68);
    const result=await p.evaluate(panel=>{
      say('字'.repeat(35));
      const sayBox=$('say');
      const fits=sayBox.scrollHeight<=sayBox.clientHeight+1;
      if(panel==='qte'){setTab('home');document.querySelector('button.homeActMain').click()}
      else setTab(panel);
      if(panel==='go'){const d=$('outingCards'),r=d.getBoundingClientRect(),b=d.firstChild.shadowRoot.querySelector('button');const ok=d.open&&r.left>=0&&r.right<=innerWidth&&b.offsetHeight>=44;d.close();return {fits,layout:ok}}
      const surface=document.querySelector(panel==='qte'?'#homeQte[open]':'#pane.is-open');
      const targets={home:'button.homeActMain',qte:'.qte-key'};
      const buttons=[...surface.querySelectorAll(targets[panel])];
      const rect=surface.getBoundingClientRect();
      return {fits, paper:getComputedStyle(surface).backgroundImage.includes('repeating-linear-gradient'),
        bounds:rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight+1,
        buttons:buttons.length>0&&buttons.every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth+1)};
    },panel);
    for(const [key,value] of Object.entries(result))assert.ok(value,width+' '+panel+' '+key);
  }
}
await fixture(68);
await p.emulateMedia({reducedMotion:'no-preference'});
assert.equal(await p.locator('#homeLight').evaluate(e=>getComputedStyle(e).display),'block');
await p.evaluate(()=>{S.aff=73;paintStats();homePageFlip();homeSpeechMotion('joy')});
await p.clock.runFor(700);
assert.equal(await p.locator('#affn').textContent(),'73');
assert.equal(await p.evaluate(()=>{S.homeActToday=true;S.outToday=true;render();return document.querySelectorAll('.dock .dock-used:disabled').length}),2);
await p.evaluate(()=>{scenePresentation.phase='cohab-entering';updatePresentationState()});
assert.equal(await p.locator('.b1-home').count(),0);
assert.deepEqual(errors,[]);
console.log('PASS D1 layout, single/dual meters, public score, prompts, actions, three panels, motion and scene isolation');
} finally {await b.close();server.close()}})()

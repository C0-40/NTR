const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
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
    const page=await browser.newPage({viewport:{width:320,height:640},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.clock.install();
    await require('./open-game.cjs')(page, 'http://127.0.0.1:'+server.address().port);
    await page.evaluate(()=>{
      cancelScenePresentation();resetMomReading();mq=[];dayLock=busy=0;
      S=def();Object.assign(S,{day:4,aff:48,m:0,momIntroSeen:true,cohabToday:true});
      S.seen=STORY.map(x=>x[0]);S.memSeen=MEMORIES.map(x=>x[0]);
      S.outingNotes={day:4,slots:[1,0],lastChosenSlot:1,chosen:null};
      ensureDailyBase();render();
      const old=JSON.parse(localStorage.getItem('sakura_v1'));
      delete old.playerName;delete old.surpriseDays;delete old.savedAt;delete old.desire;localStorage.setItem('sakura_v1',JSON.stringify(old));
    });
    const menu=page.locator('#saveMenu');
    const slot=index=>menu.locator('.saveSlot').nth(index);
    const button=(index,action)=>slot(index).locator('[data-save-action="'+action+'"]');
    const openMenu=async()=>{
      await page.locator('#settingsBtn').click();
      await page.locator('#saveMenuButton').click();
      assert(await menu.isVisible());
    };
    const closeMenu=async()=>{
      await menu.getByRole('button',{name:'返回設定'}).click();
      await page.getByRole('button',{name:'關閉設定'}).click();
    };
    await openMenu();
    assert.equal(await slot(0).locator('.saveSlotScene').innerText(),'5月23日・客廳');
    assert.equal(await slot(0).locator('time').innerText(),'時間未記錄');
    assert.equal(await menu.locator('.saveSlot').count(),7);
    assert.equal(await slot(6).locator('h3').innerText(),'手動存檔 6');
    assert(await button(6,'load').isDisabled());
    assert(await button(1,'load').isDisabled());
    assert(await button(0,'store').isHidden());
    assert(!await button(0,'load').isDisabled());
    const bouquet={version:2,black:4,flowers:3,bonus:2};
    await page.evaluate(cards=>{grantDesire('uncle-3');S.cards=cards;S.playerName='志明'},bouquet);
    await button(1,'store').click();
    assert.equal(await slot(1).locator('.saveSlotScene').innerText(),'5月23日・客廳・志明');
    assert(await slot(1).locator('time').getAttribute('datetime'));
    await closeMenu();
    await page.evaluate(()=>{S.playerName='阿祿';S.day=5;S.aff=50;S.cards.flowers=0;S.outingNotes={day:5,slots:[2,1],lastChosenSlot:1,chosen:null};render()});
    await openMenu();
    page.once('dialog',dialog=>dialog.dismiss());
    await button(1,'store').click();
    assert.equal(await slot(1).locator('.saveSlotScene').innerText(),'5月23日・客廳・志明');
    await button(2,'store').click();
    for(const index of [4,5,6]){
      await button(index,'store').click();
      assert.equal(await slot(index).locator('.saveSlotScene').innerText(),'5月24日・客廳');
    }
    const extraBackup=page.waitForEvent('download');
    await button(6,'export').click();
    const exportedSix=JSON.parse(fs.readFileSync(await (await extraBackup).path(),'utf8'));
    assert.equal(exportedSix.state.day,5);
    const downloading=page.waitForEvent('download');
    await button(1,'export').click();
    const download=await downloading;
    const backup=fs.readFileSync(await download.path());
    assert.equal(download.suggestedFilename(),'fading-daisy-day-4.json');
    assert.deepEqual(JSON.parse(backup).state.desire,{value:5,awarded:['uncle-3']});
    assert.deepEqual(JSON.parse(backup).state.cards,bouquet);
    assert.equal(JSON.parse(backup).state.playerName,'志明');
    const importFile=buffer=>page.locator('#saveFile').setInputFiles({name:'backup.json',mimeType:'application/json',buffer});
    await importFile(Buffer.from('{"format":false}'));
    await page.getByRole('status').filter({hasText:'無法讀取備份'}).waitFor();
    assert(await button(3,'load').isDisabled());
    const invalidDesire=JSON.parse(backup);
    invalidDesire.state.desire.awarded.push('uncle-3');
    await importFile(Buffer.from(JSON.stringify(invalidDesire)));
    await page.getByRole('status').filter({hasText:'無法讀取備份'}).waitFor();
    await importFile(backup);
    await page.locator('#saveImportForm').waitFor();
    assert.equal(await page.locator('#saveImportTarget').inputValue(),'3');
    assert.deepEqual(await page.locator('#saveImportTarget option').evaluateAll(options=>options.map(option=>option.value)),['1','2','3','4','5','6']);
    await page.getByRole('button',{name:'存入指定位置'}).click();
    assert.equal(await slot(3).locator('.saveSlotScene').innerText(),'5月23日・客廳・志明');
    assert.equal(await page.evaluate(()=>S.day),5);
    page.once('dialog',dialog=>dialog.dismiss());
    await button(3,'load').click();
    assert.equal(await page.evaluate(()=>S.day),5);
    page.once('dialog',dialog=>dialog.accept());
    await Promise.all([page.waitForNavigation(),button(3,'load').click()]);
    assert.deepEqual(await page.evaluate(()=>[S.day,S.aff,S.m,S.outingNotes.slots]),[4,48,0,[1,0]]);
    assert.deepEqual(await page.evaluate(()=>S.cards),bouquet);
    assert.deepEqual(await page.evaluate(()=>[S.playerName,document.querySelector('.meterAlu .meterName').textContent]),['志明','志明']);
    await page.evaluate(()=>grantDesire('uncle-3'));
    assert.deepEqual(await page.evaluate(()=>S.desire),{value:5,awarded:['uncle-3']});
    await openMenu();
    assert.equal(await slot(2).locator('.saveSlotScene').innerText(),'5月24日・客廳');
    await closeMenu();

    // Export an in-progress outing and import it into a manual slot.
    const remaining=await page.evaluate(()=>{
      S.day=23;S.surpriseDays=[21,23];
      S.trip={id:1,place:PLACES[1][1],end:Date.now()+78000,acts:[],metUncle:false};
      S.outToday=true;render();
      return tripMinutesLeft();
    });
    await openMenu();
    assert(await button(1,'store').isDisabled());
    assert.equal(await slot(0).locator('.saveSlotScene').innerText(),'6月11日・外出・志明');
    const exportingTrip=page.waitForEvent('download');
    await button(0,'export').click();
    const tripBackup=JSON.parse(fs.readFileSync(await (await exportingTrip).path(),'utf8'));
    assert.equal(tripBackup.state.trip.id,1);
    assert.deepEqual(tripBackup.state.surpriseDays,[21,23]);

    // A nested value with the wrong shape is rejected.
    const invalidTrip=structuredClone(tripBackup);
    invalidTrip.state.trip.id='不是地點';
    await importFile(Buffer.from(JSON.stringify(invalidTrip)));
    await page.getByRole('status').filter({hasText:'無法讀取備份'}).waitFor();
    await importFile(Buffer.from(JSON.stringify(tripBackup)));
    await page.locator('#saveImportForm').waitFor();
    await page.locator('#saveImportTarget').selectOption('3');
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'存入指定位置'}).click();
    await page.clock.runFor(10000);
    page.once('dialog',dialog=>dialog.accept());
    await Promise.all([page.waitForNavigation(),button(3,'load').click()]);
    assert.deepEqual(await page.evaluate(()=>[S.outToday,S.trip.id,S.trip.metUncle]),[true,1,false]);
    assert(await page.evaluate(()=>S.surpriseDays.join()==='21,23'&&$('roomSurprise').disabled));
    const timeLeft=await page.evaluate(()=>tripMinutesLeft());
    assert(timeLeft===remaining);
    await openMenu();
    assert(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth+1));

    // A backup taken during the nightly recap resumes after the day summary.
    await closeMenu();
    const recapBackup=await page.evaluate(()=>{
      const state=structuredClone(S);
      state.trip=null;state.surpriseDays=[];state.day=8;state.aff=60;state.outToday=true;
      state.unease=50;state.uncleStep=1;state.nstory.read[1]=true;
      state.dEv=[{id:1,night:{day:8,aff:60,approach:-1,lines:["阿祿，當天心聲"],beliefs:{}}}];
      state.sleepRun={day:8,phase:"ready",force:true,nightReading:true,queued:[]};
      state.pendingDayEnd={day:8,force:true,phase:"night-peek",aff:2,uncle:0,queued:[]};
      return JSON.stringify(createSaveRecord(state,Date.now()));
    });
    await openMenu();
    await importFile(Buffer.from(recapBackup));
    await page.locator('#saveImportForm').waitFor();
    await page.locator('#saveImportTarget').selectOption('6');
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'存入指定位置'}).click();
    assert.equal(await slot(1).locator('.saveSlotScene').innerText(),'5月23日・客廳・志明');
    assert.equal(await slot(6).locator('.saveSlotScene').innerText(),'5月27日・日結・志明');
    page.once('dialog',dialog=>dialog.accept());
    await Promise.all([page.waitForNavigation(),button(6,'load').click()]);
    assert(await page.locator('#nightPeek').isVisible());
    assert.equal(await page.locator('#nightLine').innerText(),'志明，當天心聲');
    await page.locator('[data-thought-topic="alu"]').click();
    assert.equal(await page.locator('#privateThoughtTitle').textContent(),'關於志明');
    assert.match(await page.locator('#privateThoughtView').textContent(),/^志明/);
    assert.equal(await page.evaluate(()=>nightFragment().lines[0]),'阿祿，當天心聲');
    assert(await page.evaluate(()=>S.day===8&&S.aff===60&&!daySummaryOpen()));
    await page.getByRole('button',{name:'進入下一天',exact:true}).click();
    await page.clock.runFor(350);
    assert(await page.evaluate(()=>S.day===9&&S.pendingDayEnd?.line?.kind==="morning"&&S.aff===60));
    await page.locator("#dlg").click();
    assert(await page.evaluate(()=>S.day===9&&S.aff===60&&!S.pendingDayEnd));
    await page.locator('#settingsBtn').click();
    await page.locator('#rs').click();
    await page.locator('#rs').click();
    assert(await page.evaluate(()=>S.day===1&&[1,2,3,4,5,6].every(index=>readSaveSlot(index).record)));
    assert.equal(await page.evaluate(()=>S.playerName),'志明');
    assert.deepEqual(errors,[]);
    console.log('PASS legacy autosave, six independent slots, confirmations, export and import, preserved trip clock and narrow viewport');
  }finally{await browser.close();server.close()}
})().catch(error=>{console.error(error);process.exit(1)});

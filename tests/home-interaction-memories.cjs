const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const acts=[
  ['care','關心對方',0,20,'我又沒事……你還是關心你自己吧！'],
  ['tv','看電視',35,35,'甚麼呀？我就不可以喜歡看特攝節目嗎？'],
  ['cook','幫忙煮飯',50,50,'哼，看你沒有勉強自己……下次也可以讓你幫忙。'],
  ['game','玩桌遊',65,65,'可惡！下次一定要贏你！'],
  ['video','玩電玩',80,80,'你說我跟這個角色很像？……我哪有她那麼嘴硬！'],
  ['hair','梳理頭髮',95,95,'這次又麻煩你了……']
];
const server=http.createServer((request,response)=>{
  try{
    const file=decodeURIComponent(new URL(request.url,'http://localhost').pathname).slice(1)||'xiaoying-tongju-riji.html';
    response.setHeader('Content-Type',file.endsWith('.woff2')?'font/woff2':file.endsWith('.webp')?'image/webp':'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root,file)));
  }catch{response.writeHead(404);response.end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({executablePath:process.env.NTR_CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true,acceptDownloads:true});
    page.on('dialog',dialog=>dialog.accept());
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>localStorage.setItem('sakura_presentation_v1',JSON.stringify({textSpeed:0,music:0,sfx:0})));
    await page.clock.install();await require('./open-game.cjs')(page, 'http://127.0.0.1:'+server.address().port);
    await page.clock.pauseAt(await page.evaluate(()=>Date.now()+500));
    async function fixture(extra={},hair=false){
      await page.evaluate(({extra,hair})=>{
        cancelScenePresentation();resetMomReading();hideSqOpts();closePane();
        document.querySelectorAll('#mask,#momPhone,#chatRoom').forEach(el=>el.classList.remove('on'));
        $('gameUI').inert=false;S=def();
        Object.assign(S,{day:1,momIntroSeen:true,heroIntroPending:false,cohabToday:true,...extra});
        S.seen=STORY.filter(event=>!hair||event[0]!==100).map(event=>event[0]);
        mq=[];tab='';busy=backLock=mbLock=dayLock=0;
        render();save();
      },{extra,hair});
    }
    async function menu(){await page.locator('.dock [data-t="home"]').click();}
    const arrows={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
    const wasd={up:'w',down:'s',left:'a',right:'d'};
    async function playQte(length, reload=false){
      const run=await page.evaluate(()=>S.homeQte);
      assert.equal(run.sequence.length,length);
      assert.equal(await page.locator('#homeQte .qte-step').count(),length);
      assert.equal(await page.locator('.qte-done').isVisible(),false);
      if(reload){
        const wrong=run.sequence[0]==='up'?'ArrowDown':'ArrowUp';
        await page.keyboard.press(wrong);
        await page.evaluate(key=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,repeat:true})),arrows[run.sequence[0]]);
        assert.equal(await page.locator('.qte-step.is-wrong[aria-current]').count(),1);
        assert.equal(await page.evaluate(()=>S.homeQte.index),0);
        await page.clock.runFor(2000);
        assert(await page.locator('#homeQte').isVisible());
      }
      for(const [index,dir] of run.sequence.entries()){
        if(index%3===0)await page.keyboard.press(arrows[dir]);
        else if(index%3===1)await page.keyboard.press(wasd[dir]);
        else await page.locator('#homeQte [data-dir="'+dir+'"]').tap();
        assert(await page.evaluate(index=>S.homeQte?.index===index+1&&!S.homeActToday,index));
        if(reload&&index===0){
          await page.keyboard.press(run.sequence[1]==='up'?'ArrowDown':'ArrowUp');
          assert.equal(await page.evaluate(()=>S.homeQte.index),1);
          await page.reload();
          assert.deepEqual(await page.evaluate(()=>S.homeQte.sequence),run.sequence);
          assert.equal(await page.locator('.qte-step.is-spent').count(),1);
          assert.equal(await page.evaluate(()=>S.homeQte.index),1);
        }
      }
      assert(await page.locator('.qte-done').isVisible());
      await page.keyboard.press('ArrowUp');
      if(reload)await page.reload();
      await page.clock.runFor(450);
      assert(await page.evaluate(()=>!S.homeQte&&!homeDirectionQte.run));
      assert(await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true,cancelable:true}))));
    }
    async function advanceMemory(){await require('./reach-memory-end.cjs')(page);await page.locator('#mb').click();await page.clock.runFor(350);}
    async function completeReaction(){await page.locator('#dlg').click();await page.clock.runFor(300);}
    async function snapshot(id){
      return page.evaluate(id=>[S.aff,S.dsec,S.homeActCounts[id]||0,S.homeActToday],id);
    }

    assert.deepEqual(await page.evaluate(()=>HOME_ACTS.map(([id,title,,need,,memory,reply])=>[id,title,need,memory,reply])),acts);
    assert.equal(await page.evaluate(()=>HOME_TIME),12);
    await fixture({aff:100});
    assert(await page.locator('#navMem').isDisabled());
    await page.evaluate(()=>{afterAffTier(0);replayMem(0)});
    assert(await page.evaluate(()=>!S.memoryReading&&S.memPending.length===0&&MEMORIES.every(m=>!memoryUnlocked(m))));
    await menu();
    assert.equal(await page.locator('#pane [aria-label^="直接完成"]').count(),0);
    assert.equal(await page.locator('.homeActCard').count(),6);
    assert.match(await page.locator('.homeActSummary').first().innerText(),/每日一次/);
    assert.equal(await page.locator('.paneHead .homeActMemoryHint').innerText(),'首次完成互動可解鎖對應回憶');
    assert.doesNotMatch(await page.locator('.homeActList').innerText(),/實玩 1 次後可直接完成|首次完成解鎖/);
    console.log('PASS maximum affinity alone awards no memory, and cannot skip a first interaction');

    for(const [index,[key,title,threshold,memory,text]] of acts.entries()){
      if(threshold){
        await fixture({aff:threshold-1});
        await menu();
        const row=page.locator('#pane .homeActCard[data-state="locked"]').filter({hasText:title});
        assert.equal(await row.locator('.homeActGate').innerText(),'親密度 '+threshold+' 開放');
        assert.equal(await row.locator('.homeActMemoryHint').count(),0);
        assert.equal(await row.getByRole('button').count(),0);
      }
      await fixture({aff:threshold});
      await menu();
      await page.getByRole('button',{name:'開始互動：'+title,exact:true}).click();
      assert(await page.evaluate(()=>!S.homeActToday&&!S.homeActReaction));
      await page.evaluate(index=>{homeActNow(index);checkMemories();sleepDay()},index);
      assert(await page.evaluate(()=>!S.homeActToday&&!S.sleepRun));
      await playQte(index+3,index===0);
      assert(await page.evaluate(key=>S.homeQteCounts[key]===1,key));
      assert.deepEqual(await snapshot(key),[Math.min(100,threshold+5),12,1,true]);
      assert.equal(await page.locator('#say').textContent(),text);
      assert(await page.evaluate(memory=>!memoryUnlocked(memByAff(memory))&&!maskOpen(),memory));
      if(index===0){
        await page.reload();
        assert.equal(await page.locator('#say').textContent(),text);
        assert.deepEqual(await snapshot(key),[5,12,1,true]);
      }
      await completeReaction();
      assert(await page.evaluate(memory=>S.memoryReading?.id===memory&&S.memoryReading.phase==='notice',memory));
      if(index===0)await page.reload();
      const stage = memory === 65;
      if(stage){
        await page.locator('#memoryPlay').click();
        await page.locator('#memoryStageNext').click();
        await page.reload();
        assert(await page.locator('#memoryStage').isVisible());
        assert(await page.evaluate(()=>S.memoryReading.phase==='play'&&S.memoryReading.index===1));
        await page.locator('#memoryStageSkip').click();
        await page.clock.runFor(60);
      }else{
        await advanceMemory();
        assert.equal(await page.locator('#mp').textContent(),await page.evaluate(memory=>memBody(memByAff(memory)),memory));
        if(index===0)await page.reload();
        await advanceMemory();
      }
      assert(await page.evaluate(memory=>S.memSeen.length===1&&S.memSeen[0]===memory&&!S.memoryReading,memory));
      await page.locator('#navMem').click();
      assert.equal(await page.locator('#pane .row').count(),1);
      await page.getByRole('button',{name:stage?'播放':'重看',exact:true}).click();
      if(stage){
        assert(await page.locator('#memoryStage').isVisible());
        await page.locator('#memoryStageSkip').click();
        await page.clock.runFor(60);
      }else{
        assert.equal(await page.locator('#mp').textContent(),await page.evaluate(memory=>memBody(memByAff(memory)),memory));
        await advanceMemory();
      }
      const [aff,time,count,today]=await snapshot(key);
      assert.deepEqual([aff,count,today],[Math.min(100,threshold+5),1,true]);
      assert(time>=12&&time<24,'Rereading does not charge another interaction');
    }
    console.log('PASS all six first responses, affinity thresholds, memory IDs and exact memory reading, with reload and reread');

    await fixture({aff:30,homeActCounts:{care:2},memSeen:[20]});
    await menu();
    assert.equal(await page.locator('#pane [aria-label^="直接完成"]').count(),0);
    await page.getByRole('button',{name:'開始互動：關心對方'}).click();
    await playQte(3);
    assert(await page.evaluate(()=>S.aff===35&&S.homeActCounts.care===3&&S.homeQteCounts.care===1&&S.homeActToday));
    await page.evaluate(()=>{busy=0;sleepDay()});
    await page.locator('#daySummaryContinue').click();await page.clock.runFor(400);
    assert(await page.evaluate(()=>S.day===2&&S.aff===37&&!S.homeActToday));
    await menu();
    assert(!await page.getByRole('button',{name:/直接完成/}).count());
    await page.getByRole('button',{name:'開始互動：關心對方'}).click();
    assert(await page.getByRole('button',{name:'直接完成：關心對方'}).isVisible());
    await page.keyboard.press('Escape');
    assert.doesNotMatch(await page.locator('#pane .homeActCard').filter({hasText:'看電視'}).innerText(),/實玩|首次完成解鎖/);
    assert.equal(await page.getByRole('button',{name:'直接完成：看電視'}).count(),0);
    assert.doesNotMatch(await page.locator('#pane .homeActCard').first().innerText(),/實玩|解鎖回憶/);
    assert.equal(await page.locator('#pane .homeActCard').first().locator('.homeActMemory').count(),0);
    await fixture({aff:37,homeActCounts:{care:3,tv:1},homeQteCounts:{care:1,tv:1},memSeen:[20,35]});
    await page.setViewportSize({width:320,height:568});
    await menu();
    assert(!await page.getByRole('button',{name:/直接完成/}).count());
    const careCard=page.locator('.homeActCard').first();
    assert(await careCard.evaluate(card=>{
      const main=card.querySelector('button');
      const a=main.getBoundingClientRect(),pane=card.closest('#pane');
      const cards=[...pane.querySelectorAll('.homeActCard')].map(el=>el.getBoundingClientRect());
      return card.querySelectorAll('button').length===1&&a.height>=44&&a.width>=44&&
        a.left>=0&&a.right<=innerWidth&&pane.scrollWidth<=pane.clientWidth&&
        cards[0].top===cards[1].top&&cards[2].top===cards[3].top&&cards[4].top===cards[5].top&&
        cards[0].left<cards[1].left&&cards[5].bottom<=pane.getBoundingClientRect().bottom;
    }));
    assert(await page.evaluate(async()=>{
      const image=new Image();
      image.src=getComputedStyle(document.querySelector('.homeActProp')).backgroundImage.slice(5,-2);
      await image.decode();
      return image.naturalWidth===576;
    }));
    await page.emulateMedia({reducedMotion:'no-preference'});
    await careCard.locator('.homeActProp').click();
    assert(await page.evaluate(()=>uiTransit.name==='home-act-select'&&!$('homeQte').open));
    await page.clock.runFor(170);
    await page.emulateMedia({reducedMotion:'reduce'});
    assert(await page.locator('#homeQte').isVisible());
    await page.keyboard.press('Escape');
    assert(await careCard.locator('.homeActMain:focus').count());
    assert(await page.evaluate(()=>!S.homeActToday));
    await page.getByRole('button',{name:'開始互動：關心對方'}).click();
    const shortcut=page.getByRole('button',{name:'直接完成：關心對方'});
    assert(await shortcut.evaluate(button=>{
      const rect=button.getBoundingClientRect();
      const directions=button.parentElement.querySelector('.qte-pad').getBoundingClientRect();
      return rect.width>=44&&rect.height>=44&&rect.top>=directions.bottom&&rect.bottom<=innerHeight;
    }));
    await page.evaluate(()=>homeDirectionQte.input(S.homeQte.sequence[0]));
    await page.reload();
    assert.equal(await page.evaluate(()=>S.homeQte.index),1);
    assert(await shortcut.isVisible());
    await shortcut.tap();
    assert(await page.evaluate(()=>S.aff===42&&S.homeActCounts.care===4&&S.homeQteCounts.care===1&&S.homeActToday&&!S.homeQte));
    await page.clock.runFor(350);
    await page.evaluate(()=>storeManualSave(2));
    assert(await page.evaluate(()=>readSaveSlot(2).record.state.homeQteCounts.care===1));
    await Promise.all([page.waitForNavigation(),page.evaluate(()=>loadSaveSlot(2))]);
    assert(await page.evaluate(()=>S.homeActCounts.care===4&&S.homeQteCounts.care===1&&S.aff===42&&S.homeActToday&&!S.memoryReading));
    await fixture({aff:100,homeActCounts:{tv:1,care:7},homeQteCounts:{tv:1},memSeen:[20,35]});
    await menu();
    await page.getByRole('button',{name:'開始互動：看電視'}).click();
    assert(await page.getByRole('button',{name:'直接完成：看電視'}).isVisible());
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'開始互動：關心對方'}).click();
    assert(!await page.getByRole('button',{name:/直接完成/}).count());
    await page.keyboard.press('Escape');
    assert(await page.evaluate(()=>!S.homeActToday&&!S.homeQte&&S.homeActCounts.care===7&&!S.homeQteCounts.care));
    await fixture({aff:100,homeQteCounts:Object.fromEntries(acts.map(([id])=>[id,1])),memSeen:acts.map(act=>act[3])});
    await menu();
    assert(!await page.getByRole('button',{name:/直接完成/}).count());
    assert(await page.locator('#pane').evaluate(pane=>{
      const bounds=pane.getBoundingClientRect(),last=pane.querySelector('.homeActCard:last-child').getBoundingClientRect();
      return Math.abs((bounds.top+bounds.bottom)/2-innerHeight/2)<1&&
        Math.abs((bounds.left+bounds.right)/2-innerWidth/2)<1&&
        last.bottom<=bounds.bottom&&pane.scrollWidth<=pane.clientWidth;
    }));

    console.log('PASS centred cards and touch targets at 320px, independent shortcuts after one QTE, and saved counters');

    await fixture({day:24,aff:95,uncleStep:9,m:69},true);
    await page.evaluate(()=>{S.nstory.read[70]=true;save()});
    await menu();
    await page.setViewportSize({width:320,height:568});
    await page.getByRole('button',{name:'開始互動：梳理頭髮'}).click();
    assert(await page.locator('#homeQte').evaluate(dialog=>{
      const steps=[...dialog.querySelectorAll('.qte-step')].map(el=>el.getBoundingClientRect());
      const pad=[...dialog.querySelectorAll('.qte-key')].map(el=>el.getBoundingClientRect());
      return steps.length===8&&steps.every(step=>step.width>=26&&step.top===steps[0].top&&step.right<=innerWidth)&&pad.every(key=>key.width>=44&&key.height>=44&&key.bottom<=innerHeight);
    }));
    await playQte(8);
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>S.aff===100&&S.cohabToday&&!S.seen.includes(100)&&!canAdvanceUncle()&&S.desire.value===0));
    await completeReaction();await advanceMemory();
    await page.locator('#mask').dispatchEvent('click');
    await page.clock.runFor(350);
    assert(await page.evaluate(()=>!S.finalMemoryConfirmed&&!S.seen.includes(100)&&!canAdvanceUncle()));
    assert(await page.locator('#mb').isDisabled());
    await page.reload();
    assert(await page.evaluate(()=>S.memoryReading?.id===95&&!S.finalMemoryConfirmed));
    assert(await page.locator('#mb').isDisabled());
    await advanceMemory();
    assert(await page.evaluate(()=>S.finalMemoryConfirmed&&S.cohabToday&&S.cohabOffer===100&&storyComplete()&&canAdvanceUncle()));
    assert.equal(await page.locator('#cohabOfferTitle').innerText(),'替她整理頭髮');
    assert.deepEqual(await page.evaluate(()=>S.desire),{value:10,awarded:['hair']});
    await page.reload();
    assert(await page.evaluate(()=>S.cohabOffer===100&&S.desire.value===10));
    await page.locator('#cohabOfferSkip').click();
    await page.clock.runFor(400);
    const hairIndex=await page.evaluate(()=>STORY.findIndex(event=>event[0]===100));
    await page.evaluate(index=>replay(index),hairIndex);
    await advanceMemory();
    await page.reload();
    assert(await page.evaluate(()=>!S.cohabScene&&S.day===24&&S.seen.filter(id=>id===100).length===1&&S.homeActCounts.hair===1&&S.desire.value===10));
    console.log('PASS hair bypasses the same-day cohab slot only after Continue, counts toward stage 10 and grants desire exactly once');

    await fixture({aff:100,memSeen:[20],memPending:[50],homeActToday:true});
    await page.evaluate(()=>{delete S.homeActCounts;delete S.homeQteCounts;delete S.homeQte;delete S.homeActReaction;S.memVersion=2;save()});
    await page.reload();
    assert(await page.evaluate(()=>S.homeActToday&&Object.keys(S.homeActCounts).length===0&&S.memSeen.includes(20)&&S.memoryReading?.id===50&&!memoryUnlocked(memByAff(35))));
    await advanceMemory();await advanceMemory();
    await page.evaluate(()=>{S.homeActToday=false;storeManualSave(1)});
    assert(await page.evaluate(()=>readSaveSlot(1).record.state.memSeen.includes(50)));
    await Promise.all([page.waitForNavigation(),page.evaluate(()=>loadSaveSlot(1))]);
    assert(await page.evaluate(()=>Object.keys(S.homeActCounts).length===0&&S.memSeen.includes(20)&&S.memSeen.includes(50)));
    assert.deepEqual(errors,[]);
    console.log('PASS legacy pending and read memories survive, no guessed counts, manual slot restores progress');
  }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1)});

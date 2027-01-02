const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const server = http.createServer((request, response) => {
  const filename = decodeURIComponent(new URL(request.url, 'http://localhost').pathname.slice(1));
  const file = path.join(root, filename || 'xiaoying-tongju-riji.html');
  try {
    response.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    response.end(fs.readFileSync(file));
  } catch {
    response.writeHead(404).end();
  }
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.NTR_CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required']
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack));
    await require('./open-with-greetings.cjs')(page, 'http://127.0.0.1:' + server.address().port + '/');
    await page.evaluate(() => {
      window.startedCues = [];
      window.untrackedLoops = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const sampled = [...soundRuntime.samples].find(([,request])=>request.source===this);
        if(soundRuntime.musicSample?.scene==='memoryMusic'&&soundRuntime.musicSample.source===this)window.memoryOffset=args[1];
        if (sampled) {
          startedCues.push(sampled[0]);
          if(sampled[0]==='phone_calling'&&args.length===3){
            const audio=this.buffer.getChannelData(0),rate=this.buffer.sampleRate;
            let count=0,last=-rate;
            for(let i=Math.round(args[1]*rate);i<(args[1]+args[2])*rate;i++){
              if(Math.abs(audio[i])<.018)continue;
              if(i-last>rate*.35)count++;
              last=i;
            }
            window.rings=count;
          }
          if (sampled[0] === 'uiClick') window.buttonClickGain = sampled[1].gain.gain.value;
        }
        if (this.loop&&!sampled&&soundRuntime.musicSample?.source!==this) untrackedLoops++;
        return start.apply(this, args);
      };
    });

    async function fixture(step = 0) {
      await page.evaluate(step => {
        cancelScenePresentation();
        closePane();
        $('mask').classList.remove('on');
        mq = [];
        busy = backLock = mbLock = dayLock = 0;
        S = def();
        Object.assign(S, { day: 8, aff: 60, momIntroSeen: true, uncleStep: step });
        S.seen = STORY.map(event => event[0]);
        S.memSeen = MEMORIES.map(event => event[0]);
        S.nstory.read = Object.fromEntries(NSTORY.map(event => [event[0], true]));
        S.outingNotes = { day: 8, slots: [0, 1], chosen: null, risk: [0, 0] };
        render();
      }, step);
    }

    async function cue(name, count = 1) {
      await page.waitForFunction(({ name, count }) => startedCues.filter(value => value === name).length === count,
        { name, count }, { timeout: 3500 });
    }

    await fixture();
    await page.locator('#settingsBtn').click();
    await cue('uiClick');
    await page.locator('#mus').click();
    await page.waitForFunction(() => !bgm.paused && bgm.currentTime > 0);
    assert(await page.evaluate(() => bgm.currentSrc.endsWith('/audio/bgm-living-loop-approved.ogg')));
    await page.locator('#gameSettings').evaluate(dialog => dialog.close());
    await cue('uiClick', 2);
    assert(Math.abs(await page.evaluate(() => buttonClickGain) - 0.65 * 10 ** (3 / 20)) < 1e-6);
    await page.locator('#settingsBtn').press('Enter');
    await cue('uiClick', 3);
    await page.locator('#gameSettings .settingsClose').tap();
    await cue('uiCancel');
    await page.waitForFunction(()=>bgm.mix?.gain.value>0);
    assert(await page.evaluate(() => {
      const initial=bgm.mix.gain.value;
      goNow(0);
      return initial>0&&!bgm.paused&&bgm.mix.target===0&&outingBgm.mix.target>0;
    }));
    await cue('clock');
    await page.waitForFunction(() => !outingBgm.paused && outingBgm.currentTime>0);
    assert(await page.evaluate(() => outingBgm.currentSrc.endsWith('/audio/bgm-outing-loop.ogg')&&outingBgm.loop));
    await page.evaluate(()=>{S.uncleStep=10;syncSceneAudio()});
    await page.waitForFunction(()=>soundRuntime.samples.get('unannounced_outing_discovered')?.source?.loop);
    assert(await page.evaluate(()=>{
      const key='unannounced_outing_discovered', source=soundRuntime.samples.get(key).source;
      syncSceneAudio();render();
      return !soundRuntime.samples.has('clock')&&soundRuntime.samples.get(key).source===source;
    }));
    await page.evaluate(()=>{S.uncleStep=9;syncSceneAudio()});
    assert(await page.evaluate(()=>!soundRuntime.samples.has('unannounced_outing_discovered')));
    await page.waitForFunction(()=>bgm.paused);
    assert(await page.evaluate(()=>bgm.mix.gain.value===0&&outingBgm.mix.gain.value>0));
    const pausedAt = await page.evaluate(() => bgm.currentTime);
    await page.evaluate(() => { render(); render(); });
    assert(await page.evaluate(pausedAt => bgm.paused && bgm.currentTime === pausedAt && !outingBgm.paused, pausedAt));
    await fixture();
    await page.waitForFunction(pausedAt => !bgm.paused && bgm.currentTime >= pausedAt, pausedAt);
    await page.evaluate(() => { setPresentationPref('ambient', 1); setPresentationPref('music', 0); });
    assert(await page.evaluate(() => bgm.paused && soundRuntime.lastMusic === 0));
    await page.evaluate(() => setPresentationPref('music', .35));
    await page.waitForFunction(() => !bgm.paused);
    assert.equal(await page.evaluate(async () =>
      (await Promise.all(soundRuntime.sampleBuffers.values())).filter(Boolean).length), 24);

    const beforeTalk = await page.evaluate(() => startedCues.filter(value => value === 'uiClick').length);
    await page.locator('#dlg').tap();
    await cue('uiClick', beforeTalk + 1);
    await page.locator('.dock [data-t="home"]').click();
    await page.locator('[data-home-act="care"]').tap();
    await cue('uiSelect');
    await page.locator('#homeQte .qte-close').click();
    await cue('uiCancel', 2);
    await page.locator('[data-home-act="care"]').click();
    await page.evaluate(() => {
      const play = playGameAudio;
      playGameAudio = (name, options) => {
        if (name === 'interaction') window.interactionCueState = [$('homeQte').open, !$('homeQte').querySelector('.qte-done').hidden, S.homeActToday];
        return play(name, options);
      };
      S.homeQte.sequence.forEach(direction => homeDirectionQte.input(direction));
    });
    await cue('interaction');
    assert.deepEqual(await page.evaluate(() => interactionCueState), [true, true, false]);
    await page.waitForFunction(() => S.homeActToday);
    assert(await page.evaluate(() => S.homeActToday && S.homeQteCounts.care === 1));
    await fixture();
    await page.evaluate(() => { S.homeQteCounts.care = 1; homeActNow(0, true); });
    assert.equal(await page.evaluate(() => startedCues.filter(name=>name==='interaction').length), 1);

    await fixture();
    await page.evaluate(() => { S.seen = S.seen.filter(id=>id!==30); render(); });
    await cue('cohabUnlock');
    assert(await page.evaluate(() => S.cohabOffer===30 && soundRuntime.musicScene==='living'));
    await page.locator('#cohabOfferPlay').click();
    await page.waitForFunction(() => soundRuntime.musicSample?.scene==='cohabMusic'&&soundRuntime.musicSample.source);
    await page.waitForFunction(()=>bgm.paused&&outingBgm.paused);
    assert(await page.evaluate(() => bgm.paused&&outingBgm.paused&&soundRuntime.musicSample.source.loop));
    await page.locator('#cohabSkip').click();
    await page.waitForFunction(() => !soundRuntime.musicSample && !bgm.paused);
    await page.evaluate(() => replay(0));
    await page.waitForFunction(() => soundRuntime.musicSample?.scene==='cohabMusic'&&soundRuntime.musicSample.source);
    assert.equal(await page.evaluate(() => startedCues.filter(name=>name==='cohabUnlock').length),1);

    await fixture();
    await page.evaluate(() => replayN(0));
    await page.waitForFunction(() => soundRuntime.musicSample?.scene==='nstoryMusic'&&soundRuntime.musicSample.source);
    await page.waitForFunction(()=>bgm.paused&&outingBgm.paused);
    assert.deepEqual(await page.evaluate(() => {
      const source=soundRuntime.musicSample.source;
      return [source.loop,source.loopStart,source.loopEnd,bgm.paused,outingBgm.paused];
    }),[true,412340/44100,2901152/44100,true,true]);
    await page.locator('#mb').click();
    await page.waitForFunction(() => !soundRuntime.musicSample && !bgm.paused);

    await fixture();
    await page.evaluate(() => replayMem(0));
    await cue('memory');
    await page.waitForFunction(()=>soundRuntime.musicSample?.scene==='memoryMusic' && soundRuntime.musicSample.source);
    await page.waitForFunction(()=>bgm.paused&&outingBgm.paused);
    assert(await page.evaluate(()=>{
      const source=soundRuntime.musicSample.source;
      window.memorySource=source;
      return window.memoryOffset===6.6&&source.loop&&source.buffer.duration>115&&bgm.paused&&outingBgm.paused;
    }));
    await page.waitForFunction(()=>soundRuntime.lastMusic===presentationPrefs.music*.30);
    await page.evaluate(()=>{S.memoryReading.index=memoryStageTurns(memByAff(20)).length-1;paintMemoryStage()});
    assert(await page.evaluate(()=>soundRuntime.lastMusic===presentationPrefs.music*.19&&soundRuntime.musicSample.source===memorySource));
    await page.locator('#memoryStageSkip').click();
    await page.waitForFunction(()=>!soundRuntime.musicSample&&!bgm.paused);
    console.log('PASS memory BGM decodes, loops, softens without restart and returns to living room');
    await page.evaluate(() => cancelScenePresentation());
    assert(await page.evaluate(() => !soundRuntime.samples.size && soundRuntime.lastMusic === presentationPrefs.music));

    await fixture(4);
    assert(await page.evaluate(() => {
      setPresentationPref('sfx', 0);
      playGameAudio('refusal');
      const suppressed = !soundRuntime.samples.size;
      setPresentationPref('sfx', .35);
      return suppressed;
    }));
    // The current dice rules retired proposal rejection. Check the sample directly.
    await page.evaluate(() => playGameAudio('refusal'));
    await cue('refusal');

    await fixture(6);
    await page.evaluate(()=>{
      S.day=26;S.surpriseDays=[21];S.cards={version:2,flowers:1,black:2,bonus:0};
      goNow(3);S.trip.clock={now:1170,arrival:1260};syncSceneAudio();
    });
    await page.waitForFunction(()=>soundRuntime.samples.get('clock')?.gain);
    assert(await page.evaluate(()=>{
      const clock=soundRuntime.samples.get('clock'),before=clock.target;
      const play=playUiSound,played=[];
      playUiSound=(kind,volume)=>{played.push(kind);return play(kind,volume)};
      try{
        openSurprise();$('giftMake').click();
        const louder=clock.target>before;
        closeSurprise();
        return louder&&clock.target===before&&played.includes("paper")&&played.includes("unease");
      }finally{playUiSound=play}
    }));

    await fixture();
    await page.evaluate(() => { goNow(0); openOutingNap(); });
    await page.evaluate(() => resolveOutingNap(S.trip, 'good', OUTING_NAP.results.good));
    await cue('nap');
    await page.waitForFunction(()=>bgm.paused);
    assert(await page.evaluate(() => S.trip.clock.now>=900 && bgm.paused));

    await fixture();
    await page.evaluate(() => { goNow(0); blankActNow('call'); });
    await cue('phone_dial');
    await cue('phone_calling');
    await page.waitForFunction(() => !S.trip.pendingCall && !soundRuntime.samples.has('phone_calling'));
    assert(await page.evaluate(() => !soundRuntime.samples.has('phone_dial')));
    await page.evaluate(() => { closeRoomActionDialogue(); openOutingCleaning(); chooseOutingCleaningLocation('sofa'); });
    await cue('cleaningRummage');
    assert(await page.evaluate(() => $('outingCleaning').dataset.phase==='reveal'&&!startedCues.includes('cleaning_item_found')));
    await cue('cleaning_item_found');
    await page.waitForFunction(()=>$('outingCleaning').dataset.phase==='reading');
    assert(await page.evaluate(() => $('outingCleaning').dataset.phase==='reading'));
    await page.evaluate(() => { finishOutingCleaning(); openOutingCleaning(); });
    assert.equal(await page.evaluate(() => startedCues.filter(name=>name==='cleaning_item_found').length), 1);
    await fixture();
    await page.evaluate(() => { S.cleaningFound=['hair-tie']; goNow(0); openOutingCleaning(); chooseOutingCleaningLocation('sofa'); });
    await cue('cleaningRummage',2);
    assert(await page.evaluate(() => $('outingCleaning').dataset.phase==='reveal'));
    await page.waitForFunction(() => $('outingCleaning').dataset.phase==='reading');
    assert.equal(await page.evaluate(() => startedCues.filter(name=>name==='cleaning_item_found').length),1);

    await fixture();
    await page.evaluate(() => {
      goNow(0);
      S.trip.clock={now:1100,arrival:1200};
      const random=Math.random;
      try{Math.random=()=>0;blankActNow('call')}finally{Math.random=random}
    });
    await page.waitForFunction(()=>window.rings!=null);
    assert.equal(await page.evaluate(()=>rings),3);
    await page.waitForFunction(()=>!S.trip.pendingCall);
    await cue('phone_unavailable');
    await page.evaluate(() => { closeRoomActionDialogue(); blankActNow('call'); });
    assert(await page.evaluate(() => !soundRuntime.samples.has('phone_unavailable')));

    await fixture();
    await page.evaluate(() => { S.stormStay={phase:'night'}; playGameAudio('rain_thunder',{ambient:true}); syncSceneAudio(); });
    await cue('rain_thunder');
    await page.waitForFunction(()=>bgm.paused&&outingBgm.paused);
    assert(await page.evaluate(() => !soundRuntime.samples.has('rain') && bgm.paused));
    await page.evaluate(() => { stopGameAudio('rain_thunder'); syncSceneAudio(); });
    await cue('rain');
    await fixture();
    assert(await page.evaluate(() => !soundRuntime.samples.has('rain')));

    await fixture(1);
    await page.evaluate(() => {
      S.sleepRun = { day: S.day, phase: 'ready', nightDone: false };
      S.pendingDayEnd = { day: S.day, phase: 'night-peek' };
      S.dEv = [{ id: 0, night: { day: S.day, lines: ['測試'], aff: S.aff, beliefs: {} } }];
      showNightPeek();
    });
    await cue('nightOffer');
    assert(await page.evaluate(() => bgm.paused && outingBgm.paused && soundRuntime.lastMusic===0));
    await page.evaluate(() => { showNightPeek(); syncSceneAudio(); });
    assert.equal(await page.evaluate(() => startedCues.filter(name=>name==='nightOffer').length),1);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.evaluate(()=>{
      S.unease=50;
      window.peekSound=[];
      const cue=sceneCue,heart=quietHeart;
      sceneCue=(key,...args)=>{peekSound.push(key);cue(key,...args)};
      quietHeart=()=>{peekSound.push('heart');heart()};
    });
    await page.locator('#nightEnter').click();
    await cue('peek');
    await page.waitForFunction(()=>peekSound.includes('thought'));
    await page.locator('[data-thought-topic="intimacy"]').click();
    assert(await page.evaluate(() => S.sleepRun.nightReading && !$('nightDetails').hidden && !soundRuntime.samples.has('nightOffer')));
    assert(await page.evaluate(() => bgm.paused && outingBgm.paused && soundRuntime.lastMusic===0));

    assert(await page.evaluate(() => !startedCues.includes('nextDay')));
    await page.locator('#nightContinue').click();
    assert.deepEqual(await page.evaluate(()=>peekSound),['handle','thought','heart','shut']);
    await page.waitForFunction(()=>!$('nightPeek').open&&!S._dayAdvancing&&!presentationHeld());
    await page.emulateMedia({reducedMotion:'reduce'});
    await fixture();
    await page.evaluate(() => { S.outToday = true; sleepDay(); });
    await cue('settlement');
    assert.equal(await page.evaluate(()=>startedCues.filter(key=>key==='nextDay').length),1);
    await page.locator('#daySummaryContinue').click();
    await cue('nextDay',2);
    await page.waitForFunction(() => S.day === 9 && !S._dayAdvancing);
    assert.equal(await page.evaluate(() => untrackedLoops), 0);
    await page.reload();
    assert(await page.evaluate(() => !soundRuntime.unlocked && !soundRuntime.samples.size && bgm.paused));
    assert.deepEqual(errors, []);
    console.log('PASS local audio decoding, BGM pauses and resumes, event cues, clock, phone, cleaning, rain, ducking, settlement and reload');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});

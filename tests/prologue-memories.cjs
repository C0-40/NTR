const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');


const root = path.resolve(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'docs/game-script.md'), 'utf8');
const prologue = script.match(/^## 開場 \/ OPEN-PROLOGUE\n\n標題：開場白\n\n[^\n]+\n\n(.*?)\n\n## /ms)[1];
const chapters = script.split(/^## /m).filter(section => section.startsWith('回憶 / MEM-'));
const prose = chapters.map(section => section.match(/標題：([^\n]+)\n\n[^\n]+\n\n### 童年對話\n\n(.*?)\n\n### 現在的阿祿｜回望\n\n(.*)/s).slice(1).map(part => part.trimEnd()));
assert.equal(chapters.length, 6);
assert.equal(createHash('sha256').update(JSON.stringify([prologue, ...prose.flatMap(([, childhood, reflection]) => [childhood, reflection])])).digest('hex'),
  '84a7d5e7741edee70443e0ff2c49d66703270e2eaff5b7d12ff209a9045e11d3');
const mime = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const server = http.createServer((request, response) => {
  const filename = decodeURIComponent(new URL(request.url, 'http://localhost').pathname.slice(1)) || 'xiaoying-tongju-riji.html';
  try {
    response.setHeader('Content-Type', mime[path.extname(filename)] || 'application/octet-stream');
    response.end(fs.readFileSync(path.join(root, filename)));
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
      args: ['--no-sandbox']
    });
    const page = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true, reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack));
    await page.clock.install();
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 10000));
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.evaluate(() => setPresentationPref('textSpeed', 30));
    await page.locator('#titleStart').tap();
    await page.locator('#nameStart').tap();
    await page.clock.runFor(500);
    const surface = page.locator('#prologueScreen');
    const control = page.locator('#prologueContinue');
    const line = page.locator('#prologueText');
    assert(await surface.isVisible());
    assert.equal(await surface.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(0, 0, 0)');
    assert(await page.locator('#momPhone').isHidden());
    assert(await page.locator('#openingSkip').isHidden());
    assert(await page.evaluate(() => isTyping($('prologueText'))));
    await control.press('Enter');
    assert.deepEqual(await page.evaluate(() => [S.opening.prologueIndex, $('prologueText').textContent]), [0, '我是一個普通人。']);
    await control.tap();
    await page.reload();
    assert.equal(await page.evaluate(() => S.opening.prologueIndex), 1);
    await page.evaluate(() => setPresentationPref('textSpeed', 0));
    const paragraphs = prologue.split('\n\n');
    for (let index = 1; index < paragraphs.length; index++) {
      assert.equal(await line.textContent(), paragraphs[index]);
      assert.equal(await page.evaluate(() => S.opening.prologueIndex), index);
      assert(await page.locator('#momOpen').isHidden());
      if (index === 13) assert.equal(await surface.getAttribute('data-beat'), 'impact');
      await control.tap();
    }
    assert.equal(await surface.getAttribute('data-beat'), 'blackout');
    await page.reload();
    await page.clock.runFor(270);
    assert(await surface.isHidden());
    assert(await page.locator('#momOpen').isVisible());
    await page.reload();
    assert(await surface.isHidden());
    assert.equal(await page.evaluate(() => S.opening.phase), 'notice');
    console.log('PASS exact 15 prologue paragraphs, black screen, keyboard and tap, typing, mid-scene/blackout reload and notification handoff');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    const ids = [20, 35, 50, 65, 80, 95];
    assert.deepEqual(await page.evaluate(() => MEMORIES), prose.map((chapter, i) => [ids[i], ...chapter]));
    await page.evaluate(() => {
      cancelScenePresentation();
      S = def();
      Object.assign(S, { day: 8, aff: 99, momIntroSeen: true, memPending: MEMORIES.map(memory => memory[0]) });
      S.storyEdition = 1;
      S.seen = storyList().filter(event => event[0] !== 100).map(event => event[0]);
      render();
    });
    for (let index = 0; index < ids.length; index++) {
      const [title, childhood, reflection] = prose[index];
      assert.equal(await page.locator('#memoryEventTitle').textContent(), title);
      assert.equal(await page.locator('#mb').textContent(), '打開');
      assert.equal(await page.locator('#mask .tl button:visible').count(), 1);
      await page.locator('#mb').click();
      await page.clock.runFor(60);
      assert(await page.locator('#memoryStage').isVisible());
      assert.equal(await page.locator('#memoryStageTitle').textContent(), title);
      assert.equal(await page.locator('#memoryStageFlower .memoryDaisy ellipse').count(), 12);
      if(index===0){
        const poses=await page.evaluate(()=>[8,15,0].map(i=>{
          S.memoryReading.index=i; paintMemoryStage();
          const dialog=$('memoryStage');
          return [dialog.dataset.group,getComputedStyle(dialog.querySelector('.memoryChildAlu')).transform.startsWith('matrix(-1')];
        }));
        assert.deepEqual(poses,[['class',true],['',false],['class',false]]);
      }
      const turns = await page.evaluate(id => memoryStageTurns(memByAff(id)), ids[index]);
      assert.equal(turns.map(t => t.reflection || !t.speaker ? t.text : t.speaker+'：'+t.text).join('\n\n'), childhood+'\n\n'+reflection);
      if (index === 5) {
        await page.evaluate(() => {
          const last = memoryStageTurns(memByAff(95)).length - 1;
          for (let i=0;i<last;i++) advanceMemoryStage();
        });
        await page.reload();
        assert.equal(await page.locator('#memoryNextLabel').textContent(), '繼續');
        assert(await page.evaluate(() => !S.finalMemoryConfirmed && !S.seen.includes(100)));
        await page.locator('#memoryStageNext').tap();
      } else await page.locator('#memoryStageSkip').tap();
      await page.clock.runFor(330);
    }
    assert(await page.evaluate(() => {if(!S.finalMemoryConfirmed||S.seen.includes(100))return false;S.aff=100;queueCohabUnlock();return S.seen.includes(100)&&S.cohabOffer===100}));
    await page.locator('#cohabOfferSkip').click();
    await page.clock.runFor(330);
    await page.evaluate(() => replayMem(0));
    assert.equal(await page.locator('#memoryStageTitle').textContent(), prose[0][0]);
    await page.locator('#memoryStageSkip').tap();
    assert(await page.evaluate(() => S.finalMemoryConfirmed && S.memSeen.length === 6 && S.aff === 100));
    await page.clock.runFor(60);
    const beforeReplay = await page.evaluate(() => [S.day, S.aff, S.memSeen.slice(), S.finalMemoryConfirmed]);
    await page.evaluate(() => replayMem(3));
    const stage = page.locator('#memoryStage');
    const next = page.locator('#memoryStageNext');
    assert(await stage.isVisible());
    assert.equal(await page.locator('#memoryStageTitle').textContent(), '澆花');
    for (const [width, height] of [[390, 844], [640, 320], [320, 640]]) {
      await page.setViewportSize({width, height});
      assert(await stage.evaluate(dialog => {
        const bounds = selector => dialog.querySelector(selector).getBoundingClientRect();
        const header = bounds('.cohabHeading'), figures = bounds('.memoryStageFigures');
        const box = bounds('#memoryStageNext'), skip = bounds('#memoryStageSkip');
        return header.bottom <= figures.top && figures.height > 0 && figures.bottom <= box.top &&
          box.bottom <= innerHeight && box.height === 104 && skip.height >= 44 &&
          Array.from(dialog.querySelectorAll('.memoryChild')).every(img => {
            const r=img.getBoundingClientRect();
            if (!r.height) return true;
            const shown=(figures.bottom-r.top)/r.height;
            return img.naturalWidth===2077 && r.top>=figures.top && shown>.43 && shown<.47;
          });
      }), 'Memory layout at ' + width);
    }
    assert.equal(await stage.getAttribute('data-era'), 'then');
    assert.equal(await stage.getAttribute('data-speaker'), 'offstage');
    assert.equal(await stage.getAttribute('data-alu-present'), null);
    await next.tap();
    assert.equal(await page.evaluate(() => S.memoryReading.index), 1);
    assert.equal(await page.locator('#memoryStageSkip').getAttribute('aria-label'), '跳過');
    await page.locator('#memoryStageSkip').tap();
    assert(await stage.isHidden());
    assert(await page.locator('#mask').isHidden());
    await page.clock.runFor(60);
    await page.evaluate(() => replayMem(3));
    const childhoodLines = prose[3][1].split('\n\n');
    const reflections = prose[3][2].split('\n\n');
    let pauses = 0;
    for (const line of childhoodLines) {
      const marker = line.indexOf('：');
      const speaker = marker < 0 ? '' : line.slice(0, marker);
      if (line === '……') pauses++;
      if(speaker.startsWith('同學'))assert.equal(await stage.getAttribute('data-group'),'class');
      if(speaker==='老師')assert.equal(await stage.getAttribute('data-group'),'teacher');
      if(speaker==='阿祿' && line.includes('得意'))assert.equal(await stage.getAttribute('data-group'),'');
      assert.equal(await page.locator('#memoryStageSpeaker').textContent(), speaker);
      assert.equal(await page.locator('#memoryStageText').textContent(), marker < 0 ? line : line.slice(marker + 1));
      assert.equal(await stage.getAttribute('data-speaker'), speaker === '小紅' ? 'red' : speaker === '阿祿' ? 'alu' : 'offstage');
      await next.tap();
    }
    assert.equal(pauses, 3);
    assert.equal(await stage.getAttribute('data-era'), 'now');
    for (const line of reflections) {
      assert.equal(await page.locator('#memoryStageSpeaker').textContent(), '現在的阿祿');
      assert.equal(await page.locator('#memoryStageText').textContent(), line);
      await next.tap();
    }
    await page.clock.runFor(60);
    assert(await stage.isHidden());
    assert(await page.locator('#mask').isHidden());
    assert.deepEqual(await page.evaluate(() => [S.day, S.aff, S.memSeen.slice(), S.finalMemoryConfirmed]), beforeReplay);
    await page.evaluate(() => { S.memoryReading = {id:65,phase:'body',requiresEnd:true};save(); });
    await page.reload();
    assert(await stage.isVisible());
    assert(await page.evaluate(() => S.memoryReading.phase === 'play' && S.memoryReading.index === 0));
    await page.locator('#memoryStageSkip').tap();
    await page.clock.runFor(60);
    assert.deepEqual(await page.evaluate(() => [S.day, S.aff, S.memSeen.slice(), S.finalMemoryConfirmed]), beforeReplay);
    console.log('PASS staged playback, speaker cues, skip, present-day handoff, legacy reading save, and no duplicate rewards');
    assert.deepEqual(errors, []);
    console.log('PASS approved memories and reflections, canonical IDs, first-read lock, reload, replay, and final hair event confirmation');
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

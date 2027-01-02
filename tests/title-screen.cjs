const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.md': 'text/plain; charset=utf-8' };
const server = http.createServer((request, response) => {
  const route = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const file = path.join(root, route === '/' ? 'xiaoying-tongju-riji.html' : route);
  try {
    response.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    response.end(fs.readFileSync(file));
  } catch {
    response.writeHead(404).end();
  }
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.NTR_CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
      args: ['--no-sandbox']
    });
    const page = await browser.newPage({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce', hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack));
    await page.goto(url);
    assert(await page.locator('#titleStart').evaluate(el=>getComputedStyle(el).backgroundImage.includes('rgb(226, 214, 204)')));
    assert.equal(await page.locator('.title-art').evaluate(el=>getComputedStyle(el,'::before').filter.includes('sepia')),false);
    const title = page.locator('#titleScreen');
    assert(await title.isVisible());
    assert(await page.locator('#titleContinue').isHidden());
    assert(await page.locator('#gameUI').isHidden());
    assert.equal(await page.evaluate(() => localStorage.getItem(GAME_PROGRESS_KEY)), null);
    assert(await page.locator('.title-hero').evaluate(img => img.complete && img.naturalWidth === 1911 && img.naturalHeight === 3920));

    for (const viewport of [{ width: 320, height: 640 }, { width: 640, height: 360 }, { width: 1280, height: 800 }]) {
      await page.setViewportSize(viewport);
      assert(await title.evaluate(node => {
        const buttons = [...node.querySelectorAll('button')].filter(button=>button.getClientRects().length).map(button => button.getBoundingClientRect());
        return document.documentElement.scrollWidth <= innerWidth &&
          buttons.every(rect => rect.height >= 44 && rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight);
      }));
    }

    await page.locator('#titleLanguage').press('Enter');
    assert.equal(await page.locator('#titleLanguages strong').textContent(), '繁體中文');
    await page.keyboard.press('Escape');
    assert(await page.locator('#titleLanguages').isHidden());
    await page.locator('#titleSettings').tap();
    assert(await page.locator('#gameSettings').isVisible());
    assert(await page.locator('#rs').isHidden());
    await page.locator('#textSpeed').selectOption('0');
    await page.locator('#gameSettings .settingsClose').tap();
    assert(await title.isVisible());
    assert.equal(await page.locator('.title-credits').getAttribute('href'), 'audio/CREDITS.md');
    assert((await page.request.get(url + '/audio/CREDITS.md')).ok());

    await page.locator('#titleStart').tap();
    const field=page.locator('#playerName');
    assert.equal(await field.inputValue(),'阿祿');
    assert.deepEqual(await field.evaluate(el=>[el.selectionStart,el.selectionEnd]),[0,2]);
    await field.fill('小紅');
    assert.match(await page.locator('#nameHint').innerText(),/相同/);
    await field.fill('1234567890123');
    await page.locator('#nameStart').tap();
    assert.equal(await field.getAttribute('aria-invalid'),'true');
    for (const value of ['名稱超過六個字','<b>','\u200b阿祿']) {
      await field.fill(value);
      assert.equal(await field.getAttribute('aria-invalid'),'true');
    }
    for (const value of ['甲乙丙丁戊己','ABCDEFGHIJKL']) {
      await field.fill(value);
      assert.equal(await field.getAttribute('aria-invalid'),'false');
    }
    await field.fill(' 志明 ');
    await field.press('Enter');
    assert(await title.isHidden());
    assert.equal(await page.evaluate(()=>S.playerName),'志明');
    await page.locator('#prologueContinue').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => presentationPrefs.textSpeed), 0);
    await page.reload();
    await page.locator('#prologueContinue').waitFor({ state: 'visible' });
    assert(await title.isHidden());

    assert.equal(await page.evaluate(()=>S.playerName),'志明');
    assert.match(await page.locator('.momText').first().textContent(),/^志明，/);
    assert.deepEqual(await page.evaluate(()=>{
      paintRoomSceneTurn({speaker:'阿祿',text:'阿祿的名字'},'繼續 ▾');
      return [$('cohabSpeaker').textContent,$('cohabText').textContent,$('cohabDialogue').dataset.speaker];
    }),['志明','志明的名字','阿祿']);
    assert.deepEqual(await page.evaluate(()=>{
      const index=memoryStageTurns(memByAff(20)).findIndex(turn=>turn.speaker==='阿祿');
      S.memoryReading={id:20,index};
      paintMemoryStage();
      const value=[$('memoryStageSpeaker').textContent,$('memoryStage').dataset.speaker];
      $('memoryStage').close();
      S.memoryReading=null;
      S.endingFlow={stage:'gift-arrive'};
      showEndingPhone([{message:true,text:'阿祿的訊息'}],0);
      return [...value,$('endingMessages').textContent];
    }),['志明','alu','志明志明的訊息']);
    await page.evaluate(() => {
      const state = day => ({ ...def(), day, momIntroSeen: true });
      localStorage.setItem(saveSlotKey(1), JSON.stringify(createSaveRecord(state(18), Date.now() + 5000)));
      localStorage.setItem(saveSlotKey(6), JSON.stringify(createSaveRecord(state(12), Date.now() - 5000)));
      Object.assign(S, state(9));
      returnToTitle();
    });
    await title.waitFor({ state: 'visible' });
    await page.locator('#titleContinue').waitFor({ state: 'visible' });
    assert.match(await page.locator('#titleContinuePreview').textContent(), /6月6日/);
    const savesBefore = await page.evaluate(() => [0,1,6].map(index => localStorage.getItem(saveSlotKey(index))));
    await page.locator('#titleStart').tap();
    assert(await page.locator('#titleNewGame').isVisible());
    await page.locator('#titleNewGame .title-cancel').tap();
    await page.locator('#titleStart').tap();
    await page.locator('#titleConfirmStart').tap();
    await field.fill('暫用名字');
    await page.locator('#nameBack').tap();
    assert.deepEqual(await page.evaluate(() => [0,1,6].map(index => localStorage.getItem(saveSlotKey(index)))), savesBefore);
    await page.locator('#titleContinue').tap();
    assert.equal(await page.evaluate(() => S.day), 18);

    await page.locator('#settingsBtn').click();
    await page.locator('#settingsTitleMenu').click();
    await title.waitFor({ state: 'visible' });
    await page.locator('#titleSaves').tap();
    assert(await page.locator('#saveMenu').isVisible());
    assert.equal(await page.getByRole('button', { name: '返回標題', exact: true }).count(), 1);
    await page.getByRole('button', { name: '讀取手動存檔 6', exact: true }).tap();
    assert.equal(await page.evaluate(() => S.day), 12);

    await page.evaluate(() => returnToTitle());
    await title.waitFor({ state: 'visible' });
    await page.locator('#titleStart').tap();
    await page.locator('#titleConfirmStart').tap();
    await field.fill('   ');
    await page.locator('#nameStart').tap();
    assert.equal(await page.evaluate(()=>S.playerName),'阿祿');
    assert.deepEqual(await page.evaluate(() => [S.day,S.opening.phase]), [1,'prologue']);
    assert.deepEqual(await page.evaluate(() => [1,6].map(index => localStorage.getItem(saveSlotKey(index)))), savesBefore.slice(1));

    await page.evaluate(() => {
      const old = { ...def(), day: 8, momIntroSeen: true };
      delete old.nstory;delete old.playerName;
      for(const index of [1,6])localStorage.removeItem(saveSlotKey(index));
      localStorage.setItem(GAME_PROGRESS_KEY,JSON.stringify(old));
      history.replaceState(null,'');
    });
    await page.reload();
    assert.match(await page.locator('#titleContinuePreview').textContent(), /5月27日/);
    await page.locator('#titleContinue').tap();
    assert.equal(await page.evaluate(() => S.day),8);
    assert.equal(await page.evaluate(()=>S.playerName),'阿祿');
    await page.setViewportSize({width:320,height:640});
    for(const name of ['一二三四五六','WWWWWWWWWWWW']){
      assert(await page.evaluate(name=>{
        S.playerName=name;
        paintPlayerName();
        const meter=document.querySelector('.meterAlu'),label=meter.querySelector('.meterName');
        const bar=meter.querySelector('.bar').getBoundingClientRect();
        return meter.scrollWidth<=meter.clientWidth+1&&bar.width>28&&
          label.getBoundingClientRect().right<=bar.left&&
          (name.length>6||label.scrollWidth<=label.clientWidth+1);
      },name));
    }
    assert.deepEqual(errors, []);
    console.log('PASS title layouts, language, shared settings, credits, new and resumed opening, latest/manual saves, confirmation, return to title, and legacy autosave');
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

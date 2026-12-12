module.exports = async function reachMemoryEnd(page) {
  await page.locator('#modalReading').evaluate(area => {
    if (S.memoryReading?.phase !== 'body') return;
    area.scrollTop = area.scrollHeight;
    area.dispatchEvent(new Event('scroll'));
  });
};

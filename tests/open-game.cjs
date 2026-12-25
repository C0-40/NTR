// Gameplay suites enter through the title. The title-specific suite tests the menu itself.
module.exports = async function openGame(page, url) {
  await page.goto(url);
  // Evaluate the click so suites with a paused browser clock can also enter.
  await page.locator('#titleScreen').evaluate(title => {
    if (title.hidden) return;
    const resume = title.querySelector('#titleContinue');
    if(resume.hidden)enterTitleGame(false,DEFAULT_PLAYER_NAME);
    else resume.click();
    // The prologue-specific test exercises the black-screen sequence.
    if (S.opening?.phase === 'prologue') setOpeningPhase('notice');
  });
};

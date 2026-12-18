// Drive the additional mandatory dialogue taps in suites about other systems.
// daily-lines.cjs exercises each tap and timing without this driver.
module.exports = async function openWithGreetings(page,url){
  await page.addInitScript(()=>{
    new MutationObserver(()=>{
      if(!document.querySelector('#gameUI[data-daily-line]'))return;
      stopTyping($('say'),true);
      $('dlg').click();
      if(uiTransit.name==='night-rest')finishUiTransition();
    }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-daily-line']});
  });
  await require('./open-game.cjs')(page,url);
};

// 放在 <head> 裡，比頁面內容先跑：畫面出現之前就決定好樣子，才不會閃一下。
// 1. 白天／夜色、動畫開關：讀這台電腦記得的設定（localStorage 的 qingqiu.v2）。沒選過就是白天；系統設定「減少動態」的人，動畫先關著。
// 2. 首頁的開場：只有第一次來才播（網址加 ?intro 可以重看），隨時可以跳過。
(function () {
  var html = document.documentElement;
  var pref = {};
  try { pref = JSON.parse(localStorage.getItem('qingqiu.v2')) || {}; } catch (e) { /* 讀不到就用預設的樣子 */ }
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  html.classList.add('js');
  html.dataset.qTheme = pref.theme === 'night' ? 'night' : 'day';
  html.dataset.qMotion = pref.motion === 'on' || pref.motion === 'off' ? pref.motion : (reduce ? 'off' : 'on');

  // 換頁的淡入淡出（瀏覽器內建的 view transition）：動畫關掉的人不要播
  window.addEventListener('pagereveal', function (e) { if (e.viewTransition && html.dataset.qMotion === 'off') { e.viewTransition.ready.catch(function () {}); e.viewTransition.skipTransition(); } });

  // 直接打開地圖、某個地方、某一章，或首頁某一段的人不播開場；音樂外框裡的頁面也不播
  var home = /\/(index\.html)?$/.test(location.pathname);
  var direct = /[?&](ch|place|map)=/.test(location.search) || location.hash.length > 1;
  if (home && (/[?&](ch|place|map)=/.test(location.search) || location.hash === '#map')) html.classList.add('to-map');
  // 舊網址：首頁的「青丘的人們」現在在人物誌
  if (home && location.hash === '#people') location.replace('characters.html');
  var again = /[?&]intro\b/.test(location.search);
  var seen = pref.intro === 1;
  try { seen = seen || sessionStorage.getItem('qq-intro') === '1'; } catch (e) { /* 沒關係 */ }
  if (home && window.top === window && html.dataset.qMotion === 'on' && (again || (!seen && !direct))) html.classList.add('intro');
})();

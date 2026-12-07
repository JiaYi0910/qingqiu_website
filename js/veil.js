// 放在 <head> 裡，比頁面內容先跑：
// 1. 從上一頁「暈開的夜色」換過來的：在畫面出現之前先蓋上一層夜色，等 world.js 準備好再慢慢散開。直接打開網址的人不會看到。
// 2. 首頁的開場：要播的話，在畫面出現之前就打開（html.intro），不然會先閃一下主畫面，等下面的程式都載好了開場才蓋上來。
(function () {
  var html = document.documentElement;
  try {
    if (sessionStorage.getItem('qq-veil')) {
      sessionStorage.removeItem('qq-veil');
      html.classList.add('veiled');
    }
  } catch (e) { /* 存不了就算了 */ }

  // 開場：只有首頁、每個分頁只播一次（網址加 ?intro 可以重看）；
  // 直接打開某個地方（?ch=、?place=、#people、#places、#outside）、或系統設定「減少動態」的人不播
  var home = /\/(index\.html)?$/.test(location.pathname);
  var direct = /[?&](ch|place)=/.test(location.search) || ['#people', '#places', '#outside'].indexOf(location.hash) >= 0;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = sessionStorage.getItem('qq-intro') === '1'; } catch (e) { /* 存不了就每次都播 */ }
  if (home && !direct && !reduce && (!seen || /[?&]intro\b/.test(location.search))) html.classList.add('intro');
})();

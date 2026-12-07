// 從上一頁「墨暈開」換過來的：在畫面出現之前先蓋上一層墨（放在 <head> 裡，比頁面內容先跑），
// 等 world.js 準備好再慢慢散開。直接打開網址的人不會看到墨。
(function () {
  try {
    if (sessionStorage.getItem('qq-veil')) {
      sessionStorage.removeItem('qq-veil');
      document.documentElement.classList.add('veiled');
    }
  } catch (e) { /* 存不了就算了 */ }
})();

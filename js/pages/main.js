/* ============================================================
   main.js — 소개 페이지 슬라이더 초기화
   히어로(`.main-visual__wrap`) 하나뿐이다. 원본 view.html 도 같다.
   컨트롤 줄은 index 와 같은 `.util-box` 이고 Swiper 옵션도 같다
   (원본 view.html 의 `.util-box.view` 는 2026-12-07 에 뗐다 — main.html 주석).
   ============================================================ */
(function (global) {
  'use strict';

  function initMainSwipers() {
    TplSwiper.initMainVisual('main-visual', '.main-visual__wrap');
  }

  global.initMainSwipers = initMainSwipers;

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      if (!TplSwiper.instances['main-visual']) initMainSwipers();
    }, 3000);
  });
})(window);

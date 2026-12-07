/* ============================================================
   layout-map.js — 객실 목록 슬라이더 초기화
   index 의 Room Preview 와 **완전히 같은 슬라이더**다(같은 클래스·같은 옵션).
   원본 script.js 도 `.swiper-con-2` 하나로 두 페이지를 함께 잡는다.
   ============================================================ */
(function (global) {
  'use strict';

  function initLayoutMapSwipers() {
    TplSwiper.initRoomPreview('layout-room', '.main-con-2__wrap');
  }

  global.initLayoutMapSwipers = initLayoutMapSwipers;

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      if (!TplSwiper.instances['layout-room']) initLayoutMapSwipers();
    }, 3000);
  });
})(window);

/* ============================================================
   facility.js — 시설 상세 사진 슬라이더 초기화
   객실 상세와 **같은 `.swiper__sub02`** 다. 화살표 색만 `.special_box` 로 갈린다
   (`.special_box .swiper-button-*::after { color:#fbb419 }` — 객실은 `#253b70`).
   ============================================================ */
(function (global) {
  'use strict';

  function initFacilitySwipers() {
    TplSwiper.initSubGallery('facility-gallery', '.sub02-con-2');
  }

  global.initFacilitySwipers = initFacilitySwipers;

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      if (!TplSwiper.instances['facility-gallery']) initFacilitySwipers();
    }, 3000);
  });
})(window);

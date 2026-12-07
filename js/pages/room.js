/* ============================================================
   room.js — 객실 상세 사진 슬라이더 초기화
   ⚠️ 원본 script.js 는 `.swiper__sub02` 로 Swiper 를 **세 번** 만들고 마지막 것만
      산다(js/common.js 상단 표 참고). 그 마지막 설정이 initSubGallery 다.
   ============================================================ */
(function (global) {
  'use strict';

  function initRoomSwipers() {
    TplSwiper.initSubGallery('room-gallery', '.sub02-con-2');
  }

  global.initRoomSwipers = initRoomSwipers;

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      if (!TplSwiper.instances['room-gallery']) initRoomSwipers();
    }, 3000);
  });
})(window);

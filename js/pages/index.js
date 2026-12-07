/* ============================================================
   index.js — 메인 페이지 슬라이더 초기화
   원본 jejusky.kr /js/script.js 의 Swiper 중 index 에서 도는 3개다.

     `.main-visual__wrap`  히어로 (fraction 페이징 + 진행바 + 정지 버튼)
     `.main-con-2__wrap`   객실 미리보기 (1025px 이상 slidesPerView:'auto')
     `.landscape`          외부 전경 (progressbar 페이징, 1025px 이상 2칸)

   ⚠️ 원본의 네 번째 Swiper(`.swiper__sub02`)는 index 마크업에 없다 — 서브 상세용이다.
      원본은 셀렉터가 없어도 `new Swiper` 를 부르는데 Swiper 8 은 조용히 넘어간다.

   매퍼가 슬라이드를 동적으로 만든 뒤 호출되므로 window.initIndexSwipers 로
   내보내고, 매퍼가 없는 상황(데이터 로드 실패)에 대비해 스스로도 한 번 돈다.
   ============================================================ */

(function (global) {
  'use strict';

  function initIndexSwipers() {
    TplSwiper.initMainVisual('main-visual', '.main-visual__wrap');
    TplSwiper.initRoomPreview('index-room', '.main-con-2__wrap');
    TplSwiper.initLandscape('index-landscape', '.landscape');
  }

  global.initIndexSwipers = initIndexSwipers;

  // 매퍼가 돌지 않는 경우(데이터 로드 실패 등)에도 마크업이 있으면 초기화한다
  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      if (!TplSwiper.instances['main-visual']) initIndexSwipers();
    }, 3000);
  });
})(window);

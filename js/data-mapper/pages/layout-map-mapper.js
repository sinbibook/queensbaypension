/* ============================================================
   layout-map-mapper.js — layout-map.html 배선 (원본 room.html 목록)

   | 구간 | 소스 | data-* |
   | --- | --- | --- |
   | 히어로 배경 | `layoutMap.hero.images[0]` → 첫 객실 썸네일 → property 대표 | `data-layout-hero` |
   | 히어로 문구 | `layoutMap.hero.title` (원본 `ROOMS`) | `data-layout-hero-title` |
   | 객실 탭 | `customFields.roomtypes[]` | `data-room-tabs` |
   | 카드 문구 | `layoutMap.about.title` / `.description` | `data-layout-room-title` / `-description` |
   | 카드 | `customFields.roomtypes[]` (공용 렌더러) | `data-layout-room-list` |
   | 배치도 | `layoutMap.about.images[0]` | `data-layout-map-image` / `-link` |

   ⚠️ 카드 마크업은 index 의 Room Preview 와 **완전히 같다** — `renderRoomSlides`
      공용 렌더러 하나를 쓴다.
   ⚠️ `sections[0].enabled` 가 꺼지면 404 로 보낸다. 헤더에서 항목이 사라져
      들어올 경로가 없는데 URL 로 직접 오면 빈 페이지가 되기 때문이다.
      `?from=` 을 남겨야 프리뷰에서 「노출」로 되돌릴 때 not-found.js 가 복귀시킨다.
   ============================================================ */
(function (global) {
  'use strict';

  function LayoutMapMapper() {
    BaseDataMapper.call(this);
  }
  LayoutMapMapper.prototype = Object.create(BaseDataMapper.prototype);
  LayoutMapMapper.prototype.constructor = LayoutMapMapper;

  LayoutMapMapper.prototype.getSection = function () {
    var page = this.getPages().layoutMap;
    return (page && page.sections && page.sections[0]) || {};
  };

  LayoutMapMapper.prototype.mapPage = function () {
    // 판정은 헤더 ROOMS 이동처 · 「미리보기」 숨김과 같은 isLayoutMapEnabled() 를 쓴다.
    if (!this.isLayoutMapEnabled()) {
      window.location.replace('./404.html?from=layout-map');
      return;
    }

    this.applyPropertyCaptions();
    this.mapHero();
    this.mapRooms();
    this.mapLayoutImage();

    if (typeof window.initLayoutMapSwipers === 'function') window.initLayoutMapSwipers();
  };

  /* MAPPER: layoutMap.hero → `.sub-visual.sub02`
     ⚠️ 이 히어로는 **배경 한 장**이다(슬라이더가 아니다). `.sub-visual` 이
        `height:400px` 고정이라 placeholder 도 정상적으로 보인다. */
  LayoutMapMapper.prototype.mapHero = function () {
    var self = this;
    var hero = this.getSection().hero || {};

    var images = this.getSelectedImages(hero.images || []).filter(function (i) {
      return i && i.url;
    });
    var url = images.length ? images[0].url : '';

    if (!url) {
      // 첫 객실 썸네일 → 숙소 대표 사진 순으로 떨어뜨린다.
      var rts = this.getRoomtypes();
      if (rts.length) url = this.getRoomThumbUrl(rts[0]);
    }
    if (!url) {
      var f = this.pickPropertyImage(['thumbnail', 'exterior', 'commonArea']);
      if (f) url = f.url;
    }

    document.querySelectorAll('[data-layout-hero]').forEach(function (el) {
      self.setBackground(el, url, '객실 이미지');
    });
    document.querySelectorAll('[data-layout-hero-title]').forEach(function (el) {
      el.textContent = self.firstText(hero.title, 'ROOMS');
    });
  };

  // MAPPER: roomtypes[] → 탭 + 카드 + 문구
  LayoutMapMapper.prototype.mapRooms = function () {
    var self = this;
    var about = this.getSection().about || {};

    // 목록 페이지라 활성 객실이 없다 — 첫 칸(「룸 미리보기」)에 `.on` 이 붙는다.
    this.renderRoomTabs('[data-room-tabs]', null);
    this.renderRoomSlides('[data-layout-room-list]');

    // 2톤 제목 — 첫 줄 평문 + 나머지 `.bold`
    document.querySelectorAll('[data-layout-room-title]').forEach(function (el) {
      var lines = self.cleanText(about.title).split('\n');
      var head = (lines.shift() || '').trim();
      var tail = lines.join('\n').trim();
      if (!head && !tail) {
        el.innerHTML = '';
      } else if (!tail) {
        el.textContent = head;
      } else {
        el.innerHTML = self.nl2br(head) + ' <span class="bold">' + self.nl2br(tail) + '</span>';
      }
    });
    document.querySelectorAll('[data-layout-room-description]').forEach(function (el) {
      el.innerHTML = self.nl2br(self.cleanText(about.description));
    });
  };

  /* MAPPER: layoutMap.about.images[0] → 배치도
     ⚠️ **그림이 없어도 구간을 숨기지 않는다.** 업주가 백오피스에서 넣을 자리를
        알아야 하므로 placeholder 를 세운다. (객실 상세의 **평면도**는 반대로
        없으면 구간째 숨긴다 — 그쪽은 없는 객실이 흔하다.)
     ⚠️ 원본은 같은 그림을 `<a>` 두 벌로 감싸고 모바일 쪽은 `href="#!"` 라 죽어 있다.
        한 벌로 합쳐 두 화면 모두 원본 이미지를 새 탭으로 연다. */
  LayoutMapMapper.prototype.mapLayoutImage = function () {
    var about = this.getSection().about || {};
    var images = this.getSelectedImages(about.images || []).filter(function (i) {
      return i && i.url;
    });
    var url = images.length ? images[0].url : '';

    document.querySelectorAll('[data-layout-map-image]').forEach(function (img) {
      if (url) {
        ImageHelpers.setImage(img, url, '배치도', function () {
          ImageHelpers.applyPlaceholder(img, '배치도');
        });
      } else {
        ImageHelpers.applyPlaceholder(img, '배치도');
      }
    });
    document.querySelectorAll('[data-layout-map-link]').forEach(function (a) {
      if (url) {
        a.href = url;
      } else {
        // 링크가 없으면 눌러도 아무 일 없게 둔다(원본 모바일과 같은 상태).
        a.removeAttribute('href');
      }
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mapper = new LayoutMapMapper();
    mapper.initialize();
    global.layoutMapMapperInstance = mapper;
  });

  global.LayoutMapMapper = LayoutMapMapper;
})(window);

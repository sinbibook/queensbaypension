/* ============================================================
   directions-mapper.js — directions.html 배선 (원본 traffic.html)

   | 구간 | 소스 | data-* |
   | --- | --- | --- |
   | 히어로 배경 | `directions.hero.images[0]` → property exterior | `data-directions-hero` |
   | 히어로 문구 | `directions.hero.title` (원본 `LOCATION`) | `data-directions-hero-title` |
   | 설명 | `directions.notice.description` 의 첫 문단 | `data-directions-description` |
   | 지도 | `property.latitude` / `longitude` | `#kakao-map` |
   | 주소 | `property.address` → `businessInfo.businessAddress` | `data-directions-address` |
   | 전화 | `property.contactPhone[]` | `data-directions-tel` |

   ⚠️ 제목은 마크업의 `data-property-caption="{name} 오시는 길"` 이 만든다.
      원본은 `{숙소명}오시는 길` 로 띄어쓰기가 없다(오타) — 한 칸 띄웠다.
   ⚠️ **원본 두 사이트 모두 지도가 실제로는 안 보인다.** `.main-con-5.sub05 .map`
      에 `display:none` 이 걸려 있고, 살아 있는 `.main-con-12` 쪽에도 다음 위젯
      실행 스크립트가 사이트별 key 로 박혀 있다. 템플릿은 Kakao SDK 로 그린다.
   ============================================================ */
(function (global) {
  'use strict';

  function DirectionsMapper() {
    BaseDataMapper.call(this);
  }
  DirectionsMapper.prototype = Object.create(BaseDataMapper.prototype);
  DirectionsMapper.prototype.constructor = DirectionsMapper;

  DirectionsMapper.prototype.getSection = function () {
    var page = this.getPages().directions;
    return (page && page.sections && page.sections[0]) || {};
  };

  DirectionsMapper.prototype.mapPage = function () {
    var self = this;
    var section = this.getSection();
    var hero = section.hero || {};
    var notice = section.notice || {};
    var prop = this.getProperty();
    var biz = prop.businessInfo || {};

    this.applyPropertyCaptions();

    var images = this.getSelectedImages(hero.images || []).filter(function (i) {
      return i && i.url;
    });
    var url = images.length ? images[0].url : '';
    if (!url) {
      var f = this.pickPropertyImage(['exterior', 'thumbnail', 'commonArea']);
      if (f) url = f.url;
    }
    document.querySelectorAll('[data-directions-hero]').forEach(function (el) {
      self.setBackground(el, url, '오시는길 이미지');
    });
    document.querySelectorAll('[data-directions-hero-title]').forEach(function (el) {
      el.textContent = self.firstText(hero.title, 'LOCATION');
    });

    /* 설명 — `notice.description` 은 주소 덩어리(`[ 도로명 주소 ] …`)로 올 수 있다.
       주소는 아래 `.label-text` 가 따로 보여 주므로, 주소 머리말로 시작하는 값은
       설명으로 쓰지 않는다(같은 내용이 두 번 뜬다). */
    var desc = this.cleanText(notice.description);
    if (/^\s*\[\s*(도로명|지번)/.test(desc)) desc = '';
    document.querySelectorAll('[data-directions-description]').forEach(function (el) {
      el.innerHTML = self.nl2br(desc);
      el.style.display = desc ? '' : 'none';
    });

    var rows = {
      '[data-directions-address]': this.firstText(prop.address, biz.businessAddress),
      '[data-directions-tel]': this.toPhoneList(prop.contactPhone).join(' | ')
    };
    Object.keys(rows).forEach(function (selector) {
      var value = rows[selector];
      document.querySelectorAll(selector).forEach(function (el) {
        // 값이 없으면 라벨 알약(`Address.` / `Tel.`)만 남으므로 줄째 숨긴다.
        // ⚠️ 감쌀 대상은 `[data-…-wrap]` 속성으로 찾는다 — 푸터와 같은 규약이다.
        //    CSS 클래스(`.label-text`)에 기대면 스킨을 손볼 때 조용히 끊긴다.
        var attr = selector.slice(1, -1) + '-wrap';
        var wrap = el.closest('[' + attr + ']') || el.closest('.label-text') || el;
        if (!value) {
          wrap.style.display = 'none';
          return;
        }
        wrap.style.display = '';
        el.innerHTML = self.nl2br(value);
      });
    });

    this.renderKakaoMap('kakao-map');
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mapper = new DirectionsMapper();
    mapper.initialize();
    global.directionsMapperInstance = mapper;
  });

  global.DirectionsMapper = DirectionsMapper;
})(window);

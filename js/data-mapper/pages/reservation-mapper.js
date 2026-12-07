/* ============================================================
   reservation-mapper.js — reservation.html 배선 (원본 reservation.html)

   | 구간 | 소스 | data-* |
   | --- | --- | --- |
   | 히어로 배경 | `reservation.hero.images[0]` → property 대표 | `data-reservation-hero` |
   | 히어로 문구 | `reservation.hero.title` (원본 `RESERVATION`) | `data-reservation-hero-title` |
   | 큰 제목 | `reservation.about.title` | `data-reservation-title` |
   | 본문 블록 | `about`(이용안내) + `refundSettings.customerRefundNotice`(환불) | `data-reservation-blocks` |
   | 서브 탭 첫 칸 | `property.realtimeBookingId` | `data-booking-wrap` / `-link` |

   ⚠️ **블록이 `hero` + `about` 둘뿐이다.** 원본은 「01. 이용안내 및 공지사항」과
      「02. 환불안내」 두 덩어리인데 둘째를 받을 자리가 없어
      `property.refundSettings.customerRefundNotice` 에서 가져온다.
   ⚠️ 본문은 `<br>` 로 줄이 나뉜 긴 덩어리다. `nl2br` 를 태운다.
   ⚠️ `data-booking-wrap` 은 **푸터의 모바일 예약 알약도 쓰는 속성**이다.
      header-footer-mapper 가 문서 전체를 훑어 함께 처리하므로 여기서는 손대지 않는다.
   ============================================================ */
(function (global) {
  'use strict';

  function ReservationMapper() {
    BaseDataMapper.call(this);
  }
  ReservationMapper.prototype = Object.create(BaseDataMapper.prototype);
  ReservationMapper.prototype.constructor = ReservationMapper;

  ReservationMapper.prototype.getSection = function () {
    var page = this.getPages().reservation;
    return (page && page.sections && page.sections[0]) || {};
  };

  ReservationMapper.prototype.mapPage = function () {
    var self = this;
    var section = this.getSection();
    var hero = section.hero || {};
    var about = section.about || {};
    var prop = this.getProperty();

    this.applyPropertyCaptions();

    // 히어로 — 배경 한 장(`.sub-visual` 400px 고정)
    var images = this.getSelectedImages(hero.images || []).filter(function (i) {
      return i && i.url;
    });
    var url = images.length ? images[0].url : '';
    if (!url) {
      var f = this.pickPropertyImage(['exterior', 'thumbnail', 'commonArea']);
      if (f) url = f.url;
    }
    document.querySelectorAll('[data-reservation-hero]').forEach(function (el) {
      self.setBackground(el, url, '예약안내 이미지');
    });
    document.querySelectorAll('[data-reservation-hero-title]').forEach(function (el) {
      el.textContent = self.firstText(hero.title, 'RESERVATION');
    });

    // 큰 제목(`.main-con-7`) — 원본 값은 「예약안내 및 이용규정」이다.
    // ⚠️ 아래 본문 소제목(「01. 이용안내 및 공지사항」)과 **다른 값**이다. 헷갈리기 쉽다.
    document.querySelectorAll('[data-reservation-title]').forEach(function (el) {
      el.textContent = self.firstText(about.title, '이용안내');
    });

    /* 본문 — `.top`(소제목) + `.bottom`(본문) 짝의 반복.
       ⚠️ 소제목이 비면 `.top` 을 만들지 않는다(빈 띠가 생긴다).
       ⚠️ 본문이 없는 블록은 통째로 건너뛴다. */
    var refund = (prop.refundSettings || {}).customerRefundNotice;
    var blocks = [
      {
        // ⚠️ 소제목은 **원본 고정 문구**다 — 백오피스에 이 자리를 받을 슬롯이 없다.
        title: '01. 이용안내 및 공지사항',
        /* ⚠️ **`property.usageGuide` 가 1순위다** — 이용안내는 홈페이지 문구가 아니라
           **숙소 데이터**이고, KIDS2 · PET · KIDS1 · F · J 가 모두 같은 순서를 쓴다
           (하우스 규약). 다만 그 템플릿들은 `about.description` 을 **부제**로 쓰는데
           이 스킨에는 부제 자리가 없다. 버리지 않고 **마지막 폴백**으로 남긴다. */
        body: self.firstText(
          prop.usageGuide,
          prop.reservationGuide,
          prop.checkInOutInfo,
          about.description
        )
      },
      { title: '02. 환불안내', body: self.cleanText(refund) }
    ];

    document.querySelectorAll('[data-reservation-blocks]').forEach(function (host) {
      host.innerHTML = '';
      blocks.forEach(function (b) {
        if (!b.body) return;
        if (b.title) {
          var top = document.createElement('div');
          top.className = 'top';
          top.textContent = b.title;
          host.appendChild(top);
        }
        var bottom = document.createElement('div');
        bottom.className = 'bottom';
        bottom.innerHTML = self.nl2br(b.body);
        host.appendChild(bottom);
      });
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mapper = new ReservationMapper();
    mapper.initialize();
    global.reservationMapperInstance = mapper;
  });

  global.ReservationMapper = ReservationMapper;
})(window);

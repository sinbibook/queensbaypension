/* ============================================================
   facility-mapper.js — facility.html 배선 (원본 special1~11.html)

   | 구간 | 소스 | data-* |
   | --- | --- | --- |
   | 히어로 배경 | `facility.images[0]` | `data-facility-hero` |
   | 히어로 문구 | `pages.facility[].hero.title` → 고정 `SPECIAL` | `data-facility-hero-title` |
   | 시설 탭 | `property.facilities[]` | `data-facility-tabs` |
   | 사진 슬라이더 | `facility.images` 전부 | `data-facility-slides` |
   | 아이콘 + 번호 + 이름 + 설명 | `facility` | `data-facility-summary` |
   | 사진 그리드 | `facility.images` 앞 2장 | `data-facility-photos` |

   ⚠️ **시설 탭은 「미리보기」 같은 고정 첫 칸이 없다.** 첫 시설이 곧 첫 칸이라
      `base-mapper.renderRoomTabs`(첫 칸을 정적으로 두는 구조)를 쓸 수 없다.
   ⚠️ **`?id=` 가 없거나 못 찾으면 첫 시설로 떨어진다.** 헤더 SPECIAL 대메뉴가
      쿼리 없이 `facility.html` 로 가므로 필수다.
   ⚠️ **`facilities[].nameEn` 은 쓰지 않는다 — 백오피스가 내려주지 않는다.**
      스키마에 슬롯은 있지만 **항상 빈 값으로 온다**(사용자 확인 2026-09-16).
      원본은 히어로에 `Beach` / `Ocean View` 처럼 시설마다 다른 영문명을 쓰지만
      템플릿은 그걸 만들어 줄 수 없다. 다른 서브 페이지(`ROOMS` / `RESERVATION` /
      `LOCATION`)와 같이 **페이지 라벨** 성격으로 두고, 업주가 바꾸고 싶으면
      `pages.facility[].hero.title` 로 덮을 수 있게 남긴다.
   ⚠️ **설명문은 `\n` 으로 줄이 나뉜다.** `textContent` 로 넣으면 줄바꿈이 통째로
      사라져 한 줄로 눌린다. `nl2br` 를 태운다.
   ============================================================ */
(function (global) {
  'use strict';

  var GRID_MAX = 2; // 원본 상세는 사진 2칸 구성이다
  // 4주기 — 아이콘 클래스 접미(`''`=1번째) / 번호 클래스 접미 / 제목 클래스 접미가 짝이다.
  var TONES = ['', '2', '3', '4'];
  var ICONS = [
    './images/common/icon_1.png',
    './images/common/icon_2.png',
    './images/common/icon_3.png',
    './images/common/icon_4.png'
  ];

  function FacilityMapper() {
    BaseDataMapper.call(this);
  }
  FacilityMapper.prototype = Object.create(BaseDataMapper.prototype);
  FacilityMapper.prototype.constructor = FacilityMapper;

  FacilityMapper.prototype.getFacilityId = function () {
    var m = /[?&]id=([^&]+)/.exec(window.location.search);
    return m ? decodeURIComponent(m[1]) : '';
  };

  FacilityMapper.prototype.mapPage = function () {
    var facilities = this.getFacilities();
    this.applyPropertyCaptions();

    if (!facilities.length) {
      // 시설이 하나도 없으면 헤더 SPECIAL 대메뉴도 사라진 상태다. 들어올 이유가 없다.
      window.location.replace('./404.html?from=facility');
      return;
    }

    var id = this.getFacilityId();
    var index = 0;
    facilities.forEach(function (f, i) {
      if (id && String(f.id) === String(id)) index = i;
    });
    var facility = facilities[index];

    this.renderTabs(facilities, facility);
    this.mapHero(facility, index);
    this.mapGallery(facility);
    this.mapSummary(facility, index);

    if (typeof window.initFacilitySwipers === 'function') window.initFacilitySwipers();
  };

  /* 시설 탭 — `ul > li > a` 사이에 `<div class="bullet">` 를 끼운다(원본 그대로).
     ⚠️ `.on` 은 `<li>` 가 아니라 `<a>` 에 붙는다(`.sub-navi a.on{color:#ff7162}`). */
  FacilityMapper.prototype.renderTabs = function (facilities, current) {
    document.querySelectorAll('[data-facility-tabs]').forEach(function (ul) {
      ul.innerHTML = '';
      facilities.forEach(function (f, i) {
        if (i > 0) {
          var bullet = document.createElement('div');
          bullet.className = 'bullet';
          ul.appendChild(bullet);
        }
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = './facility.html?id=' + f.id;
        a.textContent = f.name || '';
        a.title = f.name || '';
        if (f === current) a.classList.add('on');
        li.appendChild(a);
        ul.appendChild(li);
      });
    });
  };

  // 원본이 고른 컷의 마커 사본(special_hero / special_gallery / special_card)은 뺀다 — 그 자리에서만 읽는다.
  FacilityMapper.prototype.images = function (facility) {
    var self = this;
    return this.getSelectedImages((facility && facility.images) || []).filter(function (i) {
      return i && i.url && !self.isMarkedPhoto(i);
    });
  };

  FacilityMapper.prototype.mapHero = function (facility, index) {
    var self = this;
    var images = this.images(facility);
    // 히어로 배경은 원본이 고른 컷(special_hero 마커 사본)이 1순위
    var heroPick = this.pickMarkedPhotos(facility.images, 'special_hero')[0];
    var url = heroPick ? heroPick.url : images.length ? images[0].url : '';

    document.querySelectorAll('[data-facility-hero]').forEach(function (el) {
      self.setBackground(el, url, '시설 이미지');
    });

    /* ⚠️ **`pages.facility[]` 는 `id` 로 찾는다 — 순서로 집으면 안 된다.**
       화면에 세우는 목록은 `getFacilities()` 가 `displayOrder` 로 정렬한 것이고,
       `pages.facility[]` 는 백오피스가 준 순서 그대로다. 둘이 어긋나면
       **다른 시설의 영문명이 붙는다.** (room-mapper 도 같은 이유로 id 매칭이다)
       id 가 없는 예전 데이터를 위해 자리 순서를 폴백으로 남긴다. */
    var pages = this.getPages().facility || [];
    var page = null;
    pages.forEach(function (pg) {
      if (!page && pg && String(pg.id) === String(facility.id)) page = pg;
    });
    if (!page) page = pages[index] || null;
    var hero = (page && page.sections && page.sections[0] && page.sections[0].hero) || {};

    // 페이지 라벨 — GNB 의 `SPECIAL` 과 같은 성격이다(`facilities[].nameEn` 은 안 쓴다).
    document.querySelectorAll('[data-facility-hero-title]').forEach(function (el) {
      el.textContent = self.firstText(hero.title, 'SPECIAL');
    });

    /* ⚠️ **`document.title` 은 건드리지 않는다.** 여기서 시설명을 앞에 붙이려 했었는데
       두 가지가 걸렸다 —
         · 이 매퍼는 `headerFooterLoaded` **전에** 돌아서 그 시점의 `document.title` 이
           비어 있다. 그래서 조건문에 걸려 **한 번도 실행된 적이 없었다.**
         · 살아나더라도 매핑이 두 번 돌기 때문에(`initialize()` + `preview-handler`)
           `키즈 카페 | 키즈 카페 | 숙소명` 처럼 **접두가 겹친다.**
       제목은 헤더 매퍼가 `homepage.seo` 로 일괄 관리한다(다른 상세 페이지도 같다). */
  };

  FacilityMapper.prototype.mapGallery = function (facility) {
    var self = this;
    var images = this.images(facility);

    self.renderBackgroundSlides('[data-facility-slides]', images, '시설 이미지');

    /* 사진 그리드 — 2칸 고정.
       ⚠️ **사진이 없어도 구간을 숨기지 않는다.** 객실 상세와 같은 규약이다 —
          시설에 사진은 반드시 들어가는 자리라 업주가 넣을 곳을 알아야 한다. */
    // 원본이 고른 2칸(special_gallery:N 마커 사본)이 1순위, 없으면 슬라이더 앞 2장
    var picks = this.pickMarkedPhotos(facility.images, 'special_gallery');
    var grid = picks.length ? picks : images;
    var cells = grid.length ? grid.slice(0, GRID_MAX) : new Array(GRID_MAX).fill({ url: '' });
    document.querySelectorAll('[data-facility-photos]').forEach(function (grid) {
      grid.style.display = '';
      self.replaceChildrenIfChanged(grid, function (box) {
        cells.forEach(function (img) {
          var cell = document.createElement('div');
          cell.className = 'img';
          self.setBackground(cell, img.url, '시설 이미지');
          box.appendChild(cell);
        });
      });
    });
  };

  /* 아이콘 + 번호 + 한글명 + 설명.
     ⚠️ 클래스 접미가 **셋 다 같아야 한다** — `.icon2` 안의 번호는 `.num2`,
        제목은 `.title2`. 짝이 어긋나면 색과 배치가 통째로 빠진다. */
  FacilityMapper.prototype.mapSummary = function (facility, index) {
    var self = this;
    var suffix = TONES[index % TONES.length];

    document.querySelectorAll('[data-facility-summary]').forEach(function (host) {
      host.innerHTML = '';

      var icon = document.createElement('div');
      icon.className = 'icon' + suffix;
      /* ⚠️ **`<img>` 가 아니라 마스크다.** `icon_1~4.png` 는 단색 실루엣이라 색이
         그림에 구워져 있다. 그대로 깔면 원 테두리·번호·제목이 `--color-secondary` 를
         따라가도 **가운데 아이콘만 원래 색으로 남는다.** 모양만 마스크로 따고
         색은 CSS(`.sub03-con-1 .ico`)가 토큰으로 칠한다.
         ⚠️ Safari 는 아직 `-webkit-` 접두가 필요하다. */
      var img = document.createElement('span');
      img.className = 'ico';
      var maskUrl = 'url(' + ICONS[index % ICONS.length] + ')';
      img.style.webkitMaskImage = maskUrl;
      img.style.maskImage = maskUrl;
      var num = document.createElement('div');
      num.className = 'num' + suffix;
      // 번호는 목록 순번이다 — 시설 id 가 아니다.
      num.textContent = ('0' + (index + 1)).slice(-2);
      icon.appendChild(img);
      icon.appendChild(num);
      host.appendChild(icon);

      var title = document.createElement('div');
      title.className = 'title' + suffix;
      title.textContent = facility.name || '';
      host.appendChild(title);

      var desc = document.createElement('div');
      desc.className = 'desc';
      // ⚠️ 이용안내(`usageGuide`)가 있으면 설명 아래에 이어 붙인다.
      //    이 스킨에는 이용안내 전용 블록이 없다 — 원본도 두 문단을 한 `.desc` 에 넣는다.
      var body = self.cleanText(facility.description);
      var guide = self.cleanText(facility.usageGuide);
      var text = guide ? (body ? body + '\n\n' + guide : guide) : body;
      desc.innerHTML = self.nl2br(text);
      host.appendChild(desc);
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mapper = new FacilityMapper();
    mapper.initialize();
    global.facilityMapperInstance = mapper;
  });

  global.FacilityMapper = FacilityMapper;
})(window);

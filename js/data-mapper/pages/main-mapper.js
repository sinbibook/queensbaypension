/* ============================================================
   main-mapper.js — main.html 배선 (원본 about.html + view.html 합본)

   | 구간 | 소스 | data-* |
   | --- | --- | --- |
   | 히어로 슬라이더 | `hero.images` **전부** (이 페이지에서 `hero` 는 이것만 쓴다) | `data-main-hero-slides` |
   | 히어로 문구 | 고정 `ABOUT` (마크업 — 원본 about.html 표기) | — |
   | 소개 제목 / 본문 | `about[0].title` / `.description` | `data-main-intro-title` / `-description` |
   | 소개 사진 띠 | `about[0].images[0]` | `data-main-intro-image` |
   | 소개 2열 그리드 | `about[0].images` **2~5번째** | `data-main-about-grids` |
   | Landscape 제목 | `about[1].title` (2톤) | `data-main-landscape-title` |
   | Landscape 사진 | `about[1].images` 앞 4장 | `data-main-landscape-images` |

   ⚠️ **`hero` 블록 하나를 슬라이더와 소개 영역이 같이 쓴다.** 원본도 그렇다 —
      view.html 히어로가 외경 전체를 돌고 about.html 소개 띠가 그중 일부를 다시 쓴다.
      **같은 사진이 두 번 보이는 것은 의도된 동작이다.** (KIDS2 와 같은 규약)
   ⚠️ **서브 히어로 문구는 백오피스 값이 아니다.** `ROOMS` / `RESERVATION` / `LOCATION`
      과 같은 고정 페이지 라벨이라 마크업에 박아 둔다. 그래서 `hero.title` /
      `hero.description` 이 소개 영역 문구로 풀린다. (사용자 판단 2026-09-16)
   ⚠️ **`about[]` 은 자리 순서로 쓴다** — `[0]` 소개 사진 그리드 / `[1]` Landscape.
      두 사진 구간의 마크업이 서로 달라(회색 띠 + 회전 배지 vs 밤하늘 제목 블록)
      같은 한 벌을 반복할 수 없다. 순서를 바꾸면 자리가 바뀐다.
   ⚠️ `about[0]` 구간에는 **글자 자리가 없다** — 제목·본문은 위 소개 영역(`hero`)이 갖는다.
      `about[1]` 은 반대로 `title` 을 쓰고 `description` 자리가 없다.
   ============================================================ */
(function (global) {
  'use strict';

  // `.sub-con-img__wrap` 은 2열 그리드라 장수가 달라져도 깨지지 않는다.
  // 다만 `.icon__wrap` 장식 좌표가 2행 기준이라 원본 구성대로 앞 4장에서 끊는다.
  var GRID_MAX = 4;

  function MainMapper() {
    BaseDataMapper.call(this);
  }
  MainMapper.prototype = Object.create(BaseDataMapper.prototype);
  MainMapper.prototype.constructor = MainMapper;

  MainMapper.prototype.mapPage = function () {
    this.applyPropertyCaptions();
    this.mapHero();
    this.mapIntro();
    this.mapAboutGrids();
    this.mapLandscape();

    if (typeof window.initMainSwipers === 'function') window.initMainSwipers();
  };

  MainMapper.prototype.getSection = function () {
    var page = this.getPages().main;
    return (page && page.sections && page.sections[0]) || {};
  };

  MainMapper.prototype.selected = function (list) {
    return this.getSelectedImages(list || []).filter(function (img) {
      return img && img.url;
    });
  };

  // 2톤 제목 — 첫 줄 평문 + 나머지 `.bold` (index-mapper 와 같은 규칙)
  MainMapper.prototype.twoTone = function (el, value) {
    var lines = this.cleanText(value).split('\n');
    var head = (lines.shift() || '').trim();
    var tail = lines.join('\n').trim();
    if (!head && !tail) {
      el.innerHTML = '';
      return;
    }
    if (!tail) {
      el.textContent = head;
      return;
    }
    el.innerHTML = this.nl2br(head) + ' <span class="bold">' + this.nl2br(tail) + '</span>';
  };

  // `about[]` 은 자리 순서로 쓴다 — [0] 소개 사진 그리드 / [1] Landscape.
  MainMapper.prototype.aboutAt = function (i) {
    var blocks = this.getSection().about;
    if (!Array.isArray(blocks)) blocks = blocks ? [blocks] : [];
    return blocks[i] || {};
  };

  /* MAPPER: hero.images → `.main-visual__wrap` (서브 히어로 슬라이더)
     ⚠️ 슬라이드는 배경 그 자체다(`<img>` 가 아니다).
     ⚠️ 문구는 마크업의 고정 `ABOUT` 이다 — 여기서 건드리지 않는다.
     ⚠️ 폴백은 hero.images → property exterior → thumbnail 이다. */
  MainMapper.prototype.heroImages = function () {
    var images = this.selected((this.getSection().hero || {}).images);
    if (!images.length) {
      images = this.getPropertyImagesByCategory('exterior').filter(function (img) {
        return img && img.url;
      });
    }
    if (!images.length) {
      var f = this.pickPropertyImage(['thumbnail', 'commonArea']);
      if (f) images = [f];
    }
    return images;
  };

  MainMapper.prototype.mapHero = function () {
    this.renderBackgroundSlides('[data-main-hero-slides]', this.heroImages(), '소개 이미지');
  };

  /* MAPPER: about[0] → 소개 영역 (`.main-con-1.sub01` 의 띠 + 제목 + 본문)
     ⚠️ 사진은 `.img` **안쪽 `<div>`** 의 배경이다
        (`.main-con-1 .img div { width/height: inherit }`). 바깥 `.img` 는 `height:320px`
        고정이라 안쪽에 넣어야 비율이 맞는다.
     ⚠️ 사진이 없으면 `.sub01-con-1__wrap` 째 숨긴다 — 회색 띠와 회전 배지만 남는다.
        (위쪽 사진 띠에는 placeholder 를 세운다. 업주가 넣을 자리를 알아야 한다.) */
  MainMapper.prototype.mapIntro = function () {
    var self = this;
    var block = this.aboutAt(0);
    var images = this.selected(block.images);

    document.querySelectorAll('[data-main-intro-image]').forEach(function (el) {
      self.setBackground(el, images.length ? images[0].url : '', '소개 이미지');
    });
    document.querySelectorAll('[data-main-intro-title]').forEach(function (el) {
      self.twoTone(el, block.title);
    });
    document.querySelectorAll('[data-main-intro-description]').forEach(function (el) {
      el.innerHTML = self.nl2br(self.cleanText(block.description));
    });
  };

  /* 2열 사진 그리드 한 벌을 만든다.
     ⚠️ `.img` 는 `height:364px` 고정이고 사진은 **배경**이다(`<img>` 가 아니다). */
  MainMapper.prototype.buildGrid = function (images, decorate) {
    var self = this;
    var grid = document.createElement('div');
    grid.className = 'main-con sub-con-img__wrap';

    images.slice(0, GRID_MAX).forEach(function (img) {
      var cell = document.createElement('div');
      cell.className = 'img';
      self.setBackground(cell, img.url, '소개 이미지');
      grid.appendChild(cell);
    });

    if (decorate) {
      var wrap = document.createElement('div');
      wrap.className = 'icon__wrap';
      ['icon_house', 'icon_car', 'icon_roket'].forEach(function (n) {
        var i = document.createElement('img');
        i.src = './images/common/' + n + '.png';
        i.alt = '';
        wrap.appendChild(i);
      });
      grid.appendChild(wrap);
    }
    return grid;
  };

  /* MAPPER: about[0].images 2~5번째 → 소개 사진 그리드 (`.sub01-con-1__wrap`)
     회색 띠 + 회전 배지(`::after`) + 2열 사진 그리드.

     ⚠️ **첫 장은 위 사진 띠가 가져가고 그리드는 2번째부터 쓴다.** 그래서 사진 5장이
        「띠 1 + 그리드 4」로 정확히 떨어진다 — 버려지는 장도, 겹치는 장도 없다.
        원본 about.html 은 띠와 그리드 첫 칸에 똑같이 `main/1.webp` 를 쓰지만(겹침),
        백오피스에서는 「5장 넣었는데 한 장은 두 번 나오고 한 장은 안 나온다」가 되어
        계약이 헷갈린다. (사용자 판단 2026-09-16)
     ⚠️ **글자 자리가 없는 구간이다** — `about[0].title` / `.description` 은 위 소개
        영역이 쓴다.
     ⚠️ 그리드에 쓸 사진(2번째부터)이 없으면 띠째 만들지 않는다. 회색 띠와 회전 배지만
        덩그러니 남기 때문이다. */
  MainMapper.prototype.mapAboutGrids = function () {
    var self = this;
    var images = this.selected(this.aboutAt(0).images).slice(1);

    document.querySelectorAll('[data-main-about-grids]').forEach(function (host) {
      host.innerHTML = '';
      if (!images.length) return;
      var band = document.createElement('div');
      band.className = 'sub01-con-1__wrap';
      band.appendChild(self.buildGrid(images, false));
      host.appendChild(band);
    });
  };

  /* MAPPER: about[1] → Landscape (제목 + 2열 사진 그리드)
     ⚠️ 사진이 한 장도 없으면 제목 블록까지 함께 숨긴다 — 제목만 뜬 빈 띠가 된다.
     ⚠️ 장식(`.icon__wrap`)은 마크업에 정적으로 있다. 사진 칸만 갈아 끼운다. */
  MainMapper.prototype.mapLandscape = function () {
    var self = this;
    var block = this.aboutAt(1);
    var images = this.selected(block.images);

    document.querySelectorAll('[data-main-landscape-section]').forEach(function (el) {
      el.style.display = images.length ? '' : 'none';
    });
    document.querySelectorAll('[data-main-landscape-title]').forEach(function (el) {
      self.twoTone(el, block.title);
    });

    document.querySelectorAll('[data-main-landscape-images]').forEach(function (grid) {
      if (!images.length) {
        grid.style.display = 'none';
        return;
      }
      grid.style.display = '';
      grid.querySelectorAll('.img').forEach(function (el) {
        el.remove();
      });
      var deco = grid.querySelector('.icon__wrap');
      images.slice(0, GRID_MAX).forEach(function (img) {
        var cell = document.createElement('div');
        cell.className = 'img';
        self.setBackground(cell, img.url, '외부 전경');
        grid.insertBefore(cell, deco);
      });
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mapper = new MainMapper();
    mapper.initialize();
    global.mainMapperInstance = mapper;
  });

  global.MainMapper = MainMapper;
})(window);

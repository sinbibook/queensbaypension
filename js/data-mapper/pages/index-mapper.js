/* ============================================================
   index-mapper.js — index.html 배선
   원본 jejusky.kr /index.html (대조 queensbaypension.com)

   ── 섹션 배정 ─────────────────────────────────────────────
   `pages.index.sections[0]` 의 블록 5개를 원본 섹션에 붙인다.

     signature → .vimeoWrap           히어로 **위** 인트로 영상 밴드
                                      (mediaType==='video' 일 때만 — F / KIDS1 과 같은 규약)
     hero      → .main-visual__wrap   히어로 슬라이더 + 정중앙 영문 제목/한 줄 설명
     essence   → .main-con-1          About Pension (사진 띠 + 2톤 제목 + 본문)
     gallery   → .main-con-4          Landscape (2톤 제목 + 슬라이더)
     closing   → .main-con-3          Special Point (2톤 제목, 카드는 facilities[])

   ⚠️ **원본 섹션은 6개인데 블록은 5개다.** 문구를 받을 블록이 없는 두 곳은
      원본 문구 자체가 「고정 문구 + 숙소명」 형태라 `data-property-caption` 으로
      마크업에서 유도한다(KIDS1 과 같은 규약).
        `.main-con-2`  `우리 아이와 함께 머물 공간` / `{숙소명}의 객실을 소개합니다.`
        `.main-con-5`  `{숙소명} 오시는 길`
      `.main-con-5` 의 주소·전화는 `property` 에서 온다.

   ⚠️ 객실/시설 카드는 블록의 `images` 가 아니라 `customFields.roomtypes[]` /
      `property.facilities[]` 에서 온다. 헤더 서브메뉴·상세 페이지와 같은 소스·순서여야 한다.

   ⚠️ **KIDS2 와 달리 히어로에 문구 자리가 있다.** `hero.title` / `hero.description`
      을 실제로 쓴다(`.main-visual .inner`).
   ============================================================ */
(function (global) {
  'use strict';

  // Special Point 는 4칸 고정이고 색·아이콘이 함께 4주기로 돈다.
  // ⚠️ 백오피스에 **시설별 아이콘 슬롯이 없다.** 시설마다 다른 그림을 낼 수 없어
  //    원본 index 도 icon_1~4 를 그대로 돌려 쓴다(sky 는 시설이 11개인데도 그렇다).
  var SPECIAL_MAX = 4;
  var SPECIAL_TONES = ['yellow', 'orange', 'skyblue', 'deppblue'];
  var SPECIAL_ICONS = [
    './images/common/icon_1.png',
    './images/common/icon_2.png',
    './images/common/icon_3.png',
    './images/common/icon_4.png'
  ];

  function IndexMapper() {
    BaseDataMapper.call(this);
  }
  IndexMapper.prototype = Object.create(BaseDataMapper.prototype);
  IndexMapper.prototype.constructor = IndexMapper;

  IndexMapper.prototype.mapPage = function () {
    this.applyPropertyCaptions();
    this.mapIntroVideo();
    this.mapHero();
    this.mapAbout();
    this.mapRooms();
    this.mapSpecial();
    this.mapLandscape();
    this.mapContact();

    if (typeof window.initIndexSwipers === 'function') window.initIndexSwipers();
  };

  IndexMapper.prototype.getSection = function () {
    var page = this.getPages().index;
    return (page && page.sections && page.sections[0]) || {};
  };

  // 블록의 isSelected 이미지 목록 (url 이 빈 항목은 걸러낸다)
  IndexMapper.prototype.blockImages = function (key) {
    var block = this.getSection()[key] || {};
    return this.getSelectedImages(block.images || []).filter(function (img) {
      return img && img.url;
    });
  };

  /* 2톤 제목 — `앞부분 평문` + `<span class="bold">강조</span>`.
     백오피스는 줄바꿈이 섞인 한 덩어리 문자열로 내려주므로 **첫 줄은 평문,
     나머지 줄은 `.bold`** 로 나눈다. 한 줄뿐이면 `.bold` 를 만들지 않는다.

     ⚠️ 원본은 `<br>` 없이 한 줄에 두 톤을 쓴다(`우리 가족만을 위한 특별한 여행`).
        `.bold` 가 인라인 `<span>` 이라 줄바꿈 없이 이어 붙어도 원본과 같게 보인다.
     ⚠️ 값이 없으면 슬롯을 비워 둔다 — 섹션째 숨기지 않는다. 배지와 본문이 남아야
        업주가 「여기 제목이 들어간다」를 알 수 있다. */
  IndexMapper.prototype.setTwoToneTitle = function (selector, value) {
    var self = this;
    var lines = this.cleanText(value).split('\n');
    var head = (lines.shift() || '').trim();
    var tail = lines.join('\n').trim();

    document.querySelectorAll(selector).forEach(function (el) {
      if (!head && !tail) {
        el.innerHTML = '';
        return;
      }
      if (!tail) {
        el.textContent = head;
        return;
      }
      el.innerHTML = self.nl2br(head) + ' <span class="bold">' + self.nl2br(tail) + '</span>';
    });
  };

  IndexMapper.prototype.setText = function (selector, value, asHtml) {
    var self = this;
    var v = this.cleanText(value);
    document.querySelectorAll(selector).forEach(function (el) {
      if (asHtml) el.innerHTML = self.nl2br(v);
      else el.textContent = v;
    });
  };

  /* MAPPER: signature → `.vimeoWrap` (히어로 **위** 인트로 영상 밴드)

     ⚠️ **`mediaType` 은 image/video 택일이라 게이트로 쓴다**(참고값이 아니다).
        `'video'` 가 아니면 `videos[]` 에 값이 남아 있어도 노출하지 않는다.
     ⚠️ 영상이 없으면 `.vimeoWrap` 째 숨긴다. `<video>` 만 비워 두면 브라우저가
        빈 플레이어(컨트롤 바)를 그려 히어로 위에 검은 띠가 남는다
        — `.vimeoWrap` 에는 CSS 규칙이 하나도 없어 크기를 잡아 줄 것도 없다.
     ⚠️ 대조 원본 queensbaypension 에는 이 밴드가 아예 없다. 영상 없는 숙소가
        정상 상태이므로 **기본은 숨김**이다. */
  IndexMapper.prototype.mapIntroVideo = function () {
    var signature = this.getSection().signature || {};
    var url =
      signature.mediaType === 'video' ? this.getFirstSelectedImage(signature.videos || []) : '';

    document.querySelectorAll('[data-index-hero-video-wrap]').forEach(function (wrap) {
      wrap.style.display = url ? '' : 'none';
    });
    document.querySelectorAll('[data-index-hero-video]').forEach(function (video) {
      if (url) {
        video.src = url;
      } else {
        video.removeAttribute('src');
      }
    });
  };

  /* MAPPER: hero → `.main-visual__wrap`

     ⚠️ 슬라이드는 `<img>` 가 아니라 **배경 그 자체**다(`.main-visual .swiper-slide`).
     ⚠️ 사진 폴백은 hero.images → property.thumbnail/exterior 순이다.
        업주가 백오피스 hero 슬롯으로 직접 고를 수 있어야 하므로 hero 가 1순위.
     ⚠️ 제목은 **영문 40px 900** 자리다(`SKY KIDS PENSION`). 비면 영문 숙소명 →
        한글 숙소명으로 떨어뜨린다. */
  IndexMapper.prototype.mapHero = function () {
    var hero = this.getSection().hero || {};

    var images = this.blockImages('hero');
    if (!images.length) {
      var fallback = this.pickPropertyImage(['thumbnail', 'exterior', 'commonArea']);
      if (fallback) images = [fallback];
    }

    this.renderBackgroundSlides('[data-index-hero-slides]', images, '메인 이미지');

    this.setText(
      '[data-index-hero-title]',
      this.firstText(hero.title, this.getPropertyNameEn(), this.getPropertyName())
    );
    this.setText('[data-index-hero-description]', hero.description, true);
  };

  /* MAPPER: essence → `.main-con-1` (About Pension)
     ⚠️ 사진은 `.img` 안쪽 `<div>` 의 배경이다(`.main-con-1 .img div{width/height:inherit}`).
        바깥 `.img` 는 `height:320px` 고정이라 안쪽에 넣어야 비율이 맞는다. */
  IndexMapper.prototype.mapAbout = function () {
    var self = this;
    var essence = this.getSection().essence || {};

    var images = this.blockImages('essence');
    var url = images.length
      ? images[0].url
      : (function () {
          var f = self.pickPropertyImage(['exterior', 'thumbnail', 'commonArea']);
          return f ? f.url : '';
        })();

    document.querySelectorAll('[data-index-about-image]').forEach(function (el) {
      self.setBackground(el, url, '소개 이미지');
    });

    this.setTwoToneTitle('[data-index-about-title]', essence.title);
    this.setText('[data-index-about-description]', essence.description, true);
  };

  // MAPPER: customFields.roomtypes[] → `.swiper-con-2` 카드
  IndexMapper.prototype.mapRooms = function () {
    this.renderRoomSlides('[data-index-room-list]');
  };

  /* MAPPER: closing(제목) + property.facilities[] → `.main-con-3`

     ⚠️ **4칸 고정이다.** `.item__wrap` 이 `display:flex` 라 칸이 늘면 폭이 그만큼
        쪼그라든다. 원본 sky 는 시설이 11개인데 5~8번째를 주석 처리해 4개만 낸다.
     ⚠️ 시설이 하나도 없으면 섹션째 숨긴다 — 배지와 제목만 뜬 빈 띠가 된다
        (헤더 SPECIAL 대메뉴도 같은 조건으로 사라진다). */
  //
  // ⚠️ 4칸은 **원본이 고른 시설**이다 — 메뉴 앞 4개가 아닐 수 있다(seychelles 4번째 = 메뉴 5번째).
  //    크롤러가 그 시설 사진 사본에 `special_card:N`(N = 칸) 마커를 남긴다 → 마커가 있는 시설을 N 순으로.
  //    마커가 하나도 없으면(업주 직접 입력) 종전대로 displayOrder 앞 4개.
  //    마커 시설이 4개 미만이면 빈 칸을 displayOrder 순 나머지 시설로 채운다.
  IndexMapper.prototype.mapSpecial = function () {
    var self = this;
    var closing = this.getSection().closing || {};
    var all = this.getFacilities();
    var slotOf = function (f) {
      var card = self.pickMarkedPhotos(f.images, 'special_card')[0];
      return card ? self.getPhotoMark(card, 'special_card')[1] : -1;
    };
    var picked = all
      .filter(function (f) {
        return slotOf(f) >= 0;
      })
      .sort(function (a, b) {
        return slotOf(a) - slotOf(b);
      });
    // 마커 시설이 4개가 안 되면(직원이 백오피스에서 카드 시설을 지운 경우 — jejusky 2026-12-01
    // 펜션 앞 바다 · 키즈카페 삭제 → 2칸만 남음) 나머지 칸은 displayOrder 순 다른 시설로 채운다.
    var rest = all.filter(function (f) {
      return picked.indexOf(f) === -1;
    });
    var facilities = picked.concat(rest).slice(0, SPECIAL_MAX);

    document.querySelectorAll('.main-con-3').forEach(function (section) {
      section.style.display = facilities.length ? '' : 'none';
    });
    this.setTwoToneTitle('[data-index-special-title]', closing.title);
    if (!facilities.length) return;

    document.querySelectorAll('[data-index-special-list]').forEach(function (wrap) {
      wrap.innerHTML = '';
      facilities.forEach(function (f, i) {
        var item = document.createElement('div');
        item.className = 'item ' + SPECIAL_TONES[i % SPECIAL_TONES.length];

        var icon = document.createElement('div');
        icon.className = 'icon';
        var img = document.createElement('img');
        img.src = SPECIAL_ICONS[i % SPECIAL_ICONS.length];
        img.alt = '';
        var num = document.createElement('div');
        num.className = 'num';
        // 번호는 01 부터의 **순번**이다 — 시설 id 가 아니다.
        num.textContent = ('0' + (i + 1)).slice(-2);
        icon.appendChild(img);
        icon.appendChild(num);

        var title = document.createElement('div');
        title.className = 'item__title';
        title.textContent = f.name || '';

        var desc = document.createElement('div');
        desc.className = 'item__desc';
        // ⚠️ 카드 설명은 **줄바꿈을 공백으로 편다.** `facilities[].description` 은
        //    상세 페이지용 여러 줄 본문인데, 원본 index 카드는 한 줄짜리 짧은 태그라인을
        //    따로 갖고 있다(`펜션 앞에서 만끽하는 아름다운 바다`). 백오피스에 그 짧은
        //    문구를 받을 별도 슬롯이 없으므로 같은 값을 쓰되, 카드가 세로로 늘어나
        //    4칸 높이가 들쭉날쭉해지지 않도록 CSS 에서 2줄로 자른다
        //    (`.main-con-3 .item__desc` 의 line-clamp — 템플릿 추가분).
        desc.textContent = String(f.description || '').replace(/\s*\n\s*/g, ' ');

        var link = document.createElement('a');
        link.className = 'link';
        link.href = './facility.html?id=' + f.id;
        link.title = f.name || '';

        item.appendChild(link);
        item.appendChild(icon);
        item.appendChild(title);
        item.appendChild(desc);
        wrap.appendChild(item);
      });
    });
  };

  /* MAPPER: gallery → `.main-con-4` (Landscape)
     ⚠️ 사진이 한 장도 없으면 섹션째 숨긴다. `.landscape` 가 `position:absolute` 라
        빈 채로 두면 `.main-con-4__wrap` 의 330px 짜리 패딩만 남아 거대한 빈 띠가 된다. */
  IndexMapper.prototype.mapLandscape = function () {
    var gallery = this.getSection().gallery || {};

    var images = this.blockImages('gallery');
    if (!images.length) {
      images = this.getPropertyImagesByCategory('exterior').filter(function (img) {
        return img && img.url;
      });
    }

    document.querySelectorAll('.main-con-4__wrap').forEach(function (section) {
      section.style.display = images.length ? '' : 'none';
    });
    if (!images.length) return;

    this.setTwoToneTitle('[data-index-landscape-title]', gallery.title);

    this.renderBackgroundSlides('[data-index-landscape-slides]', images, '외부 전경');
  };

  /* MAPPER: property → `.main-con-5` (Contact us)
     제목은 마크업의 `data-property-caption` 이 만든다. 여기서는 주소 · 전화 · 지도만.
     ⚠️ 값이 없는 줄은 `.label-text` 째 숨긴다 — 라벨 알약(`Address.` / `Tel.`)만
        덩그러니 남는다. */
  IndexMapper.prototype.mapContact = function () {
    var prop = this.getProperty();
    var biz = prop.businessInfo || {};

    var rows = {
      '[data-index-address]': this.firstText(prop.address, biz.businessAddress),
      '[data-index-tel]': this.toPhoneList(prop.contactPhone).join(' | ')
    };
    Object.keys(rows).forEach(function (selector) {
      var value = rows[selector];
      document.querySelectorAll(selector).forEach(function (el) {
        // ⚠️ 감쌀 대상은 `[data-…-wrap]` 속성으로 찾는다 — 푸터와 같은 규약이다.
        //    CSS 클래스(`.label-text`)에 기대면 스킨을 손볼 때 조용히 끊긴다.
        var attr = selector.slice(1, -1) + '-wrap';
        var wrap = el.closest('[' + attr + ']') || el.closest('.label-text') || el;
        if (!value) {
          wrap.style.display = 'none';
          return;
        }
        wrap.style.display = '';
        el.textContent = value;
      });
    });

    this.renderKakaoMap('kakao-map');
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mapper = new IndexMapper();
    mapper.initialize();
    global.indexMapperInstance = mapper;
  });

  global.IndexMapper = IndexMapper;
})(window);

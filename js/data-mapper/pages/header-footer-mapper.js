/* ============================================================
   header-footer-mapper.js — common/header.html · common/footer.html 배선
   원본 jejusky.kr (대조 queensbaypension.com)

   ⚠️ **PC 와 모바일이 같은 `data-*` 를 쓴다.** 매퍼가 `querySelectorAll` 로 돌므로
      접미 변형이 필요 없다. 로고 슬롯도 헤더 2곳(`.hd_cont` / `.aisde_inner`) +
      푸터 1곳으로 **3개**다.

   ⚠️ **로고는 한 장이다.** KIDS2 처럼 밝기 다른 2장을 겹쳐 두고 헤더 상태로
      바꿔 끼는 구조가 아니다 — 백오피스 로고 슬롯 1개와 그대로 맞는다.

   ⚠️ **`data-consult` 루트 속성을 쓰지 않는다.** KIDS2 는 상담하기 유무에 따라
      예약 버튼의 `bottom` 이 밀려서 상태를 루트에 찍어야 했는데, 이 스킨은
      모바일에서 예약(`bottom:20px`, 75px)과 상담(`bottom:125px`)이 겹치지 않고
      PC 에서는 예약이 `.for_m` 으로 숨으므로 서로 간섭하지 않는다.
   ============================================================ */
(function (global) {
  'use strict';

  var YBS_BASE_URL = 'https://www.yapen.co.kr/external?ypIdx=';
  // 상담하기 — 뒤에 property.tripPropertyId 가 붙는다
  var CONSULT_BASE_URL = 'https://www.bookingplay.co.kr/api/cti_eicn/kakao_happy_talk?tid=';

  // 파트너 타입 — 원천은 백오피스 DB `public.contract_info.partner_type` 이고
  // BFF 가 코드 문자열을 그대로 내려준다. **분기는 템플릿이 한다**(PC/모바일은 템플릿만 안다).
  //
  //   distributor_a  총판A     PC 상담하기        / 모바일 상담하기 + 예약하기
  //   distributor_b  총판B     PC 없음            / 모바일 예약하기
  //   sales_agency   판매대행  PC 없음            / 모바일 예약하기
  //
  // ⚠️ 예약하기는 **파트너 타입과 무관**하다 — 세 타입 모두 모바일에서만 뜬다.
  //    그건 `.ft_btn_reserve.for_m` 의 미디어쿼리가 이미 하고 있어 손대지 않는다.
  var CONSULT_PARTNER_TYPES = ['distributor_a'];

  // URL 쿼리에 그대로 붙는 식별자라 토큰 형태만 통과시킨다.
  // ⚠️ `if (!id)` 만으로는 못 막는다 — "YBS ID" 같은 백오피스 안내 문구도 truthy 라
  //    `?ypIdx=YBS ID` 같은 깨진 링크가 만들어진다.
  function idToken(v) {
    var raw = v === undefined || v === null ? '' : String(v).trim();
    return /^[A-Za-z0-9_-]+$/.test(raw) ? raw : '';
  }

  // 백오피스가 전달한 실시간 달력 링크가 http(s) URL일 때만 푸터에 노출한다.
  function mapFooterCalendar(data) {
    var homepageFields = data && data.homepage && data.homepage.customFields;
    var fields = homepageFields || (data && data.customFields) || {};
    var raw = fields.footer && fields.footer.calendarUrl;
    var value = typeof raw === 'string' ? raw.trim() : '';
    var valid = false;
    if (/^https?:\/\//i.test(value)) {
      try {
        var parsed = new URL(value);
        valid = (parsed.protocol === 'http:' || parsed.protocol === 'https:') && !!parsed.hostname;
      } catch (error) {
        valid = false;
      }
    }
    document.querySelectorAll('[data-calendar-wrap]').forEach(function (el) {
      el.style.display = valid ? '' : 'none';
    });
    document.querySelectorAll('[data-calendar-link]').forEach(function (el) {
      if (valid) el.setAttribute('href', value);
      else el.removeAttribute('href');
    });
  }

  function HeaderFooterMapper() {
    BaseDataMapper.call(this);
  }
  HeaderFooterMapper.prototype = Object.create(BaseDataMapper.prototype);
  HeaderFooterMapper.prototype.constructor = HeaderFooterMapper;

  HeaderFooterMapper.prototype.mapPage = function () {
    this.mapPropertyNames();
    this.mapFavicon();
    this.mapBookingLinks();
    this.mapYbs();
    this.mapConsult();
    this.mapSocialLinks();
    this.mapRoomMenu();
    this.mapSpecialMenu();
    this.mapPageToggles();
    this.mapFooter();
    mapFooterCalendar(this.data);
    // SEO: homepage.seo → title + description/keywords + 네이버/구글 사이트 인증 (전 페이지 공통)
    this.updateMetaTags();
  };

  // 페이지 enabled 여부 (sections[0].enabled === false 이면 비활성)
  HeaderFooterMapper.prototype.isPageEnabled = function (pageKey) {
    var page = this.getPages()[pageKey];
    var section = page && page.sections && page.sections[0];
    return !(section && section.enabled === false);
  };

  /* 로고 이미지 / 텍스트 폴백 — 템플릿에 고정 로고 파일을 두지 않는다.
       homepage.images[0].logo[isSelected] → (URL 이 죽었을 때) 숙소명 텍스트 → placeholder

     슬롯은 3곳이다.
       `.header .hd_cont .logo`    PC 헤더 (float:left, 240px)
       `.header .aisde_inner .logo` 모바일 헤더 (float:left, 163px)
       `.footer .logo`             푸터 첫 칸 (Recipekorea / #999)

     ⚠️ 헤더의 텍스트 슬롯은 `.logo_text`, 푸터는 `.en` 이다 — 푸터 쪽은
        `[data-footer-property-name]` 도 함께 달고 있어 `mapFooter` 가 값을 넣는다.
        여기서는 **표시 여부만** 정한다(값을 두 번 쓰면 서로 덮는다).
     ⚠️ 로고 슬롯이 비면 placeholder 를 먼저 세운다 — 업주가 「여기가 로고 자리」임을
        알아야 하기 때문이다. 텍스트 폴백은 **URL 이 있는데 죽었을 때**만 쓴다. */
  HeaderFooterMapper.prototype.applyLogo = function (host, logoUrl, name, nameEn) {
    if (!host) return;
    var img = host.querySelector('[data-logo-image]');
    if (!img) return;
    var textEl = host.querySelector('.logo_text, .en');

    var showText = function (visible) {
      if (textEl) textEl.style.display = visible ? '' : 'none';
    };

    if (logoUrl) {
      ImageHelpers.setImage(img, logoUrl, name || nameEn || 'logo', function () {
        img.style.display = 'none';
        img.removeAttribute('src');
        // 푸터 `.en` 은 mapFooter 가 한글 숙소명을 이미 넣어 둔다. 헤더 `.logo_text` 만 채운다.
        if (textEl && textEl.classList.contains('logo_text')) {
          textEl.textContent = nameEn || name;
        }
        showText(!!(name || nameEn));
      });
      img.style.display = '';
      showText(false);
      return;
    }

    // ⚠️ 로고 슬롯 높이가 작아(모바일 헤더 기준) 기본 비율이면 안내 글씨가 뭉개진다.
    //    캔버스를 로고 비율(2:1)로 잡고 글자 비율을 키운다.
    ImageHelpers.applyPlaceholder(img, '로고', { w: 240, h: 120, fontRatio: 0.26 });
    img.style.display = '';
    showText(false);
  };

  // MAPPER: homepage.images[0].logo / property name → 헤더·푸터 로고
  HeaderFooterMapper.prototype.mapPropertyNames = function () {
    var self = this;
    var nameEn = this.getPropertyNameEn();
    var name = this.getPropertyName();
    var logoUrl = this.getLogo();

    document.querySelectorAll('[data-property-name-en]').forEach(function (el) {
      // 로고 슬롯의 텍스트는 applyLogo 가 값·표시 여부를 함께 정한다
      if (el.classList.contains('logo_text')) return;
      el.textContent = nameEn;
    });
    // ⚠️ `data-property-name`(한글 숙소명 슬롯)은 이 스킨 마크업에 **없다.**
    //    KIDS2 는 로고 밑에 부제로 깔았는데 이 스킨 로고에는 그 자리가 없다.
    //    푸터 숙소명은 `data-footer-property-name` 이 따로 받는다.

    document.querySelectorAll('.header .logo, .footer .logo').forEach(function (host) {
      self.applyLogo(host, logoUrl, name, nameEn);
    });
  };

  // MAPPER: favicon ← homepage.images[0].logo[isSelected].url
  HeaderFooterMapper.prototype.mapFavicon = function () {
    var logoUrl = this.getLogo();
    if (!logoUrl) return;
    var link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = logoUrl;
  };

  /* MAPPER: property.realtimeBookingId → [data-booking-link] / [data-booking-wrap]
     ⚠️ 예약 URL 이 없으면 **감싸는 요소째 숨긴다.** 이 스킨의 예약 진입점은
        PC 헤더 우상단 `.reservation`(120px 배경 배지) · 모바일 헤더 `.btn_menu_reser` ·
        모바일 고정 알약 `.ft_btn_reserve` 로 전부 **덩치가 큰 버튼**이라,
        링크만 죽이면 눌리지 않는 큰 버튼이 그대로 남는다.
     ⚠️ `getBookingUrl()` 은 값이 없을 때 빈 문자열이 아니라 `'#!'` 를 돌려준다.
        truthy 라 `if (url)` 만으로는 걸러지지 않는다. */
  HeaderFooterMapper.prototype.mapBookingLinks = function () {
    var bookingUrl = this.getBookingUrl();
    var ok = Boolean(bookingUrl) && bookingUrl !== '#!';

    document.querySelectorAll('[data-booking-link]').forEach(function (el) {
      if (ok) {
        el.href = bookingUrl;
        el.setAttribute('target', '_blank');
      }
    });
    document.querySelectorAll('[data-booking-wrap]').forEach(function (el) {
      el.style.display = ok ? '' : 'none';
    });
    // PC 소셜 버튼(`.hd_social`)이 예약 배지 왼쪽에 붙어 있다 — 배지가 숨으면 오른쪽 끝으로 당긴다.
    document.documentElement.setAttribute('data-booking', ok ? 'on' : 'off');
  };

  // 소셜 링크 플랫폼 — [data-homepage-socialLinks-{platform}] 와 1:1.
  // 헤더 네이버 버튼은 blog 칸을 쓴다(어드민에서 네이버 플레이스 주소를 blog 에 입력).
  var SOCIAL_PLATFORMS = ['facebook', 'instagram', 'blog', 'youtube'];

  /* MAPPER: homepage.socialLinks.{platform} → [data-homepage-socialLinks-{platform}] (href, 없으면 숨김)
     헤더 PC(`.hd_social`, 예약 배지 왼쪽) · 모바일(`.aisde_inner .m_social`, 햄버거 왼쪽) 두 벌이
     같은 data-* 를 쓴다. 마크업 기본 상태가 숨김(깜빡임 방지)이라 값이 있을 때만 노출한다.
     `null`·빈 문자열·공백·키 없음 → 숨김. facebook / youtube 는 마크업이 없어 매칭 요소가 0개다.

     ⚠️ 헤더에 버튼이 하나라도 보이면 루트에 `data-social="on"`, 아니면 `"off"` 를 찍는다.
        PC 1025~1491px 에서 메뉴 여백을 줄여 LOCATION 과 아이콘이 겹치지 않게 하는 CSS 의 기준이다
        (`:has()` 대신 — 일부 브라우저에서 스타일 미반영). */
  HeaderFooterMapper.prototype.mapSocialLinks = function () {
    var socialLinks = this.getHomepage().socialLinks || {};
    var headerOn = false;
    SOCIAL_PLATFORMS.forEach(function (platform) {
      var raw = socialLinks[platform];
      var url = raw === undefined || raw === null ? '' : String(raw).trim();
      document
        .querySelectorAll('[data-homepage-socialLinks-' + platform + ']')
        .forEach(function (el) {
          if (!url) {
            el.style.display = 'none';
            el.setAttribute('href', '#!');
            return;
          }
          el.setAttribute('href', url);
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener');
          el.style.display = '';
          if (el.closest('.header')) headerOn = true;
        });
    });
    document.documentElement.setAttribute('data-social', headerOn ? 'on' : 'off');
  };

  // MAPPER: property.ybsId → [data-ybs-button] (없으면 앞 구분선까지 함께 숨김)
  // 원본은 이 링크가 헤더가 아니라 푸터 `.link__wrap` 에 있다.
  HeaderFooterMapper.prototype.mapYbs = function () {
    var ybsId = idToken(this.getProperty().ybsId);

    // ⚠️ `.bullet` 구분선에도 `data-ybs-wrap` 이 붙어 있다 — 링크만 숨기면
    //    앞의 세로선 하나가 허공에 남는다.
    document.querySelectorAll('[data-ybs-wrap]').forEach(function (el) {
      el.style.display = ybsId ? '' : 'none';
    });
    if (!ybsId) return;

    document.querySelectorAll('[data-ybs-button]').forEach(function (el) {
      var target = el.tagName === 'A' ? el : el.querySelector('a');
      if (target) {
        target.href = YBS_BASE_URL + ybsId;
        target.setAttribute('target', '_blank');
      }
    });
  };

  /* 상담하기 식별자 — **Trip 숙소 ID** 다. 카카오 계정 ID 가 아니다.
     bookingplay(트립일레븐) 시스템의 업체 식별자이고 상담 URL 의 `?tid=` 에 들어간다.
     `ybsId` / `realtimeBookingId` 에서 유도할 수 없는 독립 식별자다.

     백엔드는 **ID 만** 내려준다(`"3435"`). base URL 은 템플릿이 들고 있다 —
     `ybsId` 와 같은 방식이다. (`realtimeBookingId` 만 전체 URL 을 받는다.
      업체마다 예약 도메인이 달라 base 를 고정할 수 없기 때문이다) */
  HeaderFooterMapper.prototype.getConsultId = function () {
    // 숙소별 on/off 토글 필드가 생기면 여기에 한 줄 추가한다:
    // if (this.getProperty().consultEnabled === false) return '';
    return idToken(this.getProperty().tripPropertyId);
  };

  // 상담하기 노출 대상인가 — 파트너 타입 + tripPropertyId 둘 다 있어야 한다.
  HeaderFooterMapper.prototype.isConsultVisible = function () {
    var partnerType = this.getProperty().partnerType;
    partnerType =
      partnerType === undefined || partnerType === null ? '' : String(partnerType).trim();
    return Boolean(this.getConsultId()) && CONSULT_PARTNER_TYPES.indexOf(partnerType) !== -1;
  };

  // MAPPER: property.tripPropertyId + partnerType → [data-consult-button] (우하단 상담하기)
  HeaderFooterMapper.prototype.mapConsult = function () {
    var tripPropertyId = this.getConsultId();
    var visible = this.isConsultVisible();

    document.querySelectorAll('[data-consult-button]').forEach(function (el) {
      var host = el.closest('[data-consult-wrap]') || el;
      if (!visible) {
        host.style.display = 'none';
        return;
      }
      host.style.display = '';
      var target = el.tagName === 'A' ? el : el.querySelector('a');
      if (target) {
        target.href = CONSULT_BASE_URL + tripPropertyId;
        target.setAttribute('target', '_blank');
      }
    });
  };

  // MAPPER: roomtypes[].name → [data-rooms-submenu] (미리보기 li 뒤에 동적 생성, PC + 모바일 aside)
  HeaderFooterMapper.prototype.mapRoomMenu = function () {
    var self = this;
    var roomItems = this.getRoomMenuItems();
    document.querySelectorAll('[data-rooms-submenu]').forEach(function (container) {
      // 이전 생성분 제거 (preview 재렌더 대비)
      container.querySelectorAll('[data-generated="room"]').forEach(function (li) {
        li.remove();
      });
      roomItems.forEach(function (item) {
        var name = self.getRoomMenuLabel(item);
        // 이름이 없으면 빈 메뉴 항목(여백)이 되므로 건너뜀
        if (!String(name).trim()) return;
        var li = document.createElement('li');
        li.setAttribute('data-generated', 'room');
        var a = document.createElement('a');
        a.href = self.getRoomMenuLink(item);
        a.textContent = name;
        // ⚠️ `.depth_box li` 가 170px 로 좁아 긴 객실명은 줄바꿈된다.
        //    원본 객실명이 「수박(독채/침실2+키즈룸1+거실+주방+욕실2)」처럼 길다.
        a.title = name;
        li.appendChild(a);
        container.appendChild(li);
      });
    });
  };

  // MAPPER: property.facilities[].name → [data-special-submenu] (컨테이너 비우고 동적 생성)
  //
  // ⚠️ 시설을 하나도 등록하지 않으면 SPECIAL 메뉴째 숨긴다.
  //    그대로 두면 서브 0개짜리 메뉴가 남고 누르면 facility.html 이 404 로 튕긴다.
  HeaderFooterMapper.prototype.mapSpecialMenu = function () {
    // getFacilities() 는 displayOrder 로 정렬한다 — index 카드 / facility 탭과 같은 순서
    var facilities = this.getFacilities();

    document.querySelectorAll('[data-special-menu]').forEach(function (el) {
      el.style.display = facilities.length ? '' : 'none';
    });

    document.querySelectorAll('[data-special-submenu]').forEach(function (container) {
      container.innerHTML = '';
      facilities.forEach(function (f) {
        if (!f.name || !f.name.trim()) return;
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = './facility.html?id=' + f.id;
        a.textContent = f.name;
        a.title = f.name;
        li.appendChild(a);
        container.appendChild(li);
      });
    });
  };

  // MAPPER: pages.layoutMap / nearbyAttractions enabled → 메뉴 표시/숨김
  //
  // 미리보기가 꺼지면 「미리보기」 li 를 숨기고, 대메뉴 ROOMS 와 메인 「VIEW MORE」
  // ([data-rooms-link])는 첫 번째 객실 상세로 보낸다 — 그대로 두면 layout-map.html 이 404 로 튕긴다.
  // 판정은 layout-map.html 의 404 기준과 같은 isLayoutMapEnabled() 를 쓴다.
  HeaderFooterMapper.prototype.mapPageToggles = function () {
    var layoutMapEnabled = this.isLayoutMapEnabled();
    document.querySelectorAll('[data-menu-id="layout-map"]').forEach(function (el) {
      var li = el.closest('li') || el;
      li.style.display = layoutMapEnabled ? '' : 'none';
    });

    var roomsLink = this.getRoomsEntryLink();
    if (roomsLink) {
      document.querySelectorAll('[data-rooms-link]').forEach(function (el) {
        el.setAttribute('href', roomsLink);
      });
    }

    var nearbyEnabled = this.isPageEnabled('nearbyAttractions');
    document.querySelectorAll('[data-travel-menu]').forEach(function (el) {
      el.style.display = nearbyEnabled ? '' : 'none';
    });
  };

  /* 푸터 전화 알약 — 번호 여러 개를 `<br>` 로 이어 한 버튼에 넣는다.
     ⚠️ 원본이 그 형태다(`현장 관리인 010-… <br> 예약문의 010-…`).
        다만 「현장 관리인 / 예약문의」 같은 **라벨은 백오피스에 없다** —
        `contactPhone` 은 번호 배열뿐이라 번호만 줄바꿈으로 잇는다.
     ⚠️ `href` 는 첫 번호로 건다. `tel:` 은 번호 하나만 받는다.
     ⚠️ 번호가 하나도 없으면 `<a>` 째 숨긴다 — 빈 빨간 알약만 남는다. */
  HeaderFooterMapper.prototype.renderFooterPhones = function (phones) {
    document.querySelectorAll('[data-footer-phone-wrap]').forEach(function (el) {
      el.style.display = phones.length ? '' : 'none';
    });
    if (!phones.length) return;

    var tel0 = 'tel:' + String(phones[0]).replace(/[^0-9+]/g, '');
    var html = phones
      .map(function (p) {
        return String(p).replace(/[&<>"]/g, function (c) {
          return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
      })
      .join('<br>');

    document.querySelectorAll('[data-footer-phone-link]').forEach(function (link) {
      link.setAttribute('href', tel0);
      var slot = link.querySelector('[data-footer-phone]');
      if (slot) slot.innerHTML = html;
    });
  };

  /* MAPPER: property.address / contactPhone / businessInfo → 푸터
     원본 푸터의 주소는 사업장 주소가 아니라 숙소 주소다.
     전화번호도 `businessInfo.businessPhone` 이 아니라 노출용 `contactPhone` 배열을 쓴다.

     ⚠️ 값이 없으면 **`[data-*-wrap]` 째 숨긴다.** 이 스킨의 사업자 정보는
        `<p>` 줄이 아니라 한 줄에 `<span>` 을 `.bullet` 로 이어 붙인 형태라
        빈 슬롯을 두면 `대표자 :` 같은 라벨만 덩그러니 남는다. */
  // MAPPER: property.tripProviderName → [data-copyright]
  // 공급사명이 있으면 data-copyright 의 템플릿 문자열에서 {provider} 를 치환한다.
  // 값이 없으면(백오피스 미입력 → "") HTML 의 기존 트립일레븐 문구를 그대로 둔다.
  HeaderFooterMapper.prototype.mapCopyright = function () {
    var provider = String(this.getProperty().tripProviderName || '').trim();
    if (!provider) return;
    document.querySelectorAll('[data-copyright]').forEach(function (el) {
      var tpl = el.getAttribute('data-copyright') || '';
      el.textContent = tpl.replace(/\{provider\}/g, provider);
    });
  };

  // MAPPER: customFields.footer.ruralStayMark → [data-footer-rural-stay-mark]
  // 농어촌민박사업자 이미지(표시마크 + 신고번호)가 있을 때만 줄을 노출한다.
  // 없으면 줄째 숨겨 기존 푸터와 같다. 프리뷰는 같은 페이지에서 다시 매핑하므로 매번 표시 상태를 되돌린다.
  HeaderFooterMapper.prototype.mapFooterRuralStayMark = function () {
    var footer = this.getCustomFields().footer || {};
    var footerMarks = footer;
    var marks = Array.isArray(footerMarks.ruralStayMarks)
      ? footerMarks.ruralStayMarks.slice(0, 3)
      : [footerMarks.ruralStayMark];
    var markUrl = marks.some(function (mark) { return mark && mark.url; });

    document.querySelectorAll('[data-footer-rural-stay-mark-wrap]').forEach(function (wrap) {
      wrap.style.display = markUrl ? '' : 'none';
    });
    document.querySelectorAll('[data-footer-rural-stay-mark-wrap]').forEach(function (wrap) {
      var images = wrap.querySelectorAll('[data-footer-rural-stay-mark]');
      var count = marks.filter(function (mark) { return mark && mark.url; }).length;
      images.forEach(function (img, index) {
        var mark = marks[index];
        var url = mark && mark.url ? String(mark.url) : '';
        img.style.display = url ? 'inline-block' : 'none';
        img.style.maxWidth = count > 1 ? 'calc((100% - ' + 12 * (count - 1) + 'px) / ' + count + ')' : '';
        img.style.marginLeft = url && marks.slice(0, index).some(function (prev) { return prev && prev.url; }) ? '12px' : '';
        if (!url) {
          img.removeAttribute('src');
          return;
        }
        img.src = url;
        img.alt = (mark.description && String(mark.description).trim()) || '농어촌민박사업자';
      });
    });
  };

  HeaderFooterMapper.prototype.mapFooter = function () {
    this.mapCopyright();
    this.mapFooterRuralStayMark();
    var prop = this.getProperty();
    var biz = prop.businessInfo || {};
    var phones = this.toPhoneList(prop.contactPhone);

    var fields = {
      '[data-footer-property-name]': this.getPropertyName(),
      '[data-footer-address]': this.firstText(prop.address, biz.businessAddress),
      '[data-footer-representative]': biz.representativeName,
      '[data-footer-business-number]': biz.businessNumber
    };
    Object.keys(fields).forEach(function (selector) {
      var value = fields[selector];
      document.querySelectorAll(selector).forEach(function (el) {
        var attr = selector.slice(1, -1) + '-wrap';
        var row = el.closest('[' + attr + ']') || el;
        if (value === undefined || value === null || value === '') {
          row.style.display = 'none';
          return;
        }
        row.style.display = '';
        el.textContent = value;
      });
    });

    this.renderFooterPhones(phones);
  };

  document.addEventListener('headerFooterLoaded', function () {
    var mapper = new HeaderFooterMapper();
    mapper.initialize();
    global.headerFooterMapperInstance = mapper;
  });

  global.HeaderFooterMapper = HeaderFooterMapper;
})(window);

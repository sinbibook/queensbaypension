(function (global) {
  'use strict';

  function BaseDataMapper() {
    this.data = null;
    this.isDataLoaded = false;
  }

  BaseDataMapper.prototype.initialize = function () {
    var self = this;
    var url = 'standard-template-data.json?t=' + Date.now();
    return fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('Failed to load standard-template-data.json');
        return res.json();
      })
      .then(function (json) {
        self.data = json;
        self.isDataLoaded = true;
        self.mapPage();
        if (window.__tplReveal) window.__tplReveal(); // 매핑 완료 → 화면 노출(페이드인)
      })
      .catch(function (err) {
        console.error('[BaseDataMapper] initialize error:', err);
        if (window.__tplReveal) window.__tplReveal(); // 실패해도 화면은 노출
      });
  };

  BaseDataMapper.prototype.mapPage = function () {};

  BaseDataMapper.prototype.updateData = function (newData) {
    this.data = newData;
    this.isDataLoaded = true;
    this.mapPage();
    if (window.__tplReveal) window.__tplReveal(); // 매핑 완료 → 화면 노출(페이드인)
  };

  // ── 데이터 접근 헬퍼 ──────────────────────────────────────
  // ── 백오피스 preview 판별 ────────────────────────────────
  // ⚠️ `window.previewHandler` 로 판별하면 안 된다.
  //    preview-handler.js 가 **로드되기만 하면 항상** 인스턴스를 만들기 때문에
  //    standalone 페이지에서도 늘 truthy 다.
  //    실제 preview 는 백오피스가 iframe 으로 띄운 상태다.
  BaseDataMapper.prototype.isPreviewMode = function () {
    try {
      return window.parent !== window;
    } catch (e) {
      // 크로스 오리진 접근이 막히면 iframe 안이라는 뜻이다
      return true;
    }
  };

  BaseDataMapper.prototype.getProperty = function () {
    return (this.data && this.data.property) || {};
  };

  BaseDataMapper.prototype.getHomepage = function () {
    return (this.data && this.data.homepage) || {};
  };

  BaseDataMapper.prototype.getCustomFields = function () {
    return this.getHomepage().customFields || {};
  };

  // customFields.roomtypes (localhost / preview 경로 모두 대응)
  // 객실 목록의 단일 소스. rooms[] 는 roomtypes[i].id === rooms[j].id 매칭으로
  // 인원/평형/집기 등 상세값을 조회할 때만 쓴다.
  BaseDataMapper.prototype.getRoomtypes = function () {
    var cf = this.getCustomFields();
    if (cf.roomtypes && cf.roomtypes.length) return cf.roomtypes;
    if (this.data && this.data.customFields && this.data.customFields.roomtypes) {
      return this.data.customFields.roomtypes;
    }
    return cf.roomtypes || [];
  };

  BaseDataMapper.prototype.getPages = function () {
    // localhost 경로: this.data.homepage.customFields.pages
    var pagesFromHomepage = this.getCustomFields().pages;
    if (pagesFromHomepage && Object.keys(pagesFromHomepage).length > 0) {
      return pagesFromHomepage;
    }

    // preview 경로: this.data.customFields.pages
    if (this.data && this.data.customFields && this.data.customFields.pages) {
      return this.data.customFields.pages;
    }

    return {};
  };

  // customFields.property.name 우선, 없으면 property.name
  BaseDataMapper.prototype.getPropertyName = function () {
    var cf = this.getCustomFields();
    if (cf.property && cf.property.name) return cf.property.name;
    return this.getProperty().name || '';
  };

  // customFields.property 영문명 우선, 없으면 property.nameEn
  BaseDataMapper.prototype.getPropertyNameEn = function () {
    var cf = this.getCustomFields();
    var cfProperty = cf.property || {};
    return this.firstText(
      cfProperty.propertyUnameEn,
      cfProperty.propertyunameen,
      cfProperty.propertyNameEn,
      cfProperty.propertynameen,
      cfProperty.nameEn,
      this.getProperty().nameEn
    );
  };

  // homepage.images[0].logo 중 isSelected인 URL
  BaseDataMapper.prototype.getLogo = function () {
    var hp = this.getHomepage();
    var images = hp.images;
    if (!images || !images[0] || !images[0].logo) return '';
    var logos = images[0].logo;
    var selected = logos.find(function (l) {
      return l.isSelected;
    });
    return selected ? selected.url : logos[0] ? logos[0].url : '';
  };

  // property.realtimeBookingId
  // realtimeBookingId 는 "실시간예약링크" 같은 플레이스홀더/설명 문구가 그대로 들어올 수 있다.
  // 그걸 href 로 쓰면 상대경로로 해석돼 404 페이지가 새 탭으로 열리므로,
  // 실제 URL 로 보일 때만 링크로 취급하고 그 외에는 '#!'(비활성) 로 처리한다.
  BaseDataMapper.prototype.getBookingUrl = function () {
    var raw = this.getProperty().realtimeBookingId;
    if (typeof raw !== 'string') return '#!';

    var v = raw.trim();
    if (!v || v === '#!') return '#!';

    if (/^https?:\/\//i.test(v)) return v; // http(s)://...
    if (/^\/\//.test(v)) return 'https:' + v; // //도메인/...

    // 프로토콜 없이 도메인만 들어온 경우(booking.example.com/abc)는 https 를 붙여준다
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#]|$)/i.test(v)) return 'https://' + v;

    return '#!';
  };

  // ── 숙소 이미지 카테고리 ─────────────────────────────────
  // property.images[0] 은 카테고리 묶음이다 — thumbnail / exterior / surrounding / commonArea.
  // (객실 이미지처럼 images[].category 로 갈리지 않고 배열 키로 갈린다)
  BaseDataMapper.prototype.getPropertyImageSet = function () {
    var propImages = this.getProperty().images || [];
    return propImages[0] || {};
  };

  // isSelected + sortOrder 순. isSelected 가 하나도 없으면 카테고리 전체를 폴백으로 쓴다.
  // ── 원본이 고른 컷 마커 ────────────────────────────────
  // 원본은 여러 자리에 사진을 손으로 골라 둔다(객실 히어로 · 사진 4칸 · 시설 히어로 · 사진 2칸 · SPECIAL 4칸).
  // 크롤러는 그 컷의 원본 사진 description 에 `@` 표시를 단다(원본 목록에 없는 컷만 **사본**으로 덧붙인다).
  // (KIDS2 room_bnr · PET room_bnr · I special_card 와 같은 규약).
  //   `@{mark}` · `@{mark}:{N}` (원본 표시) 또는 `{mark}` · `{mark}:{N}` (사본) — N 은 그 자리의 칸 번호
  // 사본은 그 자리 전용이라 일반 사진 목록(슬라이더 · 폴백 pool)에서는 뺀다.
  var PHOTO_MARKS = [
    'room_hero', // 객실 상세 히어로 배경
    'room_grid', // 객실 상세 사진 4칸
    'special_hero', // 시설 상세 히어로 배경
    'special_gallery', // 시설 상세 사진 2칸
    'special_card' // index SPECIAL 4칸에 고른 시설 (칸 번호 표시용 사본)
  ];

  // img 의 마커 목록 [[이름, 번호, 사본여부], …]. 두 형식을 읽는다.
  //   · 원본 표시 `@{mark}` / `@{mark}:{N}` (2026-12-01~) — 원본 사진 description 에 공백으로 여러 개.
  //     그 사진은 일반 목록에도 그대로 남는다. 사본이 없어 백오피스에 같은 사진이 겹쳐 보이지 않는다.
  //   · 사본 `{mark}` / `{mark}:{N}` — description 이 마커 하나뿐. 예전 임포트분과
  //     원본 목록에 없는 컷(다른 객실 사진 · 따로 고른 배너 등)이다.
  BaseDataMapper.prototype.getPhotoMarks = function (img) {
    var desc = String((img && img.description) || '').trim();
    var out = [];
    var copy = /^([a-z_]+)(?::(\d+))?$/.exec(desc);
    if (copy) {
      if (PHOTO_MARKS.indexOf(copy[1]) >= 0) out.push([copy[1], copy[2] ? parseInt(copy[2], 10) : 0, true]);
      return out;
    }
    var re = /(?:^|\s)@([a-z_]+)(?::(\d+))?(?=\s|$)/g;
    var m;
    while ((m = re.exec(desc))) {
      if (PHOTO_MARKS.indexOf(m[1]) >= 0) out.push([m[1], m[2] ? parseInt(m[2], 10) : 0, false]);
    }
    return out;
  };

  // img 의 mark 마커 [이름, 번호, 사본여부]. mark 를 빼면 첫 마커. 없으면 null
  BaseDataMapper.prototype.getPhotoMark = function (img, mark) {
    var marks = this.getPhotoMarks(img);
    for (var i = 0; i < marks.length; i++) {
      if (!mark || marks[i][0] === mark) return marks[i];
    }
    return null;
  };

  // 그 자리 전용 사본인가 — 일반 사진 목록(히어로 · 슬라이더 · 폴백 pool)에서 뺀다.
  // 원본 표시(@)가 붙은 사진은 사본이 아니라 일반 목록에 남는다.
  BaseDataMapper.prototype.isMarkedPhoto = function (img) {
    var m = this.getPhotoMark(img);
    return !!(m && m[2]);
  };

  // images 중 mark 가 붙은 선택된 사진을 칸 번호 순으로. 없으면 빈 배열 → 호출부가 종전 규칙으로 폴백
  // ⚠️ 표시 하나가 한 칸이다 — 원본이 두 칸에 같은 사진을 고르면(bomps 시설 2칸 = 1/2 · 1/2)
  //    한 사진에 `@special_gallery:0 @special_gallery:1` 이 붙으므로 그 사진을 두 번 돌려준다.
  BaseDataMapper.prototype.pickMarkedPhotos = function (images, mark) {
    var self = this;
    var picked = [];
    this.getSelectedImages(images || []).forEach(function (img) {
      if (!img || !img.url) return;
      self.getPhotoMarks(img).forEach(function (m) {
        if (m[0] === mark) picked.push([m[1], picked.length, img]);
      });
    });
    return picked
      .sort(function (a, b) {
        return a[0] - b[0] || a[1] - b[1];
      })
      .map(function (p) {
        return p[2];
      });
  };

  // 원본이 고른 컷의 마커 사본은 뺀다.
  BaseDataMapper.prototype.getPropertyImagesByCategory = function (category) {
    var self = this;
    var list = (this.getPropertyImageSet()[category] || []).filter(function (img) {
      return !self.isMarkedPhoto(img);
    });
    var selected = this.getSelectedImages(list);
    return selected.length ? selected : list.slice();
  };

  // 카테고리 여러 개를 순서대로 훑어 첫 이미지를 고른다.
  // 숙소가 각 카테고리에 몇 장을 올릴지 알 수 없으므로 장수에 기대지 않는다.
  BaseDataMapper.prototype.pickPropertyImage = function (categories) {
    for (var i = 0; i < categories.length; i++) {
      var list = this.getPropertyImagesByCategory(categories[i]);
      if (list.length) return list[0];
    }
    return null;
  };

  // ── 이미지 헬퍼 ──────────────────────────────────────────
  // isSelected=true인 이미지를 sortOrder 순으로 반환
  BaseDataMapper.prototype.getSelectedImages = function (images) {
    if (!images || !images.length) return [];
    return images
      .filter(function (img) {
        return img.isSelected;
      })
      .sort(function (a, b) {
        return a.sortOrder - b.sortOrder;
      });
  };

  // 첫 번째 isSelected 이미지의 URL
  BaseDataMapper.prototype.getFirstSelectedImage = function (images) {
    var list = this.getSelectedImages(images);
    return list.length ? list[0].url : '';
  };

  // 데이터 변환 (스네이크 케이스 → 카멜 케이스)
  BaseDataMapper.prototype.convertToCamelCase = function (obj) {
    if (Array.isArray(obj)) {
      return obj.map((item) => this.convertToCamelCase(item));
    } else if (obj !== null && typeof obj === 'object') {
      return Object.keys(obj).reduce((result, key) => {
        const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
        result[camelKey] = this.convertToCamelCase(obj[key]);
        return result;
      }, {});
    }
    return obj;
  };

  // 텍스트 이스케이프 + 줄바꿈(\n) → <br />
  BaseDataMapper.prototype.nl2br = function (text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br />');
  };

  // ── 숙소명이 들어가는 문장 ───────────────────────────────
  // [data-property-caption="{name}의 객실을 소개합니다."] 처럼 템플릿 문자열을 속성에 두고
  // {name} / {nameEn} 을 치환한다.
  //
  // HTML 에 <span data-property-name></span>의 객실을… 형태로 두면
  // prettier(htmlWhitespaceSensitivity: ignore)가 인라인 텍스트를 줄바꿈하면서
  // 조사 앞에 공백이 끼어 "펜션 의 객실을" 로 렌더된다. 그래서 문장 전체를 매퍼가 조립한다.
  BaseDataMapper.prototype.applyPropertyCaptions = function () {
    var name = this.getPropertyName();
    var nameEn = this.getPropertyNameEn();

    document.querySelectorAll('[data-property-caption]').forEach(function (el) {
      var tpl = el.getAttribute('data-property-caption') || '';
      el.innerHTML = tpl
        .replace(/\{name\}/g, name)
        .replace(/\{nameEn\}/g, nameEn)
        .replace(/\\n/g, '<br />');
    });
  };

  // ── 조사 선택 ───────────────────────────────────────────
  // 숙소명은 백오피스 입력값이라 받침 유무를 미리 알 수 없다.
  // "{name}을 소개합니다" 같은 문장에서 을/를, 이/가, 은/는, 와/과를 골라 준다.
  // 한글이 아닌 문자로 끝나면(영문/숫자) 받침 없는 쪽을 쓴다.
  BaseDataMapper.prototype.hasFinalConsonant = function (word) {
    var s = String(word || '').trim();
    if (!s) return false;
    var code = s.charCodeAt(s.length - 1);
    if (code < 0xac00 || code > 0xd7a3) return false; // 한글 음절이 아님
    return (code - 0xac00) % 28 !== 0;
  };

  // withJosa('스테이', '을/를') → '스테이를'  /  withJosa('펜션', '을/를') → '펜션을'
  BaseDataMapper.prototype.withJosa = function (word, pair) {
    var s = this.cleanText(word);
    if (!s) return '';
    var parts = String(pair).split('/');
    return s + (this.hasFinalConsonant(s) ? parts[0] : parts[1]);
  };

  // ── 텍스트 정규화 ───────────────────────────────────────
  // 백오피스에서 빈 값이 공백 한 칸(' ')으로 내려오는 경우가 흔하다.
  // 그대로 두면 truthy 라서 폴백이 동작하지 않으므로, 공백만 있는 값은 '' 로 본다.
  BaseDataMapper.prototype.cleanText = function (value) {
    if (value === undefined || value === null) return '';
    var s = String(value).trim();
    return s;
  };

  // 앞에서부터 비어있지 않은 첫 값을 고른다 (폴백 체인)
  BaseDataMapper.prototype.firstText = function () {
    for (var i = 0; i < arguments.length; i++) {
      var s = this.cleanText(arguments[i]);
      if (s) return s;
    }
    return '';
  };

  // ── 객실 공용 유틸 ──────────────────────────────────────
  // index / layout-map / room 세 페이지가 같은 구조 문자열을 쓴다.

  // totalRoomCount 키 → 한글 라벨 (값이 1 이상인 항목만 나열)
  // ⚠️ **선언 순서가 곧 노출 순서다.** 원본 두 사이트 모두
  //    `침대룸 → 온돌룸 → 거실 → 주방 → 화장실` 로 고정이다.
  //      hillstay: `독채형/분리형/복층형/ 침대룸2 거실 주방 화장실2`
  //      milagro : `원룸형/ 침대룸6 온돌룸2 주방8 화장실8`
  //    J 의 순서(침대룸/화장실/거실/주방)를 그대로 두면 안 된다.
  BaseDataMapper.prototype.ROOM_COUNT_LABELS = {
    bedroom: '침대룸',
    ondol: '온돌룸',
    livingRoom: '거실',
    kitchen: '주방',
    bathroom: '화장실'
  };

  // roomtypes[i].id === rooms[j].id 매칭으로 상세 객실 정보를 조회
  BaseDataMapper.prototype.findRoomById = function (id) {
    var rooms = (this.data && this.data.rooms) || [];
    for (var i = 0; i < rooms.length; i++) {
      if (rooms[i].id === id) return rooms[i];
    }
    return null;
  };

  // 객실명. roomtypes[i] 에 name 이 없는 응답이 흔하므로
  // 같은 id 의 rooms[j].name 으로 폴백한다 (동일 엔티티).
  BaseDataMapper.prototype.getRoomtypeName = function (roomtype) {
    if (!roomtype) return '';
    var room = this.findRoomById(roomtype.id);
    return this.firstText(roomtype.name, room && room.name);
  };

  // 객실 메뉴/미리보기 그룹 규칙.
  // roomtypes[].groupName 이 하나라도 있으면 groupName 을 메뉴명으로 쓰고,
  // 같은 그룹의 첫 번째 객실 id 로 상세 페이지에 진입한다.
  BaseDataMapper.prototype.getRoomGroupName = function (roomtype) {
    return this.firstText(roomtype && roomtype.groupName);
  };

  BaseDataMapper.prototype.hasRoomGroups = function (roomtypes) {
    var self = this;
    return (roomtypes || []).some(function (rt) {
      return !!self.getRoomGroupName(rt);
    });
  };

  BaseDataMapper.prototype.getRoomMenuItems = function () {
    var self = this;
    var roomtypes = this.getRoomtypes();
    if (!this.hasRoomGroups(roomtypes)) {
      return roomtypes.map(function (rt) {
        return { label: self.getRoomtypeName(rt), roomtype: rt, roomtypes: [rt] };
      });
    }

    var seen = {};
    var items = [];
    roomtypes.forEach(function (rt) {
      var groupName = self.getRoomGroupName(rt);
      // 그룹 숙소에서는 미그룹 객실을 메뉴에 내지 않는다.
      // 원본 헤더가 그룹만 노출하고, 미그룹 객실은 목록 / Room Preview 로만 도달한다.
      // (Room Preview 는 roomtypes[] 전체를 그리므로 영향 없다)
      if (!groupName) return;

      var label = groupName || self.getRoomtypeName(rt);
      if (!String(label).trim()) return;

      var key = groupName ? 'group:' + groupName : 'room:' + rt.id;
      if (!seen[key]) {
        seen[key] = { label: label, groupName: groupName, roomtype: rt, roomtypes: [rt] };
        items.push(seen[key]);
      } else {
        seen[key].roomtypes.push(rt);
      }
    });
    return items;
  };

  BaseDataMapper.prototype.getRoomMenuLabel = function (item) {
    return (item && item.label) || '';
  };

  BaseDataMapper.prototype.getRoomMenuRoomtype = function (item) {
    return (item && item.roomtype) || item;
  };

  BaseDataMapper.prototype.getRoomMenuLink = function (item) {
    var roomtype = this.getRoomMenuRoomtype(item);
    return './room.html?room_id=' + (roomtype && roomtype.id);
  };

  // ── 객실 미리보기(layout-map) 사용 여부 ──────────────────
  // layout-map.html 이 404 로 보내는 기준과 같아야 한다 — enabled=false 일 때만 꺼짐
  // (섹션이 없으면 그 페이지는 정상으로 열린다).
  BaseDataMapper.prototype.isLayoutMapEnabled = function () {
    var page = this.getPages().layoutMap;
    var section = page && page.sections && page.sections[0];
    return !(section && section.enabled === false);
  };

  // 대메뉴 ROOMS · 메인 Room Preview 「VIEW MORE」가 갈 곳.
  //   미리보기 켜짐 → layout-map.html (객실 배치도)
  //   미리보기 꺼짐 → 첫 번째 객실 상세 (헤더 객실 메뉴의 첫 항목과 같은 곳)
  // 객실이 하나도 없으면 갈 곳이 없으므로 null — 호출부가 원래 href 를 둔다.
  BaseDataMapper.prototype.getRoomsEntryLink = function () {
    if (this.isLayoutMapEnabled()) return './layout-map.html';
    var self = this;
    var link = null;
    this.getRoomMenuItems().some(function (item) {
      if (!String(self.getRoomMenuLabel(item)).trim()) return false;
      link = self.getRoomMenuLink(item);
      return true;
    });
    return link;
  };

  // 이 메뉴 항목이 현재 객실을 담고 있는가.
  // 그룹 항목이면 **멤버 전체**를 본다 — 그룹의 두 번째 객실로 들어와도 그 그룹이 활성이다.
  BaseDataMapper.prototype.isRoomMenuItemActive = function (item, currentId) {
    if (!item || currentId === undefined || currentId === null || currentId === '') return false;
    var target = String(currentId);
    return (item.roomtypes || []).some(function (rt) {
      return rt && String(rt.id) === target;
    });
  };

  // "원룸형/ 침대룸 화장실 주방" 형태의 구조 문자열
  BaseDataMapper.prototype.formatRoomStructure = function (room) {
    if (!room) return '';
    var labels = this.ROOM_COUNT_LABELS;
    var counts = room.totalRoomCount || {};
    // ⚠️ 개수가 2 이상이면 라벨 뒤에 숫자를 붙인다 — 원본 그대로다.
    //    `침대룸2 거실 주방 화장실2` / `침대룸6 온돌룸2 주방8 화장실8`
    //    1개면 숫자를 붙이지 않는다 (`침대룸 거실 주방 화장실`).
    var parts = Object.keys(labels)
      .filter(function (key) {
        return Number(counts[key]) >= 1;
      })
      .map(function (key) {
        var n = Number(counts[key]);
        return n >= 2 ? labels[key] + n : labels[key];
      });

    var structure = (room.roomStructures && room.roomStructures[0]) || '';
    if (!structure && !parts.length) return '';
    if (!parts.length) return structure;
    if (!structure) return parts.join(' ');
    return structure + '/ ' + parts.join(' ');
  };

  // rooms[].size 는 제곱미터(㎡). 화면에는 평으로 환산해 노출한다.
  // 1평 = 3.305785㎡, 소수 1자리. 예) 62.81㎡ → "19평"
  BaseDataMapper.prototype.toPyeong = function (sqm) {
    var n = Number(sqm);
    if (!n || isNaN(n)) return '';
    return Math.round((n / 3.305785) * 10) / 10 + '평';
  };

  // roomtypes[i].images 중 특정 category 만 isSelected + sortOrder 순으로 반환
  // category 예) 'roomtype_thumbnail' | 'roomtype_interior' | 'roomtype_exterior'
  // 마커 사본(room_hero / room_grid:N)은 뺀다 — pickMarkedPhotos 로만 읽는다.
  BaseDataMapper.prototype.getRoomtypeImages = function (roomtype, category) {
    var self = this;
    var images = (roomtype && roomtype.images) || [];
    var filtered = images.filter(function (img) {
      return img.category === category && !self.isMarkedPhoto(img);
    });
    var selected = this.getSelectedImages(filtered);
    // isSelected 가 하나도 없으면 카테고리 전체를 sortOrder 순으로 폴백
    if (selected.length) return selected;
    return filtered.slice().sort(function (a, b) {
      return a.sortOrder - b.sortOrder;
    });
  };

  // 객실 평면도 소스.
  // 크롤러가 원본 객실 상세의 평면도 영역에서 이미지를 찾았을 때만 이 필드/카테고리를 채운다.
  BaseDataMapper.prototype.getRoomFloorplanImages = function (roomtype) {
    if (!roomtype) return [];

    var direct =
      roomtype.floorplanImages ||
      roomtype.floorplans ||
      (roomtype.floorplan && roomtype.floorplan.images) ||
      [];
    if (direct && !Array.isArray(direct)) direct = [direct];

    var selectedDirect = this.getSelectedImages(direct);
    if (direct.length) return selectedDirect.length ? selectedDirect : direct;

    var images = roomtype.images || [];
    var filtered = images.filter(function (img) {
      return /^(roomtype_)?floorplan$|^room_floorplan$|^floor_plan$/i.test(img.category || '');
    });
    var selected = this.getSelectedImages(filtered);
    return selected.length ? selected : filtered.slice();
  };

  BaseDataMapper.prototype.getRoomFloorplanImage = function (roomtype) {
    var images = this.getRoomFloorplanImages(roomtype);
    return images.length ? images[0] : null;
  };

  // ── 배경 이미지 유틸 ────────────────────────────────────
  // url 이 있으면 cover 배경, 없으면 매핑 위치 안내용 placeholder
  // ⚠️ `opts` 로 placeholder 글씨 비율을 넘길 수 있다.
  //    화면에 찍히는 글씨 = `fontRatio × 요소 높이` 라, 100vh 짜리 히어로는
  //    기본값으로 두면 60px 까지 커진다. 큰 자리는 비율을 낮춰 준다.
  BaseDataMapper.prototype.setBackground = function (el, url, label, opts) {
    if (!el) return;
    if (url) {
      el.style.backgroundImage = 'url(' + url + ')';
      el.style.backgroundRepeat = 'no-repeat';
      el.style.backgroundPosition = 'center';
      el.style.backgroundSize = 'cover';
      el.classList.remove('empty-image-placeholder');
    } else {
      ImageHelpers.applyBackgroundPlaceholder(el, label, opts);
    }
  };

  // ── 객실 썸네일 URL ─────────────────────────────────────
  // thumbnail 우선, 없으면 interior 첫 장으로 폴백
  BaseDataMapper.prototype.getRoomThumbUrl = function (roomtype) {
    var thumbs = this.getRoomtypeImages(roomtype, 'roomtype_thumbnail');
    if (thumbs.length && thumbs[0].url) return thumbs[0].url;
    var interiors = this.getRoomtypeImages(roomtype, 'roomtype_interior');
    return interiors.length ? interiors[0].url : '';
  };

  // ── 객실 탭 공용 렌더러 ──────────────────────────────────
  // layout-map(목록) / room(상세) 상단의 `.sub_cate_wrap` 이 같은 목록을 쓴다.
  // 원본 마크업:
  //   ul > li[.on] > a          (Swiper 가 아니다 — `display:inline-block` 평면 목록)
  // ⚠️ 탭에 `swiper-slide` 를 붙이면 안 된다. `custom.js` 는 `.visual` / `.main_special` /
  //    `.main_room` 세 곳에만 Swiper 를 걸고 `.sub_cate_wrap` 에는 걸지 않는다.
  // 첫 칸(`미리보기` = 목록으로 가는 링크)은 마크업에 정적으로 두고, 그 뒤에 객실을 만든다.
  //
  // ── 그룹(`roomtypes[].groupName`) 규칙 ───────────────────
  // 헤더 메뉴와 객실 카드는 **그룹 단위**로 접힌다(그룹명 하나 → 그룹의 첫 객실 상세).
  // 그러면 그룹 안 두 번째 객실부터는 도달할 경로가 없어지므로, **탭이 그 통로가 된다.**
  //
  //   목록(layout-map)  →  RoomPreview | 스파동 | 프리미엄동      (그룹 단위)
  //   스파동 클릭 → 첫 객실 →  RoomPreview | 에버골드 | 퍼블하제 | 유메  (그룹 멤버 전개)
  //
  // 멤버가 1실인 그룹은 펼치지 않는다 — 항목이 하나뿐이라 그룹명 그대로가 낫다.
  // `groupName` 이 없으면 객실 하나가 항목 하나다(전개할 것이 없다).
  //
  // activeRoomtypeId 가 있으면 그 탭에 `.on`, 없으면 첫 칸(목록)에 `.on` 을 준다.
  BaseDataMapper.prototype.renderRoomTabs = function (selector, activeRoomtypeId) {
    var self = this;
    // ⚠️ `String(null)` 은 `'null'`(truthy)이다. null/undefined/'' 를 모두 "활성 없음"으로 본다.
    var activeId =
      activeRoomtypeId === undefined || activeRoomtypeId === null || activeRoomtypeId === ''
        ? null
        : String(activeRoomtypeId);

    var tabItems = this.getRoomTabItems(activeId);

    document.querySelectorAll(selector).forEach(function (container) {
      // 이전 생성분 제거 (preview 재렌더 대비). 구분선도 함께 만든 것이라 같이 지운다.
      container.querySelectorAll('[data-generated="room-tab"]').forEach(function (el) {
        el.remove();
      });

      // 첫 칸(「룸 미리보기」)은 마크업에 정적으로 있다. 활성 객실이 없을 때만 `.on`.
      // ⚠️ `.on` 은 `<li>` 가 아니라 **`<a>`** 에 붙는다(`.sub-navi li a.on`).
      //    원본 객실 상세는 `<li>` 에도 같이 붙이지만 `<li class="on">` 을 쓰는
      //    CSS 규칙은 없다 — 시설 탭은 `<a>` 에만 붙인다. `<a>` 쪽이 정본이다.
      var firstLink = container.querySelector('li a');
      if (firstLink) firstLink.classList.toggle('on', !activeId);

      // 「룸 미리보기」는 layout-map 으로 간다. 미리보기가 꺼져 있으면 눌러도 404 이므로 숨긴다.
      var previewOn = self.isLayoutMapEnabled();
      var firstLi = firstLink && firstLink.closest('li');
      if (firstLi) firstLi.style.display = previewOn ? '' : 'none';
      var rendered = 0;

      tabItems.forEach(function (item) {
        var name = self.getRoomMenuLabel(item);
        if (!String(name).trim()) return;

        // ⚠️ 구분선은 `<li>` 밖 `<ul>` 직계 `<div class="bullet">` 다(원본 그대로).
        //    항목 **사이**에만 넣는다 — 원본 목록 페이지는 끝에도 하나 더 붙여
        //    마지막에 점이 떠 있는데, 상세 페이지는 그러지 않는다(불일치).
        //    「룸 미리보기」를 숨겼으면 첫 객실 앞 구분선도 뺀다(맨 앞에 점이 뜬다).
        if (previewOn || rendered > 0) {
          var bullet = document.createElement('div');
          bullet.className = 'bullet';
          bullet.setAttribute('data-generated', 'room-tab');
          container.appendChild(bullet);
        }
        rendered += 1;

        var li = document.createElement('li');
        li.setAttribute('data-generated', 'room-tab');

        var a = document.createElement('a');
        a.href = self.getRoomMenuLink(item);
        a.textContent = name;
        a.title = name; // 탭 폭이 좁으면 잘리므로 전체 문구를 툴팁으로 남긴다
        if (self.isRoomMenuItemActive(item, activeId)) a.classList.add('on');
        li.appendChild(a);
        container.appendChild(li);
      });
    });
  };

  // 탭에 세울 항목. 현재 객실이 **멤버 2실 이상인 그룹**에 속하면 그 그룹을 객실 단위로 펼친다.
  BaseDataMapper.prototype.getRoomTabItems = function (activeId) {
    var self = this;
    var items = this.getRoomMenuItems();
    if (!activeId) return items;

    var activeGroup = null;
    items.forEach(function (item) {
      var members = (item && item.roomtypes) || [];
      if (members.length > 1 && self.isRoomMenuItemActive(item, activeId)) activeGroup = item;
    });
    if (!activeGroup) return items;

    return activeGroup.roomtypes.map(function (rt) {
      return { label: self.getRoomtypeName(rt), roomtype: rt, roomtypes: [rt] };
    });
  };

  /* ── 바뀐 게 없으면 DOM 을 건드리지 않는다 ────────────────
     ⚠️ **이 템플릿은 매핑이 두 번 돈다** — `initialize()` 한 번,
        `preview-handler` 가 데이터를 받고 또 한 번. 두 번 다 같은 내용을 다시 그리면
        **Swiper 가 붙잡고 있던 슬라이드 노드가 떨어져 나간다.** 그러면 화면의 새 노드에는
        Swiper 가 박아 둔 폭·transform 이 없어서 **사진이 안 넘어가고 오른쪽에 다음 장이
        삐져 보인다**(분수 페이징만 계속 돈다).

     그래서 렌더 결과를 먼저 조립해 보고, 지금 붙어 있는 것과 **같으면 그대로 둔다.**
     데이터가 실제로 바뀐 프리뷰 재렌더에서만 교체한다.
     `build(fragment)` 는 조립만 하고 DOM 에 붙이지 않는다. */
  BaseDataMapper.prototype.replaceChildrenIfChanged = function (host, build) {
    if (!host) return false;
    var temp = document.createElement('div');
    build(temp);
    if (temp.innerHTML === host.innerHTML) return false;
    host.innerHTML = '';
    while (temp.firstChild) host.appendChild(temp.firstChild);
    return true;
  };

  /* ── 배경 슬라이드 공용 렌더러 ────────────────────────────
     이 스킨의 히어로·갤러리 슬라이드는 `<img>` 가 아니라 **인라인 background** 다.
     사진이 하나도 없어도 **슬라이드 한 장은 세운다** — 비율 박스가 빈 채로 남으면
     화면에 큰 흰 구멍이 생긴다(placeholder 가 자리를 알려 준다).

     ⚠️ 내용이 같으면 DOM 을 건드리지 않는다(`replaceChildrenIfChanged`).
        매핑이 두 번 도는 이 템플릿에서 Swiper 가 붙잡은 노드를 지키기 위한 것이다. */
  BaseDataMapper.prototype.renderBackgroundSlides = function (selector, images, label, opts) {
    var self = this;
    document.querySelectorAll(selector).forEach(function (wrapper) {
      self.replaceChildrenIfChanged(wrapper, function (box) {
        var list = images && images.length ? images : [{ url: '' }];
        list.forEach(function (img) {
          var slide = document.createElement('div');
          slide.className = 'swiper-slide';
          self.setBackground(slide, img.url, label, opts);
          box.appendChild(slide);
        });
      });
    });
  };

  /* ── 객실 카드 공용 렌더러 ────────────────────────────────
     index `.swiper-con-2` 와 layout-map 의 객실 목록이 같은 카드 구조를 쓴다.
     원본 마크업:

       .swiper-slide > a.link            (카드 전체 덮개 — `position:absolute` 로 덮는다)
                     + .img_box > .img   (배경 그 자체. `.img_box` 가 비율 박스다)
                     + .text-box > .label(객실명) + .title(구조)
                     + .poa   > .title(객실명) + .desc("VIEW MORE +")

     ⚠️ **객실명이 두 번 들어간다.** `.text-box .label`(평상시)과
        `.poa .title`(hover 오버레이)이 같은 값이다. 한쪽만 채우면 hover 했을 때
        제목이 빈 칸이 된다.
     ⚠️ `.text-box` 는 `.label`=객실명 / `.title`=구조 순이다 — 이름과 달리
        `.title` 이 **부제**다. 반대로 `.poa` 는 `.title`=객실명이다. 헷갈리는 자리.
     ⚠️ `.poa .desc` 의 "VIEW MORE +" 는 고정 문구다(백오피스 값이 아니다).
     ⚠️ 1025px 이상에서 Swiper 가 `slidesPerView:'auto'` 라 카드 폭을 CSS 가 정한다.
        슬라이드에 인라인 width 를 주면 안 된다.

     카드 제목은 getRoomMenuLabel() 이다 — 그룹이 있으면 그룹명, 없으면 객실명.
     링크도 getRoomMenuLink() 라 그룹이면 그 그룹의 첫 객실 상세로 간다.
     (헤더 메뉴 / 객실 탭과 같은 규칙) */
  BaseDataMapper.prototype.renderRoomSlides = function (selector) {
    var self = this;
    var roomtypes = this.getRoomtypes();

    document.querySelectorAll(selector).forEach(function (wrapper) {
      wrapper.innerHTML = '';

      // Room Preview 카드는 groupName 과 무관하게 **항상 전체 객실**을 깐다.
      // 그룹으로 접히는 곳은 헤더 ROOMS 메뉴와 객실 상세 탭뿐이고,
      // 카드는 저마다 자기 객실 상세로 연결한다.
      roomtypes.forEach(function (rt) {
        // 원본이 내려둔 객실은 카드도 내지 않는다 — 그룹도 없고 사진도 없으면 보여줄 게 없다.
        // (kalcamping: 원본 상세가 본문뿐인 껍데기. 백오피스는 숙소관리 DB 객실명을 합쳐
        //  보여주므로 이름만으로는 걸러지지 않는다)
        // 크롤러가 이름·사진을 못 읽은 경우는 groupName 이 남아 있어 여기서 걸리지 않는다.
        if (rt && !self.getRoomGroupName(rt) && !(rt.images || []).length) return;

        var name = self.getRoomtypeName(rt);
        if (!String(name).trim() || !rt) return;

        var structure = self.formatRoomStructure(self.findRoomById(rt.id));

        var slide = document.createElement('div');
        slide.className = 'swiper-slide';

        var overlay = document.createElement('a');
        overlay.className = 'link';
        overlay.href = './room.html?room_id=' + rt.id;
        overlay.title = name;

        var imgBox = document.createElement('div');
        imgBox.className = 'img_box';
        var img = document.createElement('div');
        img.className = 'img';
        self.setBackground(img, self.getRoomThumbUrl(rt), '객실 이미지');
        imgBox.appendChild(img);

        var textBox = document.createElement('div');
        textBox.className = 'text-box';
        var label = document.createElement('div');
        label.className = 'label';
        label.textContent = name;
        textBox.appendChild(label);
        // 구조 문자열이 없으면 `.title` 을 만들지 않는다 — 빈 줄만큼 여백이 생긴다
        if (structure) {
          var sub = document.createElement('div');
          sub.className = 'title';
          sub.textContent = structure;
          textBox.appendChild(sub);
        }

        var poa = document.createElement('div');
        poa.className = 'poa';
        var poaTitle = document.createElement('div');
        poaTitle.className = 'title';
        poaTitle.textContent = name;
        var poaDesc = document.createElement('div');
        poaDesc.className = 'desc';
        poaDesc.textContent = 'VIEW MORE +';
        poa.appendChild(poaTitle);
        poa.appendChild(poaDesc);

        slide.appendChild(overlay);
        slide.appendChild(imgBox);
        slide.appendChild(textBox);
        slide.appendChild(poa);
        wrapper.appendChild(slide);
      });
    });
  };

  /* ── 카카오 지도 공용 렌더러 ──────────────────────────────
     원본은 다음 「지도 퍼가기」(`root_daum_roughmap`)라 사이트별 `key` 와
     `timestamp` 가 마크업에 박혀 있어 템플릿에 실을 수 없다.
     `property.latitude` / `longitude` 로 직접 그린다.

     index(`.main-con-5__wrap > .map`)와 directions(`.main-con-12 .map`)가
     같은 `#kakao-map` 을 쓰므로 여기에 둔다.

     ⚠️ 좌표가 없어도 **영역을 비우지 않는다.** 안을 비우면 빈 띠가 되어
        페이지가 무너진 것처럼 보이고, 무엇보다 업주가 좌표 미입력 상태를 알 수 없다.
     ⚠️ 지도가 숨겨진 상태(0px)로 생성되면 타일을 못 그린다. resize 에서 relayout 한다. */
  BaseDataMapper.prototype.renderKakaoMap = function (containerId) {
    var self = this;
    var container = document.getElementById(containerId || 'kakao-map');
    if (!container) return;

    var prop = this.getProperty();
    var lat = Number(prop.latitude);
    var lng = Number(prop.longitude);

    if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
      ImageHelpers.applyBackgroundPlaceholder(container, '지도');
      return;
    }
    container.classList.remove('empty-image-placeholder');

    function createMap() {
      try {
        var position = new kakao.maps.LatLng(lat, lng);

        if (self._kakaoMap) {
          self._kakaoMap.setCenter(position);
          self._kakaoMap.relayout();
          if (self._kakaoMarker) self._kakaoMarker.setPosition(position);
          return;
        }

        self._kakaoMap = new kakao.maps.Map(container, { center: position, level: 4 });
        self._kakaoMarker = new kakao.maps.Marker({ position: position });
        self._kakaoMarker.setMap(self._kakaoMap);

        window.addEventListener('resize', function () {
          if (!self._kakaoMap) return;
          self._kakaoMap.relayout();
          self._kakaoMap.setCenter(position);
        });
      } catch (e) {
        console.error('[map] kakao map init failed:', e);
      }
    }

    if (window.kakao && window.kakao.maps && window.kakao.maps.load) {
      window.kakao.maps.load(createMap);
    } else {
      console.error('[map] kakao maps sdk not loaded');
      ImageHelpers.applyBackgroundPlaceholder(container, '지도');
    }
  };

  // ── 부대시설 목록 ───────────────────────────────────────
  // displayOrder 는 문자열('0','1','2','4'…)로 내려오고 결번도 있다.
  // 숫자로 변환해 정렬하고, 값이 없는 항목은 뒤로 보낸다.
  // 헤더 서브메뉴 / index 카드 / facility 탭이 모두 이 순서를 쓴다.
  BaseDataMapper.prototype.getFacilities = function () {
    var list = (this.getProperty().facilities || []).slice();
    return list.sort(function (a, b) {
      var x = Number(a && a.displayOrder);
      var y = Number(b && b.displayOrder);
      if (isNaN(x) && isNaN(y)) return 0;
      if (isNaN(x)) return 1;
      if (isNaN(y)) return -1;
      return x - y;
    });
  };

  // ── 연락처 정규화 ────────────────────────────────────────
  // BFF의 property.contactPhone 은 문자열 배열(string[])로 내려온다.
  // 배포 시점 차이로 문자열/누락도 들어올 수 있으므로 셋 다 허용해 문자열 배열로 정규화한다.
  // 계약 타입(총판A/총판B/판매대행) 분기는 BFF가 판단하므로 템플릿은 받은 배열을 그대로 렌더링한다.
  BaseDataMapper.prototype.toPhoneList = function (value) {
    var fallbackPhone = '1833-9306';
    var list = [];
    if (Array.isArray(value)) {
      list = value.filter(function (v) {
        return typeof v === 'string' && v.trim();
      });
    } else if (typeof value === 'string' && value.trim()) {
      list = [value];
    }
    return list.length > 0 ? list : [fallbackPhone];
  };

  // ── SEO 메타태그 업데이트 ──────────────────────────────────────
  BaseDataMapper.prototype.updateMetaTags = function (pageSEO) {
    var hp = this.getHomepage();
    var globalSEO = (hp && hp.seo) || {};
    var finalSEO = Object.assign({}, globalSEO, pageSEO || {});

    if (Object.keys(finalSEO).length > 0) {
      this.updateSEOInfo(finalSEO);
    }
  };

  BaseDataMapper.prototype.updateSEOInfo = function (seo) {
    if (!seo) return;

    // name 기반 meta 태그를 upsert (값 없으면 태그 생성 안 함 → 빈 태그 방지)
    function upsertMetaByName(name, content) {
      if (!content) return;
      var meta = document.head.querySelector('meta[name="' + name + '"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', name);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    }

    if (seo.title) {
      var titleEl =
        document.querySelector('title[data-page-title]') || document.querySelector('title');
      if (titleEl) titleEl.textContent = seo.title;
    }

    upsertMetaByName('description', seo.description);
    upsertMetaByName('keywords', seo.keywords);
    upsertMetaByName('naver-site-verification', seo.naverSiteVerification);
    upsertMetaByName('google-site-verification', seo.googleSiteVerification);
  };

  global.BaseDataMapper = BaseDataMapper;
})(window);

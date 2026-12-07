/* ============================================================
   room-mapper.js — room.html 배선 (원본 room.html?room_id=)

   | 구간 | 소스 | data-* |
   | --- | --- | --- |
   | 히어로 배경 | 객실 사진 첫 장 (평면도 제외) | `data-room-hero` |
   | 객실 탭 | `customFields.roomtypes[]` | `data-room-tabs` |
   | 제목 / 설명 | `roomtype.name` / `pages.room[].hero.description` | `data-room-title` / `-description` |
   | 사진 슬라이더 | 객실 사진 전부 (평면도 제외) | `data-room-slides` |
   | PC 표 | `rooms[]` + `roomtype` | `data-room-table-pc` |
   | 모바일 표 | 같은 값, **열 구성이 다르다** | `data-room-table-m` |
   | 집기품목 | `rooms[].amenities` | `data-room-amenities-pc` / `-m` |
   | 이용안내 | `rooms[].roomInfo` | `data-room-info` |
   | 사진 그리드 | 객실 사진 앞 4장 | `data-room-photos` |
   | 평면도 | `roomtypes[].images[category='floorplan']` | `data-room-floorplan-section` / `-image` / `-link` |

   ⚠️ **`?room_id=` 가 없거나 못 찾으면 첫 객실로 떨어진다.** 원본은 그 경우 목록이
      뜨지만 템플릿은 목록이 layout-map.html 로 분리돼 있어 빈 페이지가 되지 않게 한다.
   ⚠️ **평면도는 히어로·슬라이더·그리드에서 뺀다** — 도면이 객실 사진 사이에 섞이면 안 된다.
   ⚠️ `toPyeong()` 은 m² → 평 변환이다. `sizePyeong` 은 **이미 평 단위**라 그대로
      넘기면 3.3 으로 또 나눠진다(21평 → 6.35평). 평 값이 있으면 변환 없이 쓴다.
   ============================================================ */
(function (global) {
  'use strict';

  var GRID_MAX = 4; // 원본 구성 — `.sub-con-img__wrap` 은 2열 그리드라 2행으로 떨어진다

  function RoomMapper() {
    BaseDataMapper.call(this);
  }
  RoomMapper.prototype = Object.create(BaseDataMapper.prototype);
  RoomMapper.prototype.constructor = RoomMapper;

  RoomMapper.prototype.getRoomId = function () {
    var m = /[?&]room_id=([^&]+)/.exec(window.location.search);
    return m ? decodeURIComponent(m[1]) : '';
  };

  // ?room_id= 로 찾고, 없거나 못 찾으면 첫 객실로 떨어진다.
  RoomMapper.prototype.getCurrentRoomtype = function () {
    var rts = this.getRoomtypes();
    if (!rts.length) return null;
    var id = this.getRoomId();
    if (!id) return rts[0];
    var found = null;
    rts.forEach(function (rt) {
      if (!found && String(rt.id) === String(id)) found = rt;
    });
    return found || rts[0];
  };

  /* 평면도를 제외한 객실 사진.
     ⚠️ **`getRoomtypeImages(rt)` 를 카테고리 없이 부르면 한 장도 안 나온다.**
        `img.category === category` 로 거르기 때문에 `undefined` 와 비교하게 된다.
        `roomtype_thumbnail` → `roomtype_interior` → `roomtype_exterior` 순으로
        모아 붙이고, URL 중복과 평면도를 걸러낸다. */
  RoomMapper.prototype.getPhotos = function (rt, skipExterior) {
    var self = this;
    var plans = this.getRoomFloorplanImages(rt).map(function (i) {
      return i && i.url;
    });
    var seen = {};
    var out = [];
    var cats = ['roomtype_interior', 'roomtype_thumbnail'];
    if (!skipExterior) cats.push('roomtype_exterior');
    // interior 가 먼저다 — 원본 슬라이더는 객실 사진을 처음부터 돈다(목록 카드 컷이 맨 앞에 서지 않게).
    cats.forEach(function (cat) {
      self.getRoomtypeImages(rt, cat).forEach(function (i) {
        if (!i || !i.url) return;
        if (plans.indexOf(i.url) !== -1) return;
        if (seen[i.url]) return;
        seen[i.url] = true;
        out.push(i);
      });
    });
    return out;
  };

  RoomMapper.prototype.mapPage = function () {
    var rt = this.getCurrentRoomtype();
    this.applyPropertyCaptions();

    if (!rt) {
      // 객실이 하나도 없으면 보여 줄 것이 없다. 헤더 ROOMS 메뉴도 비어 있는 상태다.
      window.location.replace('./404.html?from=room');
      return;
    }

    this.renderRoomTabs('[data-room-tabs]', rt.id);
    this.mapHeroAndGallery(rt);
    this.mapHeading(rt);
    this.mapTables(rt);
    this.mapInfo(rt);
    this.mapFloorplan(rt);

    if (typeof window.initRoomSwipers === 'function') window.initRoomSwipers();
  };

  /* 사진 4칸(조각컷) — 크롤러가 원본이 고른 4장을 객실 "컨셉 및 외경"(roomtype_exterior)에
     원본 순서대로 담는다. 백오피스 그 칸에서 직원이 바꾸거나 순서를 바꿀 수 있다.
     예전 데이터(2026-12-03 이전 임포트)는 4장을 interior 의 `@room_grid:N` 표시로만 담아
     "컨셉 및 외경" 칸이 비어 있었다 → 외경이 1장 이하면 예전 규칙(표시 → 슬라이더 앞 4장)을 쓴다.
     D2 · J 와 같은 방식. */
  RoomMapper.prototype.getRoomPieces = function (rt) {
    var ext = this.getRoomtypeImages(rt, 'roomtype_exterior').filter(function (i) {
      return i && i.url;
    });
    return ext.length >= 2 ? ext.slice(0, GRID_MAX) : null;
  };

  RoomMapper.prototype.mapHeroAndGallery = function (rt) {
    var self = this;
    var pieces = this.getRoomPieces(rt);
    // 조각컷을 외경에서 읽으면 슬라이더에는 외경을 섞지 않는다 (원본 슬라이더 = 객실 사진만)
    var photos = this.getPhotos(rt, !!pieces);
    if (!photos.length) photos = this.getPhotos(rt);
    // 히어로 배경은 원본이 고른 컷(room_hero 마커 사본)이 1순위 — 다른 객실 사진을 쓰는 숙소도 있다
    var heroPick = this.pickMarkedPhotos(rt.images, 'room_hero')[0];
    var first = heroPick ? heroPick.url : photos.length ? photos[0].url : '';

    document.querySelectorAll('[data-room-hero]').forEach(function (el) {
      self.setBackground(el, first, '객실 이미지');
    });

    self.renderBackgroundSlides('[data-room-slides]', photos, '객실 이미지');

    /* 사진 그리드 — 슬라이더와 같은 사진에서 앞 4장. 원본도 같은 사진을 다시 쓴다.
       ⚠️ **사진이 없어도 구간을 숨기지 않는다.** 객실에 사진은 반드시 들어가는
          자리라 업주가 넣을 곳을 알아야 한다 — 빈 칸 4개를 placeholder 로 세운다.
          (**평면도**는 반대다. 있을 수도 없을 수도 있는 자리라 구간째 숨긴다.)
          (사용자 지시 2026-09-16) */
    // 컨셉 및 외경(2장 이상) → 원본이 고른 4칸(room_grid:N 표시) → 슬라이더 앞 4장
    var picks = pieces || this.pickMarkedPhotos(rt.images, 'room_grid');
    var grid = picks.length ? picks : photos;
    var cells = grid.length ? grid.slice(0, GRID_MAX) : new Array(GRID_MAX).fill({ url: '' });
    document.querySelectorAll('[data-room-photos]').forEach(function (grid) {
      grid.style.display = '';
      self.replaceChildrenIfChanged(grid, function (box) {
        cells.forEach(function (img) {
          var cell = document.createElement('div');
          cell.className = 'img';
          self.setBackground(cell, img.url, '객실 이미지');
          box.appendChild(cell);
        });
      });
    });
  };

  // 제목 = 객실명, 설명 = pages.room[].hero.description → roomtype 설명 순
  RoomMapper.prototype.mapHeading = function (rt) {
    var self = this;
    var pages = this.getPages().room || [];
    var page = null;
    pages.forEach(function (pg) {
      if (!page && pg && String(pg.id) === String(rt.id)) page = pg;
    });
    var hero = (page && page.sections && page.sections[0] && page.sections[0].hero) || {};
    var room = this.findRoomById(rt.id) || {};

    document.querySelectorAll('[data-room-title]').forEach(function (el) {
      el.textContent = self.getRoomtypeName(rt);
    });
    document.querySelectorAll('[data-room-description]').forEach(function (el) {
      el.innerHTML = self.nl2br(self.firstText(hero.description, room.description));
    });
  };

  // 평형 문자열 — `sizePyeong` 이 있으면 그대로, 없으면 `size`(m²)를 변환한다.
  RoomMapper.prototype.pyeongText = function (room) {
    var p = Number(room && room.sizePyeong);
    if (p) return p.toFixed(2) + '평';
    var conv = this.toPyeong(room && room.size);
    return conv ? conv + '평' : '';
  };

  /* PC / 모바일 표 두 벌.
     ⚠️ 열 구성이 다르다 — 모바일은 평형이 빠지고 객실명·유형이 colspan 2 다.
     ⚠️ 유형 문자열은 `roomStructures[0]` + `totalRoomCount` 에서 만들어진다
        (`formatRoomStructure`). 둘을 시딩하지 않으면 `객실구조1/…` 플레이스홀더가 뜬다. */
  RoomMapper.prototype.mapTables = function (rt) {
    var self = this;
    var room = this.findRoomById(rt.id) || {};
    var name = this.getRoomtypeName(rt);
    var base = room.baseOccupancy || '';
    var max = room.maxOccupancy || '';
    var structure = this.formatRoomStructure(room);
    var pyeong = this.pyeongText(room);

    function cell(text, colspan, wrapSpan) {
      var td = document.createElement('td');
      if (colspan) td.colSpan = colspan;
      if (wrapSpan) {
        var sp = document.createElement('span');
        sp.textContent = text;
        td.appendChild(sp);
      } else {
        td.textContent = text;
      }
      return td;
    }

    document.querySelectorAll('[data-room-table-pc]').forEach(function (tbody) {
      tbody.innerHTML = '';
      var tr = document.createElement('tr');
      [name, base, max, structure, pyeong].forEach(function (v) {
        tr.appendChild(cell(v));
      });
      tbody.appendChild(tr);
    });

    document.querySelectorAll('[data-room-table-m]').forEach(function (tbody) {
      tbody.innerHTML = '';
      var tr = document.createElement('tr');
      tr.appendChild(cell(name, 2, true));
      tr.appendChild(cell(base));
      tr.appendChild(cell(max));
      tr.appendChild(cell(structure, 2));
      tbody.appendChild(tr);
    });

    // 집기품목 — 없으면 `<ul>` 째 숨긴다. 남기면 `집기품목 :` 만 뜬다.
    var amenities = (room.amenities || []).filter(function (a) {
      return self.cleanText(a);
    });
    var text = amenities.join(', ');
    ['pc', 'm'].forEach(function (k) {
      document.querySelectorAll('[data-room-amenities-' + k + '-wrap]').forEach(function (el) {
        el.style.display = text ? '' : 'none';
      });
      document.querySelectorAll('[data-room-amenities-' + k + ']').forEach(function (el) {
        el.textContent = text;
      });
    });
  };

  /* MAPPER: rooms[].roomInfo → `.add_room_cont`
     ⚠️ 한 덩어리 여러 줄 텍스트다. 원본은 `<li>` 를 줄마다 두고 굵게 할 줄만 `<b>` 로 감싼다.
        백오피스에 「굵게」 표시가 없으므로 **`·` 로 시작하는 줄**을 소제목으로 본다
        (원본이 실제로 그렇게 쓴다 — `· 기준인원 및 최대인원`).
     ⚠️ 값이 없으면 `<ul>` 째 숨긴다. */
  RoomMapper.prototype.mapInfo = function (rt) {
    var room = this.findRoomById(rt.id) || {};
    var lines = this.cleanText(room.roomInfo)
      .split('\n')
      .map(function (l) {
        return l.trim();
      })
      .filter(Boolean);

    document.querySelectorAll('[data-room-info]').forEach(function (ul) {
      ul.innerHTML = '';
      if (!lines.length) {
        ul.style.display = 'none';
        return;
      }
      ul.style.display = '';
      lines.forEach(function (line) {
        var li = document.createElement('li');
        if (/^[·ㆍ•]/.test(line)) {
          var b = document.createElement('b');
          b.textContent = line;
          li.appendChild(b);
        } else {
          li.textContent = line;
        }
        ul.appendChild(li);
      });
    });
  };

  /* MAPPER: roomtypes[].images[category='floorplan'] → 평면도

     ⚠️ **미노출이 기본이다.** 평면도가 없으면 구간째 숨긴다 — 객실마다 있을 수도
        없을 수도 있는 자리라 placeholder 를 세우지 않는다.
        (`layout-map` 의 배치도는 반대로 없어도 placeholder 를 세운다 —
         숙소에 하나뿐인 자리라 업주가 넣을 곳을 알아야 한다.)
     ⚠️ 제목·설명 자리가 없다. 도면 이미지 한 장이 전부다. (사용자 지시 2026-09-16)
     ⚠️ `getRoomFloorplanImages()` 가 받는 `category` 는
        `floorplan` / `roomtype_floorplan` / `room_floorplan` / `floor_plan` 이다. */
  RoomMapper.prototype.mapFloorplan = function (rt) {
    var images = this.getRoomFloorplanImages(rt).filter(function (i) {
      return i && i.url;
    });
    var url = images.length ? images[0].url : '';

    document.querySelectorAll('[data-room-floorplan-section]').forEach(function (el) {
      el.style.display = url ? '' : 'none';
    });
    if (!url) return;

    document.querySelectorAll('[data-room-floorplan-image]').forEach(function (img) {
      ImageHelpers.setImage(img, url, '평면도', function () {
        // URL 이 있는데 죽었으면 구간째 숨긴다 — 깨진 아이콘만 남는 것보다 낫다.
        document.querySelectorAll('[data-room-floorplan-section]').forEach(function (el) {
          el.style.display = 'none';
        });
      });
    });
    document.querySelectorAll('[data-room-floorplan-link]').forEach(function (a) {
      a.href = url;
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mapper = new RoomMapper();
    mapper.initialize();
    global.roomMapperInstance = mapper;
  });

  global.RoomMapper = RoomMapper;
})(window);

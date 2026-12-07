/* ============================================================
   not-found.js — 404 페이지에서 원래 페이지로 되돌아가기 (프리뷰 전용)

   `layout-map` / `nearby-attractions` 는 `sections[0].enabled === false` 면
   매퍼가 `404.html?from=<page>` 로 보낸다. 그런데 404 로 이동하고 나면 그 페이지의
   매퍼가 더 이상 없어서, 업주가 백오피스에서 다시 「노출」로 바꿔도 프리뷰가
   404 에 갇힌다.

   preview-handler 가 매핑을 끝낼 때마다 쏘는 `previewRendered` 를 듣고,
   `?from=` 페이지가 다시 켜졌으면 그 페이지로 돌려보낸다.

   ⚠️ **프리뷰(iframe)에서만 동작한다.** 실제 배포본에서는 `?from=` 이 붙어 있어도
      데이터가 한 번만 로드되므로 되돌아갈 일이 없다.
   ============================================================ */

(function (global) {
  'use strict';

  /* 404 로 보낼 수 있는 페이지 → 「다시 갈 수 있는가」 판정.
     ⚠️ 판정 기준이 두 가지다.
        `enabled` 형 — 업주가 백오피스에서 켜고 끄는 페이지(layout-map / travel).
        `데이터 유무` 형 — 객실/시설이 0개라 보낼 것이 없어서 404 로 간 경우.
          그쪽은 `enabled` 플래그가 아예 없으므로 목록 길이를 본다. */
  var RECOVERABLE = {
    'layout-map': function (data) {
      return sectionEnabled(data, 'layoutMap');
    },
    'nearby-attractions': function (data) {
      return sectionEnabled(data, 'nearbyAttractions');
    },
    room: function (data) {
      return listOf(data, 'roomtypes').length > 0;
    },
    facility: function (data) {
      var prop = (data && data.property) || {};
      return (prop.facilities || []).length > 0;
    }
  };

  function customFields(data) {
    var hp = data && data.homepage;
    return (hp && hp.customFields) || (data && data.customFields) || {};
  }

  function listOf(data, key) {
    return customFields(data)[key] || [];
  }

  function getFrom() {
    try {
      return new URLSearchParams(global.location.search).get('from') || '';
    } catch (e) {
      return '';
    }
  }

  function sectionEnabled(data, pageKey) {
    var pages = customFields(data).pages || {};
    var page = pages[pageKey];
    var section = page && page.sections && page.sections[0];
    // 섹션이 아직 안 온 상태(undefined)에서는 되돌리지 않는다 — false 일 때만 404 다
    return !!section && section.enabled !== false;
  }

  document.addEventListener('previewRendered', function (event) {
    var from = getFrom();
    var canRecover = RECOVERABLE[from];
    if (!canRecover) return;

    if (canRecover(event.detail)) {
      global.location.href = './' + from + '.html';
    }
  });
})(window);

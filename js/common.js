/* ============================================================
   common.js — 전 페이지 공통 스크립트
   원본 jejusky.kr /js/script.js 의 UI 동작을 옮긴 것.
   (대조: queensbaypension.com — 두 파일은 들여쓰기만 다르고 내용이 같다)

   - 모바일 사이드 메뉴(.aside) 열고 닫기 + `.depth_list` 아코디언
   - Swiper 4종 (히어로 / 객실 미리보기 / Landscape / 서브 상세)
   - 히어로 진행바 + 재생·정지 버튼

   ⚠️ **PC 상단 메뉴에는 JS 가 없다.** `.header:hover` 로 `.depth_box` 를 여는
      **순수 CSS 방식**이고, 항목별이 아니라 헤더에 들어가면 **6개가 한꺼번에**
      열린다(`.header:hover .hd_cont ul .depth1 .depth_box{display:block}`).
      KIDS2 의 「항목별 mouseover 로 .on 토글」과 다르다 — 핸들러를 만들면 안 된다.

   ── 원본에서 고친 것 ───────────────────────────────────
   | 무엇 | 원본 상태 | 처리 |
   | --- | --- | --- |
   | `.swiper__sub02` | `new Swiper` 를 **세 번** 만든다(special / footer / room_list). 같은 셀렉터라 **마지막 것만 살고 앞 둘은 즉시 버려진다** | 마지막 설정 한 벌로 합침 |
   | 2·3번째 `.swiper__sub02` 의 navigation | `nextEl: ".swiper-button-next"` — **문서 전역 셀렉터**다. 히어로 화살표까지 집는다 | 컨테이너로 스코프 |
   | `.swiper-progress-bar` 조작 | 역시 전역 `$(".swiper-progress-bar")` | 히어로 안쪽으로 스코프 |
   | `.aside .btn-close` 핸들러 | 핸들러는 있는데 **마크업에 `.btn-close` 가 없다.** CSS 규칙은 3벌이나 있다 → 모바일 메뉴를 **열면 닫을 수 없다** | `common/header.html` 에 닫기 버튼을 넣어 되살림 |
   | `$(this).next('.header .depth_list')` | 조상에 `.header` 가 있어야만 맞는 셀렉터라 헤더를 다른 곳에 주입하면 조용히 죽는다 | `.next('.depth_list')` 로 |

   원본에서 가져오지 않은 것:
     · **AOS** — `aos.js` / `aos.css` 를 싣는데 마크업에 `data-aos` 속성이
       **한 개도 없다**(sky 18페이지 · qb 13페이지 전수 확인). 완전히 죽었다.
     · **`.btn__top`** — CSS 규격은 있는데 두 원본 모두 마크업을 주석 처리해 뒀다.

   헤더·푸터는 header-footer-loader.js 가 fetch 로 주입하고, 객실·시설 메뉴는
   매퍼가 나중에 만든다. 그래서 동적으로 생기는 요소는 전부 이벤트 위임으로 잡는다.
   ============================================================ */

$(function () {
  // ── 모바일 사이드 메뉴 열기 ────────────────────────────
  // `.aside .aisde_inner .btn_menu`(원본 오타 클래스 그대로) 를 누르면 패널이 열린다.
  // ⚠️ `.aside_box.on` 이 `position:fixed` 라 열린 동안 본문 스크롤을 잠근다.
  $(document).on('click', '.aside .aisde_inner .btn_menu', function (e) {
    e.preventDefault();
    $('.aside .aside_box').addClass('on');
    $('html, body').css({ overflow: 'hidden', height: '100%' });
  });

  // ── 모바일 사이드 메뉴 닫기 ────────────────────────────
  // 원본 핸들러가 찾던 `.btn-close` 를 마크업에 되살렸다(위 표 참고).
  $(document).on('click', '.aside .btn-close', function (e) {
    e.preventDefault();
    $('.aside .aside_box').removeClass('on');
    $('html, body').css({ overflow: '', height: '' });
  });

  // ── 모바일 메뉴 아코디언 ───────────────────────────────
  // `.aside_box .depth1` 을 누르면 바로 다음 `.depth_list` 만 열고 나머지는 닫는다.
  // ⚠️ `.depth_list` 는 `display:none` ↔ `.on{display:block}` 클래스 방식이다.
  //    slideToggle 로 바꾸면 인라인 `display` 가 남아 `.on` 규칙과 어긋난다.
  $(document).on('click', '.aside .aside_box .depth1', function () {
    var $list = $(this).next('.depth_list');
    $('.aside .aside_box .depth_list').not($list).removeClass('on');
    $list.toggleClass('on');
  });
});

/* ============================================================
   Swiper 공용 헬퍼 (전 템플릿 공통본)
   매퍼가 슬라이드를 동적 생성한 뒤 호출되므로, 같은 컨테이너에
   이미 인스턴스가 있으면 destroy 후 재생성한다.
   ============================================================ */
window.TplSwiper = (function () {
  var instances = {};

  function init(key, selector, options) {
    var el = document.querySelector(selector);
    if (!el) return null;

    // 슬라이드가 하나도 없으면 초기화하지 않는다 (매핑 전/데이터 없음)
    var slides = el.querySelectorAll('.swiper-slide');
    var slideCount = slides.length;
    if (!slideCount) return null;

    /* ⚠️ **내용이 그대로면 다시 만들지 않는다.**
       이 템플릿은 매핑이 **두 번** 돈다(`base-mapper.initialize()` 한 번,
       `preview-handler` 가 데이터를 받고 한 번). 두 번 다 같은 슬라이드를 다시 그리고
       Swiper 를 destroy 후 재생성하는데, 그 과정에서 **재생 위치와 autoplay 타이머가
       초기화된다.** 화면에서는 첫 장이 뜬 뒤 멈췄다가 다시 첫 장으로 돌아간 것처럼 보인다.

       슬라이드 목록의 지문(개수 + 배경 URL)을 비교해서 같으면 **살아 있는 인스턴스를
       그대로 쓴다.** 데이터가 실제로 바뀐 프리뷰 재렌더에서만 새로 만든다. */
    var sig = slideCount + '|';
    for (var i = 0; i < slideCount; i++) {
      // ⚠️ 이 스킨의 슬라이드는 **배경 이미지가 전부**다(`<img>` 도 `data-name` 도 없다).
      //    배경이 비어 있으면(placeholder 등) 순번으로 대신한다.
      sig += (slides[i].style.backgroundImage || i) + ',';
    }
    /* ⚠️ 지문이 같아도 **노드가 그대로인지까지 확인해야 한다.**
       매퍼가 슬라이드를 다시 그리면 내용(배경 URL)은 같아도 **노드는 새것**이다.
       그때 옛 인스턴스를 그대로 두면 **떨어져 나간 노드를 붙잡은 채**로 남아
       화면의 새 슬라이드에는 폭·transform 이 안 박힌다 — 분수만 돌고 사진은 안 넘어간다.
       (실제로 그렇게 깨뜨렸다가 잡았다. 2026-09-16) */
    var alive = instances[key];
    if (
      alive &&
      alive.__tplSig === sig &&
      el.swiper === alive &&
      alive.slides &&
      alive.slides.length === slideCount &&
      alive.slides[0] === slides[0]
    ) {
      return alive;
    }

    /* ⚠️ **같은 컨테이너에 붙어 있는 인스턴스를 빠짐없이 떼어내야 한다.**
       이 템플릿은 매핑이 **두 번** 돈다(`base-mapper.initialize()` 한 번,
       `preview-handler` 가 데이터를 받고 한 번). 그때마다 매퍼가 `.swiper-wrapper` 의
       `innerHTML` 을 비우고 슬라이드를 새로 만든 뒤 여기로 온다.

       우리 레지스트리(`instances[key]`)만 보면 놓치는 경우가 있다 — 키가 다르거나,
       앞선 destroy 가 **떨어져 나간 슬라이드 위에서 예외를 던지고 조용히 삼켜지면**
       인스턴스가 남는다. 그러면 **두 Swiper 가 한 컨테이너를 서로 당겨서**
       한쪽은 다음 장으로 넘기고 다른 쪽은 1번으로 되돌린다
       — 화면에서는 「1번 → 멈춤 → 다시 1번」으로 보인다.

       Swiper 8 은 인스턴스를 엘리먼트에 `el.swiper` 로 달아 두므로 그것도 함께 본다. */
    var stale = [instances[key], el.swiper];
    stale.forEach(function (sw) {
      if (!sw) return;
      try {
        sw.destroy(true, true);
      } catch {
        /* 이미 파괴됐거나 DOM 이 갈린 인스턴스는 무시 */
      }
    });
    delete instances[key];

    var opts = options || {};

    // loop 는 화면에 보이는 수보다 슬라이드가 많아야 정상 동작한다.
    // 부족한 상태로 켜면 Swiper 가 레이아웃을 못 잡거나 예외를 던진다.
    var perView = Number(opts.slidesPerView) || 1;
    if (opts.loop && slideCount <= perView) {
      var relaxed = {};
      Object.keys(opts).forEach(function (k) {
        relaxed[k] = opts[k];
      });
      relaxed.loop = false;
      opts = relaxed;
    }

    // 넘길 슬라이드가 없을 때 숨길 대상 (Swiper 옵션이 아니므로 분리해 둔다)
    var lockHide = opts.lockHide;
    if (lockHide) {
      var cleaned = {};
      Object.keys(opts).forEach(function (k) {
        if (k !== 'lockHide') cleaned[k] = opts[k];
      });
      opts = cleaned;
    }

    /* ⚠️ **컨테이너 폭이 나중에 바뀌면 슬라이드 폭이 어긋난다.**
       Swiper 는 생성 시점에 컨테이너를 재서 슬라이드 폭을 **인라인 style 로 박아 둔다.**
       그 뒤에 폭이 달라지면(세로 스크롤바가 생겨 뷰포트가 좁아짐, 위쪽 사진이 로드되며
       레이아웃이 확정됨, 히어로가 `padding-bottom:45%` 비율 박스라 폭에 높이가 딸려 옴 …)
       **처음 잰 폭이 그대로 남아 오른쪽에 다음 장이 삐져 보인다.**
       슬라이드가 컨테이너보다 좁으니 한 장 넘겨도 조금밖에 안 밀려서
       「다음 장도 같은 사진」처럼 보이기도 한다.

       `observer` 로 DOM 변화를, `observeParents` 로 조상 크기 변화를 감시하게 하고,
       이미지가 다 로드된 뒤 `update()` 로 한 번 더 재게 한다. */
    var watched = {};
    Object.keys(opts).forEach(function (k) {
      watched[k] = opts[k];
    });
    watched.observer = true;
    watched.observeParents = true;
    opts = watched;

    // 한 슬라이더가 실패해도 같은 페이지의 나머지 초기화까지 멈추면 안 된다.
    try {
      instances[key] = new Swiper(selector, opts);
    } catch (e) {
      console.error('[TplSwiper] init failed:', key, selector, e);
      return null;
    }

    // 이미지 로드까지 끝난 뒤 한 번 더 재측정한다(`load` 가 이미 지났으면 즉시).
    (function (sw) {
      function remeasure() {
        try {
          if (sw && !sw.destroyed) sw.update();
        } catch {
          /* 이미 파괴된 인스턴스 무시 */
        }
      }
      if (document.readyState === 'complete') setTimeout(remeasure, 0);
      else window.addEventListener('load', remeasure, { once: true });
    })(instances[key]);

    instances[key].__tplSig = sig;
    if (lockHide) bindLockHide(instances[key], lockHide);
    return instances[key];
  }

  // 슬라이드가 화면에 다 들어와 넘길 게 없으면 컨트롤 영역을 숨긴다.
  // Swiper 의 watchOverflow(기본 on)가 그 상태를 isLocked / lock·unlock 으로 알려준다.
  // 브레이크포인트마다 slidesPerView 가 달라 잠김 여부가 바뀌므로 resize 에도 다시 본다.
  //
  // ⚠️ 이 스킨은 좌우 화살표가 **한 래퍼로 묶여 있지 않고 형제로 흩어져 있다**
  //    (`.main-con-2__wrap > .swiper-button-prev` + `.swiper-button-next`).
  //    그래서 셀렉터 하나가 여러 요소를 집을 수 있고, 전부 함께 숨겨야 한다.
  function bindLockHide(swiper, selector) {
    var targets = document.querySelectorAll(selector);
    if (!targets.length || !swiper) return;

    function sync() {
      var hidden = swiper.isLocked;
      Array.prototype.forEach.call(targets, function (t) {
        t.style.display = hidden ? 'none' : '';
      });
    }

    swiper.on('lock', sync);
    swiper.on('unlock', sync);
    swiper.on('resize', sync);
    sync();
  }

  /* ── 메인 히어로 — `.main-visual__wrap` ─────────────────
     원본: slidesPerView 1 / spaceBetween 20 / autoplay 5000 / speed 500 /
           pagination type:'fraction' / prev·next.

     ⚠️ 페이지네이션은 `type:'fraction'`(01 / 21 꼴)이다. bullet 로 바꾸면
        `.main-visual__wrap .swiper-pagination` CSS 가 통째로 어긋난다.
     ⚠️ 슬라이드는 `<img>` 가 아니라 **인라인 `background` 그 자체**다.

     진행바(`.swiper-progress-bar`)는 CSS 애니메이션이고 JS 는 클래스만 붙였다 뗀다.
       `.active`  — 폭 0 으로 되돌림(전환 시작)
       `.animate` — autoplay delay 만큼 폭을 늘림(전환 끝난 뒤)
     원본은 이 둘을 문서 전역 `$('.swiper-progress-bar')` 로 집는다. 서브 페이지의
     `.view` 히어로에도 같은 요소가 있어 간섭하므로 래퍼 안쪽으로 스코프했다.
     ------------------------------------------------------ */
  function initMainVisual(key, root) {
    var scope = root || '.main-visual__wrap';
    var $bar = $(scope).find('.swiper-progress-bar');

    /* ⚠️ **클래스를 뗐다 붙이는 것만으로는 CSS transition 이 재시작되지 않는다.**
       같은 틱 안에서 `removeClass().addClass()` 를 하면 브라우저가 중간 상태를
       계산하지 않아 **진행 중이던 5초 애니메이션이 그대로 이어진다.**

       이게 실제로 문제가 됐다 — 이 템플릿은 매핑이 **두 번** 돈다
       (`base-mapper.initialize()` 한 번, `preview-handler` 가 데이터를 받고 한 번).
       그때마다 Swiper 가 destroy 후 재생성되는데, 진행바만 첫 인스턴스 시각 기준으로
       계속 차 있어서 **첫 슬라이드(1→2)에서만 바가 먼저 꽉 차고 잠시 멈춘 뒤**
       화면이 넘어갔다. 둘째 슬라이드부터는 `slideChange` 이벤트가 다시 잡아 줘서 멀쩡했다.

       `offsetWidth` 를 읽어 강제 리플로우를 한 번 끼워 넣으면 브라우저가 「폭 0」 상태를
       실제로 계산하고, 그 다음 클래스 추가가 새 transition 으로 시작된다. */
    function resetBar() {
      $bar.removeClass('animate active');
      $bar.each(function () {
        void this.offsetWidth;
      });
    }

    var sw = init(key || 'main-visual', scope + ' .swiper-container', {
      slidesPerView: 1,
      spaceBetween: 20,
      speed: 500,
      autoplay: { delay: 5000, disableOnInteraction: false },
      pagination: { el: scope + ' .swiper-pagination', type: 'fraction' },
      navigation: {
        nextEl: scope + ' .swiper-button-next',
        prevEl: scope + ' .swiper-button-prev'
      },
      // 사진이 1장이면 넘길 게 없으므로 컨트롤 줄을 숨긴다 (원본에 없는 템플릿 추가분)
      lockHide: scope + ' .util-box',
      on: {
        init: function () {
          resetBar();
          $bar.addClass('animate active');
        },
        slideChangeTransitionStart: function () {
          resetBar();
          $bar.addClass('active');
        },
        slideChangeTransitionEnd: function () {
          $bar.addClass('animate');
        }
      }
    });

    // 재생 / 일시정지. `.on` 이 붙은 상태가 「멈춰 있음」이다(원본 규약).
    $(document)
      .off('click.tplStop', scope + ' .swiper-button-stop')
      .on('click.tplStop', scope + ' .swiper-button-stop', function () {
        if (!sw || !sw.autoplay) return;
        var $btn = $(this);
        if ($btn.hasClass('on')) {
          sw.autoplay.start();
          // 재생은 **처음부터** 다시 찬다 — autoplay 도 delay 를 새로 세기 때문이다.
          // (리플로우 없이 `animate` 만 붙이면 멈춘 자리에서 이어져 타이머와 어긋난다)
          resetBar();
          $bar.addClass('animate active');
          $btn.removeClass('on');
        } else {
          sw.autoplay.stop();
          $bar.removeClass('animate');
          $btn.addClass('on');
        }
      });

    return sw;
  }

  /* ── 객실 미리보기 — `.swiper-con-2` ────────────────────
     원본: slidesPerView 1 / 1025px 이상 'auto' / spaceBetween 10→20 /
           autoplay 3000 / speed 500. 화살표는 컨테이너 **밖**
           (`.main-con-2__wrap .swiper-button-*`)에 있다.

     ⚠️ 1025px 이상에서 `slidesPerView:'auto'` 다 — 카드 폭을 CSS 가 정한다
        (`.swiper-con-2 .swiper-slide{width:…}`). 숫자로 바꾸면 카드가 늘어난다.
     ------------------------------------------------------ */
  function initRoomPreview(key, root) {
    var scope = root || '.main-con-2__wrap';
    // 객실이 2개 이하이면 슬라이더를 걸지 않고 카드를 고정 배치한다 (아래 freezeRoomList)
    if (
      freezeRoomList(
        key || 'room-preview',
        scope + ' .swiper-con-2 .swiper-container',
        scope + ' .swiper-button-prev, ' + scope + ' .swiper-button-next'
      )
    )
      return null;
    return init(key || 'room-preview', scope + ' .swiper-con-2 .swiper-container', {
      slidesPerView: 1,
      spaceBetween: 10,
      speed: 500,
      autoplay: { delay: 3000, disableOnInteraction: false },
      breakpoints: { 1025: { slidesPerView: 'auto', spaceBetween: 20 } },
      navigation: {
        nextEl: scope + ' .swiper-button-next',
        prevEl: scope + ' .swiper-button-prev'
      },
      lockHide: scope + ' .swiper-button-prev, ' + scope + ' .swiper-button-next'
    });
  }

  /* ── 객실 카드 고정 배치 — 객실이 ROOM_STATIC_MAX(2)개 이하일 때 ─────
     「객실 2개 이하일 때 슬라이더 미노출」 요청(2026-12-07, queensbaypension).
     2개 이하이면 Swiper 를 아예 만들지 않고 `.tpl-room-static` 으로 CSS 가 배치한다
     (PC 는 슬라이더와 같은 370px 카드 나란히 / 1024px 이하는 세로로 쌓기 —
      style.css 「객실 카드 고정 배치」). 화살표는 숨긴다.
     슬라이드가 없거나(매핑 전) 3개 이상이면 false — 평소처럼 슬라이더를 만든다.
     ⚠️ 미리보기에서 객실 수가 바뀌어 다시 불릴 수 있어 이전 인스턴스·클래스를 매번 정리한다.
     ------------------------------------------------------ */
  var ROOM_STATIC_MAX = 2;
  function freezeRoomList(key, selector, arrows) {
    var el = document.querySelector(selector);
    if (!el) return false;
    var count = el.querySelectorAll('.swiper-slide').length;
    var freeze = count > 0 && count <= ROOM_STATIC_MAX;
    el.classList.toggle('tpl-room-static', freeze);
    if (!freeze) {
      document.querySelectorAll(arrows).forEach(function (a) {
        a.style.display = '';
      });
      return false;
    }
    [instances[key], el.swiper].forEach(function (sw) {
      if (!sw) return;
      try {
        sw.destroy(true, true);
      } catch {
        /* 이미 파괴된 인스턴스 무시 */
      }
    });
    delete instances[key];
    document.querySelectorAll(arrows).forEach(function (a) {
      a.style.display = 'none';
    });
    return true;
  }

  /* ── Landscape — `.swiper.landscape` ────────────────────
     원본: slidesPerView 1 / 1025px 이상 2 / spaceBetween 20 /
           pagination type:'progressbar' / autoplay 3000 / speed 500.
     ⚠️ 여기 페이지네이션은 **progressbar** 다. 히어로의 fraction 과 다르다.
     ------------------------------------------------------ */
  function initLandscape(key, root) {
    var scope = root || '.landscape';
    return init(key || 'landscape', scope + ' .swiper-container', {
      slidesPerView: 1,
      spaceBetween: 20,
      speed: 500,
      autoplay: { delay: 3000, disableOnInteraction: false },
      breakpoints: { 1025: { slidesPerView: 2 } },
      pagination: { el: scope + ' .swiper-pagination', type: 'progressbar' }
    });
  }

  /* ── 서브 상세 갤러리 — `.swiper__sub02` ────────────────
     객실 상세 / 시설 상세의 사진 슬라이더다.
     원본은 같은 셀렉터로 Swiper 를 세 번 만들고 **마지막 것만 산다.**
     그 마지막 설정이 이것이다 — slidesPerView 1 / spaceBetween 20 /
     autoplay 3000 / speed 500 / loop.
     ⚠️ 화살표는 컨테이너 **밖**의 형제다(`.sub02-con-2 .swiper-button-*`).
     ------------------------------------------------------ */
  function initSubGallery(key, root) {
    var scope = root || '.sub02-con-2';
    return init(key || 'sub-gallery', scope + ' .swiper__sub02', {
      loop: true,
      slidesPerView: 1,
      spaceBetween: 20,
      speed: 500,
      autoplay: { delay: 3000, disableOnInteraction: false },
      navigation: {
        nextEl: scope + ' .swiper-button-next',
        prevEl: scope + ' .swiper-button-prev'
      },
      lockHide: scope + ' .swiper-button-prev, ' + scope + ' .swiper-button-next'
    });
  }

  return {
    init: init,
    initMainVisual: initMainVisual,
    initRoomPreview: initRoomPreview,
    initLandscape: initLandscape,
    initSubGallery: initSubGallery,
    instances: instances
  };
})();

/**
 * Image Helpers
 * Utility functions for image handling and placeholder management
 */

var ImageHelpers = {
  // ── placeholder 색 (t-template-KIDS2 스킨) ──────────────
  // ⚠️ 기본값은 회색(#f0f0f0 / #999)인데 이 스킨은 코랄 계열이라 매핑 전 화면이
  //    통째로 회색 덩어리가 된다. 스킨 톤으로 맞춘다.
  //      바탕 #fcf4f0 (`.main_bnr li:before` 와 같은 연한 코랄)
  //      글씨 #bd9c8c (`.title_box .sub_txt` 흐린 코랄)
  //      점선 #e5a280 (`.main_bnr li:after` 점선과 같은 색)
  PLACEHOLDER_BG: '#fcf4f0',
  PLACEHOLDER_FG: '#bd9c8c',
  PLACEHOLDER_LINE: '#e5a280',

  // Empty image SVG placeholder
  EMPTY_IMAGE_SVG: null, // 아래에서 buildPlaceholderSvg 로 채운다

  /**
   * 커스텀 라벨 텍스트를 가진 placeholder SVG 생성 (이미지 없을 때 매핑 위치 안내용)
   * @param {string} text - 표시할 라벨 텍스트
   * @returns {string} data URI
   */
  buildPlaceholderSvg: function (text, opts) {
    var o = opts || {};
    var label = text || 'No Image';
    var W = o.w || 800,
      H = o.h || 600;

    /* 글씨 크기.
       ⚠️ **자리마다 `fontRatio` 를 찍어 맞추는 방식은 못 쓴다.** SVG 는 요소에 맞춰
          늘어나므로 화면에 찍히는 글씨는 `fontRatio × 캔버스높이 × 배율` 이고,
          그 배율은 요소의 **크기와 비율**에 따라 제각각이다. 실제로 객실 사진 그리드에서
          `0.12` 가 60px 로 부풀어 칸을 덮었다.

       그래서 **캔버스를 요소 크기로 잡고**(아래 `applyPlaceholder` /
       `applyBackgroundPlaceholder` 가 재서 넘긴다) 글씨를 px 로 직접 정한다.
       배율이 1 이 되므로 `fs` 가 곧 화면 크기다. 짧은 변의 9% 를 쓰되 12~28px 로 묶어
       작은 칸에서도 읽히고 큰 자리에서도 과하지 않게 한다.
       ⚠️ `fontRatio` 를 명시로 넘기면 그 값이 이긴다 — 로고 슬롯처럼 아주 납작한
          자리에서 비율을 키워야 할 때 쓴다. */
    var fs = o.fontRatio
      ? Math.round(H * o.fontRatio)
      : Math.max(12, Math.min(28, Math.round(Math.min(W, H) * 0.09)));

    var pad = Math.round(Math.min(W, H) * 0.04);
    var dash = Math.max(4, Math.round(Math.min(W, H) * 0.02));

    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      W +
      '" height="' +
      H +
      '">' +
      '<rect width="' +
      W +
      '" height="' +
      H +
      '" fill="' +
      ImageHelpers.PLACEHOLDER_BG +
      '"/>' +
      // 매핑 자리임을 알리는 점선 테두리 — 스킨의 `.main_bnr li:after` 와 같은 표현
      '<rect x="' +
      pad +
      '" y="' +
      pad +
      '" width="' +
      (W - pad * 2) +
      '" height="' +
      (H - pad * 2) +
      '" fill="none" stroke="' +
      ImageHelpers.PLACEHOLDER_LINE +
      '" stroke-width="2" stroke-dasharray="' +
      dash +
      ' ' +
      Math.round(dash * 0.8) +
      '"/>' +
      '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" ' +
      'font-family="sans-serif" font-size="' +
      fs +
      '" fill="' +
      ImageHelpers.PLACEHOLDER_FG +
      '">' +
      label +
      '</text></svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  },

  /**
   * 요소 크기를 재서 placeholder 캔버스 크기로 돌려준다.
   *
   * ⚠️ 캔버스를 요소와 같은 크기로 만들면 SVG 배율이 1 이 되어 **글씨 크기가
   *    화면 크기와 일치**한다. 자리마다 비율을 찍어 맞출 필요가 없어진다.
   * ⚠️ 매핑 시점에 아직 레이아웃이 안 잡혀 0 이 나오는 자리가 있다(숨겨진 구간 등).
   *    그때는 기존 기본값(800×600)으로 떨어뜨린다.
   * ⚠️ 호출자가 `w`/`h`/`fontRatio` 를 명시로 넘기면 그것이 이긴다.
   */
  fitCanvas: function (element, opts) {
    var o = opts || {};
    if (o.w && o.h) return o;
    var rect = element && element.getBoundingClientRect ? element.getBoundingClientRect() : null;
    var w = rect ? Math.round(rect.width) : 0;
    var h = rect ? Math.round(rect.height) : 0;
    if (w < 40 || h < 40) return o;
    var out = {};
    Object.keys(o).forEach(function (k) {
      out[k] = o[k];
    });
    out.w = w;
    out.h = h;
    return out;
  },

  /**
   * Apply placeholder to an image element
   * @param {HTMLImageElement} imgElement - The image element to apply placeholder to
   * @param {string} [text] - 표시할 라벨 텍스트 (없으면 기본 "No Image")
   * @param {{w?:number,h?:number,fontRatio?:number}} [opts] - 캔버스/글씨 비율
   */
  applyPlaceholder: function (imgElement, text, opts) {
    if (!imgElement) return;
    imgElement.src = text
      ? ImageHelpers.buildPlaceholderSvg(text, ImageHelpers.fitCanvas(imgElement, opts))
      : ImageHelpers.EMPTY_IMAGE_SVG;
    imgElement.alt = text || 'No Image Available';
    imgElement.classList.add('empty-image-placeholder');
  },

  /**
   * Apply placeholder to a background-image element (배경 이미지 요소용)
   * @param {HTMLElement} element - The element to apply the background placeholder to
   * @param {string} [text] - 표시할 라벨 텍스트 (없으면 기본 "No Image")
   */
  /**
   * <img> 에 URL 을 물리면서 **로드 실패까지** 처리한다.
   *
   * applyPlaceholder 는 "URL 이 아예 없을 때"만 막아 준다.
   * URL 은 있는데 404/차단이면 브라우저가 깨진 이미지 아이콘 + alt 텍스트를 그린다.
   * 크롤링으로 받은 원본 경로가 이미 사라진 숙소가 실제로 있어서(호스팅 이전 등)
   * 그 경우에도 placeholder 로 떨어지게 한다.
   *
   * @param {HTMLImageElement} imgElement
   * @param {string} url - 없으면 바로 placeholder
   * @param {string} [text] - placeholder 라벨 겸 alt
   * @param {Function} [onFail] - placeholder 대신 쓸 폴백 (로고의 텍스트 폴백 등)
   */
  setImage: function (imgElement, url, text, onFail, opts) {
    if (!imgElement) return;
    imgElement.onerror = null;

    if (!url) {
      if (onFail) onFail();
      else ImageHelpers.applyPlaceholder(imgElement, text, opts);
      return;
    }

    imgElement.onerror = function () {
      // placeholder 는 data URI 라 다시 실패하지 않지만, 재진입은 막아 둔다
      imgElement.onerror = null;
      if (onFail) onFail();
      else ImageHelpers.applyPlaceholder(imgElement, text, opts);
    };
    imgElement.classList.remove('empty-image-placeholder');
    imgElement.alt = text || '';
    imgElement.src = url;
  },

  applyBackgroundPlaceholder: function (element, text, opts) {
    if (!element) return;
    // EMPTY_IMAGE_SVG는 공백/큰따옴표를 포함하므로 url()에 작은따옴표로 감싸야 CSS 파싱됨
    var svg = text
      ? ImageHelpers.buildPlaceholderSvg(text, ImageHelpers.fitCanvas(element, opts))
      : ImageHelpers.EMPTY_IMAGE_SVG;
    element.style.backgroundImage = "url('" + svg + "')";
    element.style.backgroundColor = ImageHelpers.PLACEHOLDER_BG;
    element.style.backgroundRepeat = 'no-repeat';
    element.style.backgroundPosition = 'center';
    /* ⚠️ `cover` 가 아니라 `contain` 이다. 캔버스를 요소 비율로 맞췄어도 `cover` 는
       반올림 오차만큼 잘라내고, 비율을 못 잰 폴백(800×600)에서는 라벨이 통째로
       잘려 나간다 — 안내 구실을 못 한다. */
    element.style.backgroundSize = 'contain';
    element.classList.add('empty-image-placeholder');
  }
};

// Ensure ImageHelpers is available globally
// 기본 placeholder 는 라벨 없는 형태로 한 번만 만들어 둔다
ImageHelpers.EMPTY_IMAGE_SVG = ImageHelpers.buildPlaceholderSvg('No Image');

window.ImageHelpers = ImageHelpers;

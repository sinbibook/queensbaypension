# Data Mapping 정의서 — t-template-KIDS3

`standard-template-data.json` 기준 HTML 의 `data-*` 속성 매핑 정의.

원본 디자인: [jejusky.kr](https://jejusky.kr/) (정본) / 동일 계열 대조: [queensbaypension.com](https://queensbaypension.com/)

두 사이트는 같은 트립일레븐 원본의 **완전히 동일한 스킨**이다.
`reset.css` 는 빈 줄 하나 차이, `script.js` 는 들여쓰기만 다르고, `style.css` 는
52.5KB / 54.0KB 인데 diff 가 **업체별 수치 몇 줄과 객실 수만큼 늘어난 `nth-child` 셀렉터**뿐이다.
색도 완전히 같다 — 상위 4색의 **출현 빈도까지** 일치한다.

## 베이스 선정 — KIDS2 는 「구조」만 가져왔다

원본 `style.css` 의 셀렉터 360개를 기존 템플릿 전부와 교집합으로 비교했다.

| 템플릿             | 공통 셀렉터 | 비고                                        |
| ------------------ | ----------- | ------------------------------------------- |
| I / H / F / C2 / A | 13          | `body` · `a` · `img` 같은 **기본 셀렉터뿐** |
| PET / KIDS2        | 12          | 〃                                          |

⚠️ **CSS 재사용 교집합이 사실상 0이다.** KIDS2 의 리우네 스킨(`.main_visual` ·
`.about_bnr` · `.sub_wide_visual`)과 이 스킨(`.main-con-N` · `.item__wrap` · BEM)은
같은 트립일레븐이지만 **다른 세대**다.

그래서 KIDS2 에서 가져온 것은 **구조뿐**이다 —
`common/header.html` · `common/footer.html` 과 각 페이지 HTML 의 뼈대, `data-*` 배선 규약,
페이지 세트, JSON 스키마, 린트/포맷 설정, 스모크 틀.
**CSS · JS · 매퍼는 전부 새로 썼다.** (사용자 지시 2026-09-16)

|         | 구조로 유지                                                                                                                                  | 새로 작성                                                                                    |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| JS 코어 | `base-mapper` 의 데이터 접근·가공 API(JSON 계약) · `image-helpers` · `popup` · `kakao-maps-sdk` · `preview-handler` · `header-footer-loader` | `base-mapper` 의 `renderRoomTabs` / `renderRoomSlides`(마크업 생성기), `renderKakaoMap` 신설 |
| 매퍼    | —                                                                                                                                            | `data-mapper/pages/*.js` **9종 전부**                                                        |
| UI JS   | —                                                                                                                                            | `js/common.js` (원본 `script.js` 기준)                                                       |
| CSS     | —                                                                                                                                            | `reset.css` · `style.css` · `theme.css` **전부**                                             |
| HTML    | 페이지 세트 · `data-*` 규약 · 로더 골격                                                                                                      | 전 페이지 마크업                                                                             |

## 원본 페이지 → 템플릿 파일명

| 원본 (jejusky.kr)      | 템플릿                    | 데이터 소스                                  |
| ---------------------- | ------------------------- | -------------------------------------------- |
| `index.html`           | `index.html`              | `pages.index.sections[0]`                    |
| `about.html`           | `main.html`               | `pages.main.sections[0]`                     |
| `view.html` (외경보기) | `main.html` **에 흡수**   | `property.images[0].exterior`                |
| `room.html` 목록       | `layout-map.html`         | `pages.layoutMap.sections[0]`                |
| `room.html?room_id=`   | `room.html?room_id=`      | `pages.room[]` + `roomtypes[]` + `rooms[]`   |
| `special1~11.html`     | `facility.html?id=`       | `property.facilities[]` + `pages.facility[]` |
| `reservation.html`     | `reservation.html`        | `pages.reservation.sections[0]` + `property` |
| `travel.html`          | `nearby-attractions.html` | `pages.nearbyAttractions.sections[0]`        |
| `traffic.html`         | `directions.html`         | `pages.directions.sections[0]` + `property`  |
| —                      | `404.html`                | 공통본 (스킨 맞춤 제작)                      |

원본 메뉴는 `ABOUT / ROOMS / SPECIAL / RESERVE / TRAVEL / LOCATION` 6개다.
원본 객실 id — sky `23043~23049`(7실). 원본 시설 — sky 11개 / qb 6개.

---

## ⚠️ 이 스킨에서 가장 많이 틀리는 것 세 가지

### 1. CSS 의 `url()` 은 **`styles/` 기준**이다

```
CSS  url()          → ../images/common/…   (스타일시트 기준)
HTML 인라인 style   → images/common/…      (페이지=루트 기준)
JS                  → ./images/common/…    (페이지=루트 기준)
```

같은 그림인데 접두가 셋 다 다르다. 헷갈려서 CSS 에 `images/common/…` 이라고 쓰면
`/styles/images/common/…` 으로 풀려 **조용히 404** 가 난다 —
배경 이미지라 콘솔에 아무것도 안 남고 그냥 안 그려진다.

실제로 이식 중 **CSS 17곳이 통째로 404** 였고, `.main-con-2__wrap::before` 의
남색 배경이 안 나와서야 발견했다. `.smoke-assets.cjs` 가 이 부류를 전수로 잡는다.

### 2. 색이 **4주기로 돈다** — 자리마다 이름이 다르다

| 자리                    | 클래스                                                       | 주기  |
| ----------------------- | ------------------------------------------------------------ | ----- |
| index Special Point     | `.item.yellow` / `.orange` / `.skyblue` / `.deppblue`        | 4     |
| 시설 상세               | `.icon`/`.icon2~4` + `.num`/`.num2~4` + `.title`/`.title2~4` | 4     |
| 주변여행지 라벨         | `.label.yellow` / `.pink` / `.skyblue` / `.blue`             | 4     |
| 객실 카드 라벨·오버레이 | `:nth-child(3n+1 / 3n+2 / 3n)`                               | **3** |

⚠️ **orange↔pink, deppblue↔blue 로 이름이 갈린다.** 섞어 쓰면 규칙이 없는 클래스라
색이 통째로 빠진다.
⚠️ 시설 상세는 `.icon2` 안의 번호가 `.num2` 여야 한다 — **접미가 짝으로 쓰이는 규칙**이다.

### 3. 죽은 CSS 가 많다 — 「만들어 두고 연결 안 한 것」

원본은 규격을 CSS 에 써 놓고 마크업을 그 자리에 두지 않은 곳이 여럿이다.
아래 것들은 **마크업을 CSS 에 맞춰 되살렸다.**

| 무엇                | 원본 상태                                                                                                                                     | 처리                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `.aside .btn-close` | `script.js` 에 핸들러가 있고 CSS 규칙이 **3벌**인데 마크업만 없다 → 모바일 메뉴를 **열면 닫을 수 없다**                                       | 닫기 버튼을 넣어 되살림 (CSS 중복 3벌 → 1벌) |
| `.button__wrap`     | CSS 는 `.swiper-con-2 .button__wrap` 안쪽을 겨냥하는데 마크업은 **형제**다 → 화살표 규격이 통째로 죽고 Swiper 기본 흰 화살표가 카드 위에 뜬다 | `.swiper-con-2` 안으로 이동                  |
| `.ft_kakao`         | 상담 버튼 규격 4벌이 있는데 두 원본 다 마크업이 없다. qb 는 대신 `#talk_custom_button` 에 인라인 `position:fixed` 를 박아 쓴다                | `.ft_kakao` 를 되살리고 인라인 쪽을 버림     |
| `.footer .logo`     | Recipekorea/#999 규칙이 있는데 `<a>` 에 class 가 없어 **두 원본 모두 죽어 있다**                                                              | class 를 붙여 되살림                         |

### ⚠️ 매핑이 **두 번** 돈다 — 슬라이더가 여기에 걸린다

`base-mapper.initialize()` 가 한 번, `preview-handler` 가 데이터를 받고 또 한 번
`mapPage()` 를 부른다. 두 번 다 매퍼가 `.swiper-wrapper` 를 비우고 슬라이드를 새로 그린다.

그대로 두면 **Swiper 가 destroy 후 재생성되면서 재생 위치와 autoplay 타이머가 초기화된다.**
화면에서는 「첫 장이 뜬 뒤 멈췄다가 다시 첫 장」처럼 보인다.

`TplSwiper.init()` 이 두 가지로 막는다.

|                      | 내용                                                                                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **지문 비교**        | 슬라이드 개수 + 배경 URL 로 지문을 만들어 **같으면 재생성하지 않고 살아 있는 인스턴스를 그대로 쓴다.** 데이터가 실제로 바뀐 프리뷰 재렌더에서만 새로 만든다 |
| **`el.swiper` 정리** | 레지스트리뿐 아니라 엘리먼트에 남은 인스턴스도 떼어낸다. 둘이 살아남으면 **한 컨테이너를 서로 당겨** 한쪽은 넘기고 한쪽은 되돌린다                          |

⚠️ 진행바도 같은 이유로 어긋났었다 — `removeClass().addClass()` 를 같은 틱에 하면
**CSS transition 이 재시작되지 않아** 첫 슬라이드에서만 바가 먼저 꽉 차고 멈췄다.
`offsetWidth` 를 읽어 강제 리플로우를 끼워 넣었다(js/common.js 참고).

⚠️ `.smoke-render.cjs` 가 **컨테이너별 동시 생존 인스턴스 수**와 생성 횟수를 찍는다.
컨테이너 하나에 2개가 잡히면 이 부류가 되살아난 것이다.

### ⚠️ 태블릿 폭(1025~1258px)에서 대메뉴가 아래로 떨어지던 것

`.hd_cont ul` 은 `calc(100% - 300px)`, `.depth1` 은 좌우 50px 이다.
대메뉴 6개 글자 폭 합이 약 358px 이라 필요한 폭은 `358 + 50×2×6 + 300 = 1258px` 인데
모바일 전환은 **1024px** 이라 그 사이에서 마지막 항목(LOCATION)이 줄바꿈됐다.

⚠️ **원본도 이걸 고치려 했다.** `@media (max-width:1360px)` 안에
`.header .menu { gap: 50px }` 를 써 뒀는데 **`.menu` 라는 클래스가 마크업 어디에도 없다** —
클래스를 잘못 짚어 규칙이 죽어 있었다. 그 자리를 `.depth1` 좌우 여백 25px 로 바꿨다
(`358 + 25×2×6 + 300 = 958px` → 1025px 에서도 넉넉하다).

### 원본의 깨진 것 / 죽은 것 (걷어낸 쪽)

| 무엇                                               | 원본 상태                                                                                                                                                                    | 템플릿 처리                                                            |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `Noto Sans KR` 웹폰트                              | `fonts.gstatic.com/ea/notosanskr/v2/` **4종 전부 404**. 그런데 바로 아래에서 CSS2 `@import` 로 **다시 부른다** — 죽은 `@font-face` 4벌은 처음부터 무의미했다                 | 죽은 4벌 제거, `@import` 만 유지                                       |
| `Pretendard`                                       | **Regular(400) 한 벌**만 싣고 `font-weight: 500/700/900` 을 쓴다 → 한글이 전부 **합성 볼드**                                                                                 | 9굵기 실제 글리프로 교체                                               |
| `html, body { overflow: hideen }`                  | **오타**라 브라우저가 무시한다                                                                                                                                               | 제거 (무효 선언)                                                       |
| `html, body { height: 100vh }`                     | 위 오타 덕에 `overflow` 가 `visible` 로 남아 문서가 정상 스크롤된다                                                                                                          | **그대로 둔다** — 오타를 「고치면」 페이지가 통째로 스크롤 불가가 된다 |
| `.header::after`                                   | `top:100%` 인데 `.header` 에 `position` 이 없어 기준이 **초기 컨테이닝 블록**이다 → 100% = 뷰포트 높이. 드롭다운 뒤가 아니라 **한 화면 아래**에 100vw×200px 흰 판이 그려진다 | 싣지 않음. 드롭 패널은 `.hd_lnb_bg` 가 이미 제대로 한다                |
| `.sub-visual.sub01~06` 배경 6규칙                  | `../img/sub0N_visual01.png` — **서버에 파일이 없다**(전부 404). 게다가 모든 서브 페이지가 인라인 `style` 로 배경을 덮는다                                                    | 싣지 않음                                                              |
| `.main-con-N .badge::after` **7벌**                | 배지 아이콘 규격인데 `content` 도 `position` 도 없어 **의사요소가 생성되지 않는다.** 실제 아이콘은 마크업의 `<span class="icoN">` 인라인 배경이 그린다                       | 제거                                                                   |
| `.footer .con. footer_img`                         | `.con.` 뒤 공백 + 점 없는 `footer_img` — **오타**. 두 원본 마크업 어디에도 없다                                                                                              | 제거                                                                   |
| `.main-con-11 .item .label .yellow` 외 3           | 자손 셀렉터인데 마크업은 `<div class="label yellow">` → **두 원본 모두 주변여행지 라벨 배경색이 빠져 있다**                                                                  | `.label.yellow` 로 교정                                                |
| 객실 카드 색 `nth-child(1~12)`                     | 1,4,7,10 / 2,5,8,11 / 3,6,9,12 을 **일일이 나열** → 13실부터 색이 사라진다. qb 는 19까지 늘려 놨다(업체별 땜질 흔적)                                                         | `nth-child(3n+1 / 3n+2 / 3n)` 주기식으로                               |
| `.sub_cate_wrap` 3규칙                             | 다른 스킨(리우네 계열)에서 복붙된 잔재. 두 원본 마크업에 없다                                                                                                                | 제거                                                                   |
| `@-webkit-keyframes rotate_move`                   | 무접두와 완전 중복                                                                                                                                                           | 제거 (+ `-webkit-animation` 도)                                        |
| `/*# sourceMappingURL=style.css.map */`            | 빌드 잔재. 게다가 **파일 중간**에 있다                                                                                                                                       | 제거                                                                   |
| 중복 선언 3규칙                                    | `.header .logo`(4속성 ×2) / `.reservation`(`display` ×2) / `.depth_list li`(`line-height` ×2)                                                                                | 뒤엣것만 남김 — 렌더 동일                                              |
| `.aside_box .btn-close` ×3 + `.on` ×2              | 같은 `@media` 안에 **똑같은 규칙이 3벌**                                                                                                                                     | 1벌로                                                                  |
| AOS                                                | `aos.js`/`aos.css` 를 싣고 `AOS.init()` 까지 부르는데 마크업에 `data-aos` 가 **한 개도 없다**(sky 18페이지 · qb 13페이지 전수 확인)                                          | 싣지 않음                                                              |
| `.swiper__sub02` Swiper                            | `new Swiper` 를 **세 번** 만든다(special / footer / room_list). 같은 셀렉터라 **마지막 것만 살고 앞 둘은 즉시 버려진다**                                                     | 마지막 설정 한 벌로                                                    |
| 전역 셀렉터 navigation                             | 2·3번째 `.swiper__sub02` 가 `nextEl: ".swiper-button-next"` — **문서 전역**이라 히어로 화살표까지 집는다                                                                     | 컨테이너로 스코프                                                      |
| 푸터 전화 아이콘                                   | CSS `background-image` 가 이미 그리는데 마크업이 인라인 `<span>` 으로 **한 장 더** 겹친다(35px / 28px 로 어긋나 반쯤 포개진다)                                               | 인라인 span 제거, CSS 쪽만                                             |
| `reservation.html` 서브 탭                         | CMS 가 **이용안내 본문 전체**를 `<a href="…">` 에 밀어 넣어 링크가 수천 자다. 누르면 404 로 튄다                                                                             | `./reservation.html` 로 정상화                                         |
| `travel.html` 히어로 문구                          | `TRAVLE` **오타**                                                                                                                                                            | `Travel`                                                               |
| `traffic.html` 제목                                | `{숙소명}오시는 길` — 띄어쓰기 없음                                                                                                                                          | 한 칸 띄움                                                             |
| `traffic.html` 지도                                | `.main-con-5.sub05 .map{display:none}` 에 걸려 **두 원본 모두 실제로는 안 보인다**                                                                                           | Kakao SDK 로 그리고 높이를 직접 준다                                   |
| `layout-map` 배치도 모바일 링크                    | `.m_visible` 쪽 `href="#!"` — **눌러도 아무 일도 없다**                                                                                                                      | 한 벌로 합치고 새 탭으로 연다                                          |
| 미참조 이미지 **14장**                             | 어느 CSS·HTML·JS 도 부르지 않는다. 그중 `icon_icecream.png` 는 **PNG 가 아니라 404 HTML 문서**(162바이트)를 확장자만 바꿔 저장한 것이다                                      | 제거 → **32장만 싣는다**(미참조 0)                                     |
| `.bottom-bar` ×2 / `.sub-navi .home` / `.btn__top` | 대응 마크업이 두 원본 어디에도 없다 — 렌더될 일이 없다                                                                                                                       | **그대로 둔다** (원본 대조용 흔적, 무해)                               |

---

## 공통 규약 — `data-*` 이름 규칙

| 접미                | 뜻                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------- |
| (없음)              | 값이 들어가는 슬롯                                                                     |
| `-wrap`             | **값이 없을 때 통째로 숨길 바깥 요소.** 매퍼가 `el.closest('[<슬롯>-wrap]')` 로 찾는다 |
| `-section`          | 구간 전체 토글(사진이 없으면 제목까지 함께 숨기는 자리)                                |
| `-list` / `-slides` | 매퍼가 자식을 만들어 채우는 컨테이너                                                   |
| `-link`             | `href` 만 꽂는 자리                                                                    |

⚠️ **`-wrap` 은 CSS 클래스로 대신하지 않는다.** `.closest('.label-text')` 처럼 클래스에
기대면 스킨을 손볼 때 조용히 끊긴다. 속성으로 찾고 클래스는 폴백으로만 둔다.

⚠️ `data-page-title` 은 `<title>` 슬롯이다. 매퍼가 아니라 `base-mapper.updateSEOInfo()`
(`homepage.seo.title`)가 채운다 — 전 페이지 공통이라 각 페이지 표에는 적지 않는다.

⚠️ `data-generated` / `data-box-id` / `data-action` 은 **마크업에 없다.** 매퍼와
`popup.js` 가 만들어 붙이는 런타임 표식이다(재렌더 때 지우고 다시 만들기 위한 것).

## 공통 — 헤더 / 푸터

`common/header.html` · `common/footer.html` 을 `js/header-footer-loader.js` 가
`#header-wrap` / `#footer-wrap` 에 주입하고, 끝나면 `headerFooterLoaded` 이벤트로
`header-footer-mapper.js` 가 돈다.

### ⚠️ 헤더가 **흰 배경 고정**이다 — KIDS2 와 정반대

`.on` 반전도, `position:fixed` 도 없다. 80px 짜리 흰 띠가 문서 맨 위에 놓이고
본문과 함께 스크롤돼 올라간다. **scroll 핸들러를 만들면 안 된다.**

### ⚠️ PC 서브메뉴는 **순수 CSS** 다

```css
.header:hover .hd_cont ul .depth1 .depth_box {
  display: block;
}
```

헤더 어디에 올리든 **6개가 한꺼번에** 열리고 `.hd_lnb_bg`(rgba 흰 판)가 뒤에 깔린다.
KIDS2 의 「항목별 mouseover 로 `.on` 토글」이 아니다 — 대응 JS 핸들러가 없는 이유다.

### ⚠️ 로고가 **한 장**이다

KIDS2 의 「밝기 다른 2장을 겹쳐 두고 헤더 상태로 바꿔 낀다」가 여기엔 없다 —
백오피스 로고 슬롯 1개와 그대로 맞는다. 슬롯은 3곳(PC 헤더 / 모바일 헤더 / 푸터)이다.

| `data-*`                                  | 소스                                               | 대상                                                                                  |
| ----------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `data-logo-image`                         | `homepage.images[0].logo[isSelected].url`          | `.header .logo img` ×2 / `.footer .logo img`                                          |
| `data-property-name-en`                   | `customFields.property` 영문명 → `property.nameEn` | 로고 텍스트 폴백                                                                      |
| `data-booking-link` / `data-booking-wrap` | `property.realtimeBookingId`                       | RESERVE 대메뉴 / `.reservation` / `.btn_menu_reser` / `.ft_btn_reserve` / 예약안내 탭 |
| `data-rooms-submenu`                      | `customFields.roomtypes[]`                         | ROOMS 서브 (PC `.depth_box` + 모바일 `.depth_list` 동시)                              |
| `data-special-submenu`                    | `property.facilities[].name`                       | SPECIAL 서브                                                                          |
| `data-special-menu`                       | `property.facilities[].length`                     | 시설 0개면 SPECIAL 대메뉴째 숨김                                                      |
| `data-travel-menu`                        | `pages.nearbyAttractions.sections[0].enabled`      | TRAVEL 대메뉴 표시/숨김                                                               |
| `data-menu-id="layout-map"`               | `pages.layoutMap.sections[0].enabled`              | ROOMS 「미리보기」 표시/숨김                                                          |
| `data-rooms-link`                         | `pages.layoutMap.sections[0].enabled`              | 대메뉴 ROOMS · 메인 「VIEW MORE」 이동처 — 켜짐 → `layout-map.html` / 꺼짐 → 첫 객실 상세 |
| `data-homepage-socialLinks-blog`          | `homepage.socialLinks.blog`                        | 네이버 버튼 `.hd_social` / `.m_social` (값 없으면 숨김)                               |
| `data-homepage-socialLinks-instagram`     | `homepage.socialLinks.instagram`                   | 인스타그램 버튼 `.hd_social` / `.m_social` (값 없으면 숨김)                           |

⚠️ **PC 와 모바일이 같은 `data-*` 를 쓴다.** 매퍼가 `querySelectorAll` 로 돌므로 접미 변형이 필요 없다.
⚠️ 모바일 메뉴 클래스가 `aisde_inner` 다 — **원본 오타지만 CSS 도 같은 철자**라 고치면 스타일이 빠진다.
⚠️ 예약 URL 이 없으면 `[data-booking-wrap]` 째 숨긴다. 이 스킨의 예약 진입점은
전부 **덩치 큰 버튼**이라 링크만 죽이면 눌리지 않는 큰 버튼이 남는다.

### 네이버 · 인스타그램 버튼 (`homepage.socialLinks`)

원본(jejusky · queensbaypension) 헤더에는 없다 — 템플릿 추가분이다. 어드민 **blog** 칸(네이버 플레이스 주소)
→ 네이버 N 로고, **instagram** 칸 → 인스타그램 로고(`images/n_logo.png` / `images/insta_logo.png`, 컬러).

- 마크업은 `<a style="display: none">` 로 시작하고 `mapSocialLinks()` 가 값이 있을 때만 `href`
  (+`target=_blank rel=noopener`)를 넣고 보인다. `null`·빈 문자열·공백·키 없음 → 숨김.
  매퍼는 `facebook / instagram / blog / youtube` 4종을 처리하고 KIDS3 헤더 마크업은 blog·instagram 두 개다.
- **PC(≥1025)**: 예약 배지 바로 왼쪽 — `.hd_social` absolute `top:0; right:160px; height:80px`, 아이콘 높이 30px
  (1025~1180 은 26px). 예약 URL 이 없어 배지가 숨으면(`html[data-booking="off"]`, mapBookingLinks 가 찍는다)
  `right:20px` 로 당긴다.
- **모바일(≤1024)**: `.aisde_inner` 안 햄버거 바로 왼쪽 — `.m_social` absolute `top:22px; right:calc(100% - 278px)`,
  아이콘 26px. 햄버거(x=288 고정)·실시간예약 아이콘 자리는 그대로다. aside(전체메뉴)에는 넣지 않았다.
- 헤더에 버튼이 하나라도 보이면 루트에 `data-social="on"`(아니면 `"off"`). 메뉴가 왼쪽 정렬이라 PC 일부 폭에서
  LOCATION 과 아이콘이 겹치므로, **소셜이 있을 때만** 메뉴 여백을 줄인다 —
  1361–1491 `li` padding 50→36 / 1181–1280 25→18 / 1025–1180 메뉴 시작 300→260·글자 15px·padding 13.
- 어드민 프리뷰 `section_update` 의 `section === 'socialLinks'` 는 다른 섹션처럼 currentData 에 병합하지 않고
  `homepage.socialLinks` 를 통째로 바꾼 뒤 헤더 버튼만 다시 매핑한다.

### 푸터

| `data-*`                                                                                                                                                                                   | 소스                                        | 대상                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------- |
| `data-footer-phone-link` / `-phone` / `-phone-wrap`                                                                                                                                        | `property.contactPhone[]`                   | `.btn__tel`(번호 여러 개는 `<br>` 로 이음, `href` 는 첫 번호) |
| `data-footer-address` + `data-footer-address-wrap` / `data-footer-representative` + `data-footer-representative-wrap` / `data-footer-business-number` + `data-footer-business-number-wrap` | `property.address` / `businessInfo`         | `.text` 안 `<span>` 3개                                       |
| `data-logo-image` / `data-footer-property-name`                                                                                                                                            | `homepage.images[0].logo` / `property.name` | `.footer .logo`                                               |
| `data-ybs-button` / `data-ybs-wrap`                                                                                                                                                        | `property.ybsId`                            | 야놀자 YBS (앞 `.bullet` 까지 함께 숨김)                      |
| `data-consult-button` / `data-consult-wrap`                                                                                                                                                | `property.tripPropertyId` + `partnerType`   | `.ft_kakao`                                                   |

⚠️ **두 원본이 푸터에서 가장 많이 갈린다** — 로고/전화 위치/사업자 정보 분할/농어촌민박 배지/상담 버튼.
스킨이 아니라 업체별 손질이라, 슬롯을 하나씩 켜고 끌 수 있는 **잘게 쪼갠 qb 쪽**을 골격으로 삼았다.
⚠️ **`<li class="nong">`(농어촌민박 배지)는 싣지 않는다.** `<ul>` 밖에 놓인 잘못된 마크업이기도
하지만, 무엇보다 **백오피스에 이 배지를 넣을 슬롯이 없다.** 대응 CSS 2규칙도 걷어냈다.
⚠️ `ybsId` / `tripPropertyId` 는 **URL 쿼리에 그대로 붙는 값**이라 `^[A-Za-z0-9_-]+$` 토큰만
통과시킨다. `if (!id)` 만으로는 못 막는다 — `"YBS ID"` 같은 안내 문구도 truthy 라
`?ypIdx=YBS ID` 가 만들어진다.
⚠️ **`data-consult` 루트 속성을 쓰지 않는다**(KIDS2 와 다름). 모바일에서 예약 알약
(`bottom:20px`, 75px)과 상담(`bottom:125px`)이 겹치지 않고, PC 에서는 예약이 `.for_m` 으로 숨는다.

---

## index.html

원본 섹션은 **6개**, `pages.index` 블록은 **5개**다.

| 원본 섹션                        | 블록                                       | `data-*`                                                                                                   |
| -------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `.vimeoWrap` 인트로 영상 밴드    | `signature`                                | `data-index-hero-video-wrap` / `-video`                                                                    |
| `.main-visual__wrap` 히어로      | `hero`                                     | `data-index-hero-slides` / `-title` / `-description`                                                       |
| `.main-con-1` About Pension      | `essence`                                  | `data-index-about-image` / `-title` / `-description`                                                       |
| `.main-con-2__wrap` Room Preview | **블록 없음** + `customFields.roomtypes[]` | `data-index-room-list` (문구는 `data-property-caption`)                                                    |
| `.main-con-3` Special Point      | `closing` + `property.facilities[]`        | `data-index-special-title` / `-list`                                                                       |
| `.main-con-4` Landscape          | `gallery`                                  | `data-index-landscape-title` / `-slides`                                                                   |
| `.main-con-5` Contact us         | **블록 없음** + `property`                 | `data-index-address` + `data-index-address-wrap` / `data-index-tel` + `data-index-tel-wrap` / `#kakao-map` |

### `.vimeoWrap` — 인트로 영상

⚠️ **히어로가 아니라 `signature` 블록이다** — t-template-F / KIDS1 과 같은 규약이다.
크롤러가 `.vimeoWrap video` 를 찾아 `signature.videos` 에 넣고 `mediaType` 을 `'video'` 로 세팅한다.
⚠️ `mediaType` 은 image/video **택일이라 게이트로 쓴다**(참고값이 아니다).
⚠️ 영상이 없으면 `.vimeoWrap` 째 숨긴다 — `<video>` 만 비워 두면 브라우저가 빈 플레이어를
그려 히어로 위에 검은 띠가 남는다. `.vimeoWrap` 에는 CSS 규칙이 하나도 없다.
⚠️ 대조 원본 qb 에는 이 밴드가 **아예 없다.** 영상 없는 숙소가 정상이므로 기본은 숨김이다.
⚠️ 영상 용량 — sky 52MB · seychellesps 164MB. 어드민 크롤 콜백은 150MB 를 넘는 영상이 있으면 임포트를 거절한다.

### `.main-visual__wrap` — 히어로

⚠️ **KIDS2 와 달리 문구 자리가 있다.** `.main-visual .inner` 안에 `.title`(영문 40px 900) +
`.desc`(한글 20px)가 정중앙에 얹힌다. `hero.title` / `hero.description` 을 실제로 쓴다.
⚠️ `.main-visual__wrap` 은 `padding-bottom:45%` 비율 박스다 — 높이를 주면 안 된다.
⚠️ 슬라이드는 `<img>` 가 아니라 **인라인 `background` 그 자체**다.
⚠️ 페이지네이션은 `type:'fraction'` 이다. 진행바(`.swiper-progress-bar`)는 CSS 애니메이션이고
JS 는 `.active`(폭 0 으로 되돌림) / `.animate`(delay 만큼 늘림) 클래스만 붙였다 뗀다.
⚠️ 서브 페이지(main.html)의 컨트롤 줄도 index 와 같은 `.util-box`(`bottom:0`)다. 원본 view.html 의 `.util-box.view`(`bottom:30px`)는 2026-12-07 요청으로 뗐다.

### `.main-con-2__wrap` — Room Preview

⚠️ 객실이 **2개 이하**이면 Swiper 를 걸지 않고 카드를 고정 배치한다(index · layout-map 공통,
`js/common.js` freezeRoomList → `.tpl-room-static`). PC 는 370px 카드 나란히, 1024px 이하는 세로로 쌓고 화살표는 숨긴다(2026-12-07).
⚠️ **블록이 없는 섹션이다.** 5개 블록이 이미 다 나갔고 원본 문구가
「고정 문구 + 숙소명」이라 `data-property-caption` 으로 유도한다(KIDS1 과 같은 규약).
⚠️ 배경은 `.main-con-2__wrap::before`(`main_bg01.png`)가 **왼쪽 절반**만 덮는다.
qb 는 인라인 `style` 로 전체를 덮지만 **정본(sky)은 절반**이다. (사용자 판단 2026-09-16)
⚠️ 1025px 이상에서 `slidesPerView:'auto'` 다 — 카드 폭을 CSS 가 정한다. 숫자로 바꾸면 늘어난다.

카드 마크업:

```
.swiper-slide > a.link            (카드 전체 덮개)
              + .img_box > .img   (배경 그 자체)
              + .text-box > .label(객실명) + .title(구조)
              + .poa   > .title(객실명) + .desc("VIEW MORE +")
```

⚠️ **객실명이 두 번 들어간다** — `.text-box .label`(평상시)과 `.poa .title`(hover).
한쪽만 채우면 hover 했을 때 제목이 빈칸이 된다.
⚠️ `.text-box` 는 `.label`=객실명 / `.title`=**부제(구조)** 다. `.poa` 는 반대로 `.title`=객실명이다.
⚠️ 라벨은 **한 줄 + `…`** 로 자른다(템플릿 추가분). 원본은 `display:flex` 로 넘침을 막지 않아
「수박(독채/침실2+키즈룸1+거실+주방+욕실2)」 같은 긴 이름이 50px 알약 밖으로 삐져나온다.
(사용자 판단 2026-09-16)

### `.main-con-3` — Special Point

⚠️ **4칸은 원본이 고른 시설이다** — 메뉴 앞 4개가 아닐 수 있다(seychellesps 4번째 = 메뉴 5번째 `야외수영장`).
카드에 링크 · 사진이 없어 크롤러가 이름으로 시설을 찾고, 그 시설 사진 **사본**에 `special_card:N`(N = 칸)
마커를 남긴다 → 마커가 있는 시설을 N 순으로 깐다. 마커가 없으면(업주 직접 입력) displayOrder 앞 4개.
마커 시설이 4개 미만이면(직원이 카드 시설을 지운 경우) 남은 칸을 displayOrder 순 나머지 시설로 채운다 (2026-12-03 jejusky 4칸 → 2칸).
⚠️ 카드 이름은 시설명(메뉴 이름)으로 나간다 — 원본 카드가 다르게 적은 칸이 있다(seychellesps `개별바베큐장` ↔ `사계절바베큐장`).
⚠️ **4칸 고정이다.** 원본 sky 는 시설이 11개인데 index 에는 4개만 내보내고 5~8번째를
**주석 처리**해 뒀다. qb 도 4개다. `.item__wrap` 이 `display:flex` 라 칸이 늘면 폭이 쪼그라든다.
⚠️ 색·아이콘이 함께 4주기로 돈다. **백오피스에 시설별 아이콘 슬롯이 없어서**
시설마다 다른 그림을 낼 수 없다 — 원본 index 도 같은 이유로 `icon_1~4` 를 돌려 쓴다.
⚠️ 카드 설명은 **줄바꿈을 공백으로 펴고 CSS 에서 2줄로 자른다**(템플릿 추가분).
원본 카드는 한 줄짜리 짧은 태그라인을 따로 갖고 있지만 백오피스에 그 슬롯이 없어
시설 상세 본문을 그대로 쓴다. 안 자르면 4칸 높이가 들쭉날쭉해진다.

### `.main-con-4` — Landscape

⚠️ `.landscape` 는 `position:absolute`(top:135px / 90%×90%)다. `.main-con-4` 밖으로 빼면 기준 박스를 잃는다.
⚠️ 페이지네이션이 **progressbar** 다. 히어로의 fraction 과 다르다.
⚠️ 배경(`main_bg02.png`)은 CSS 에 있다 — 원본 마크업의 인라인 `style` 은 같은 그림 중복이라 뺐다.

### `.main-con-5` — Contact us

⚠️ **다음 「지도 퍼가기」 → Kakao SDK.** 원본은 `root_daum_roughmap` 이고 사이트별
`key`("y3w6")·`timestamp` 가 마크업에 박혀 있어 실을 수 없다.
⚠️ `.main-con-5__wrap > .map` 은 `position:absolute; inset:0 0 0 50%` 라 오른쪽 절반을 꽉 채운다.
높이가 부모에서 오므로 `#kakao-map` 에는 `height:100%` 만 준다.
⚠️ 카카오톡 상담 링크(`a.kakao`)는 두 원본 모두 **주석 처리**해 뒀다. 우하단 고정
`.ft_kakao`(푸터)가 같은 구실을 하므로 싣지 않는다.

---

## main.html (원본 `about.html` + `view.html`)

원본 두 페이지는 히어로만 다르고 나머지는 같은 부품이다 —
`.main-con-1.sub01`(소개) / `.sub-con-img__wrap`(2열 사진 그리드) / `.main-con-4.a_ladnscape`.

```
.main-visual__wrap        view.html 쪽 슬라이더 (+ .util-box — index 와 같은 위치)
  .inner > .title         **고정 문구 `ABOUT`** (백오피스 값 아님)
.main-con-1.sub01         소개 — 배지 + 2톤 제목 + 본문 + 사진 띠   ← about[0]
.sub01-con-1__wrap        회색 띠 + 회전 배지 + 2열 사진 그리드      ← about[0].images
.main-con-4__wrap.sub02   Landscape 2톤 제목                       ← about[1].title
.sub-con-img__wrap        2열 사진 그리드 + .icon__wrap 장식        ← about[1].images
```

- **서브 탭(`펜션 소개 | 외부 풍경`)을 삭제했다.** 합치면 탭이 자기 자신 둘로 갈린다.
  헤더 ABOUT 서브메뉴에서도 「외경보기」를 뺐다.
- **히어로는 view.html 쪽(슬라이더)** 을 쓴다.
  ⚠️ 원본 about.html 의 히어로는 **배경 한 장짜리 `.sub-visual`**(`main/2.webp`)이고
  슬라이더가 아니다. 합본이라 view.html 쪽 슬라이더를 택했고, about.html 히어로 사진은
  쓰지 않는다.

| 구간             | 소스                              | `data-*`                                                                 |
| ---------------- | --------------------------------- | ------------------------------------------------------------------------ |
| 히어로 슬라이더  | `hero.images` **전부**            | `data-main-hero-slides`                                                  |
| 히어로 문구      | **고정 `ABOUT`** (마크업)         | —                                                                        |
| 소개 제목 / 본문 | `about[0].title` / `.description` | `data-main-intro-title` / `-description`                                 |
| 소개 사진 띠     | `about[0].images[0]`              | `data-main-intro-image`                                                  |
| 소개 2열 그리드  | `about[0].images` **2~5번째**     | `data-main-about-grids`                                                  |
| Landscape 제목   | `about[1].title` (2톤)            | `data-main-landscape-title`                                              |
| Landscape 사진   | `about[1].images` 앞 4장          | `data-main-landscape-images` (+ `data-main-landscape-section` 구간 토글) |

### ⚠️ `hero` 는 슬라이더 이미지만 쓴다 — 문구 2슬롯은 비운다

`hero.title` / `hero.description` 은 **이 스킨에 쓸 자리가 없다.** 서브 히어로에 문구
칸이 `.title` 하나뿐이고 그것도 `ROOMS` / `RESERVATION` / `LOCATION` 과 같은
**고정 페이지 라벨**이라 마크업에 박혀 있다.

그 두 슬롯을 살리려고 소개 문구를 `hero` 에 물렸다가 **되돌렸다.** 그렇게 하면
소개 영역이 두 블록으로 갈린다 — 업주가 소개 사진을 넣을 때 **첫 장은 `hero`,
나머지는 `about[0]`** 에 넣어야 하고, `hero` 에 넣은 사진이 슬라이더에도 나온다.
**슬롯 2개가 노는 것보다 블록이 쪼개지는 쪽이 손해가 크다.** (사용자 판단 2026-09-16)

덕분에 사진 배분이 원본과 정확히 맞는다:

|               | 소스                      | 원본                          |
| ------------- | ------------------------- | ----------------------------- |
| 슬라이더      | `hero.images`             | view.html 슬라이드 28장       |
| 소개 띠       | `about[0].images[0]`      | `main/1.webp` (about.html 띠) |
| 소개 4칸      | `about[0].images` 2~5번째 | `main/2,3,4,5`                |
| Landscape 4칸 | `about[1].images`         | `view/1,2,3,4`                |

### ⚠️ `about[]` 은 자리 순서로 쓴다 — `[0]` 소개 / `[1]` Landscape

두 사진 구간의 마크업이 서로 다르기 때문이다(회색 띠 + 회전 배지 vs 밤하늘 제목 블록).
같은 한 벌을 반복할 수 없어서 순서로 자리를 정했다 — **순서를 바꾸면 자리가 바뀐다.**
(사용자 지시 2026-09-16)

|                      | `title`  | `description` | `images`                         |
| -------------------- | -------- | ------------- | -------------------------------- |
| `about[0]` 소개      | 2톤 제목 | 본문          | 띠 = `[0]`, 그리드 = **2~5번째** |
| `about[1]` Landscape | 2톤 제목 | **자리 없음** | 그리드 = 앞 4장                  |

⚠️ **소개 사진은 첫 장이 띠, 2번째부터가 그리드다.** 사진 5장이 「띠 1 + 그리드 4」로
정확히 떨어진다 — 버려지는 장도, 겹치는 장도 없다.
원본 about.html 은 띠와 그리드 첫 칸에 똑같이 `main/1.webp` 를 쓰지만(겹침),
백오피스에서는 「5장 넣었는데 한 장은 두 번 나오고 한 장은 안 나온다」가 되어 계약이
헷갈린다. 그래서 시드도 원본 4장 뒤에 `main/5` 를 한 장 더 붙여 5장으로 맞췄다.
(사용자 판단 2026-09-16)
⚠️ `about[1]`(Landscape)에는 띠가 없다 — 그리드가 **앞 4장**을 그대로 쓴다. 규칙이 다르다.
⚠️ 원본 view.html 의 Landscape 그리드는 `view/1, 2, 3, **1**` 로 **첫 장을 네 번째에
또 쓴다**(업체 실수 — 같은 사진이 두 칸에 나온다). 시드는 네 번째를 `view/4` 로 채웠다.
⚠️ `.sub01-con-1__wrap::after` 는 위로 66px 튀어나온 **회전 배지**다
(`animation: rotate-move 10s linear infinite`). 사진이 없으면 회색 띠와 배지만 남으므로
매퍼가 이 래퍼째 만들지 않는다.
⚠️ `.sub-con-img__wrap` 은 `grid-template-columns: repeat(2,1fr)` 이다. KIDS2 의
`nth-of-type` 비대칭 모자이크와 달리 장수가 달라져도 깨지지 않는다. 다만 장식
(`.icon__wrap`) 좌표가 2행 기준이라 **앞 4장에서 끊는다**(원본 구성).

---

## layout-map.html (원본 `room.html` 목록)

| 구간        | 소스                                                        | `data-*`                                  |
| ----------- | ----------------------------------------------------------- | ----------------------------------------- |
| 히어로 배경 | `layoutMap.hero.images[0]` → 첫 객실 썸네일 → property 대표 | `data-layout-hero`                        |
| 히어로 문구 | `layoutMap.hero.title` (`ROOMS`)                            | `data-layout-hero-title`                  |
| 객실 탭     | `customFields.roomtypes[]`                                  | `data-room-tabs`                          |
| 카드 문구   | `layoutMap.about.title` / `.description`                    | `data-layout-room-title` / `-description` |
| 카드        | `customFields.roomtypes[]` (공용 렌더러)                    | `data-layout-room-list`                   |
| 배치도      | `layoutMap.about.images[0]`                                 | `data-layout-map-image` / `-link`         |

⚠️ 카드 마크업은 index 의 Room Preview 와 **완전히 같다** — `renderRoomSlides` 공용 렌더러 하나.
⚠️ 서브 히어로가 index 와 다르다 — 슬라이더가 아니라 **배경 한 장짜리 `.sub-visual`**(400px)이다.
⚠️ **탭의 `.on` 은 `<li>` 가 아니라 `<a>` 에 붙는다**(`.sub-navi a.on{color:코랄}`).
원본 객실 상세는 `<li>` 에도 같이 붙이지만 `<li class="on">` 을 쓰는 CSS 규칙은 없다.
⚠️ 탭 구분선은 `<li>` 밖 `<ul>` 직계 `<div class="bullet">` 다. 항목 **사이**에만 넣는다 —
원본 목록 페이지는 끝에도 하나 더 붙여 마지막에 점이 떠 있다(상세는 안 그렇다 — 불일치).
⚠️ **배치도는 그림이 없어도 구간을 숨기지 않는다** — placeholder 를 세워 업주가 넣을 자리를
알게 한다. (객실 상세의 **평면도**는 반대로 없으면 숨긴다.)

---

## room.html (원본 `room.html?room_id=`)

**원본 7개 객실을 전수 대조했다 — 구성이 한 곳도 예외 없이 같다.**
사진 슬라이더 / PC·모바일 표 2벌 / 집기품목 / 이용안내 / 사진 4칸.

| 구간          | 소스                                              | `data-*`                                                                                                          |
| ------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 히어로 배경   | `room_hero` 마커 → 객실 사진 첫 장 (평면도 제외)    | `data-room-hero`                                                                                                  |
| 제목 / 설명   | `roomtype.name` / `pages.room[].hero.description` | `data-room-title` / `-description`                                                                                |
| 사진 슬라이더 | 객실 사진 전부                                    | `data-room-slides`                                                                                                |
| PC 표         | `rooms[]` + `roomtype`                            | `data-room-table-pc`                                                                                              |
| 모바일 표     | 같은 값, **열 구성이 다르다**                     | `data-room-table-m`                                                                                               |
| 집기품목      | `rooms[].amenities`                               | `data-room-amenities-pc` + `data-room-amenities-pc-wrap` / `data-room-amenities-m` + `data-room-amenities-m-wrap` |
| 이용안내      | `rooms[].roomInfo`                                | `data-room-info`                                                                                                  |
| 사진 그리드   | 컨셉 및 외경(`roomtype_exterior`) 2장↑ → `room_grid:0~3` 표시 → 객실 사진 앞 4장 | `data-room-photos`                                                                                                |
| 평면도        | `roomtypes[].images[category='floorplan']`        | `data-room-floorplan-section` / `-image` / `-link`                                                                |

⚠️ **PC 표와 모바일 표는 열 구성이 다르다.** PC 는 `객실명/기준/최대/유형/평형` 5열,
모바일은 `객실명(colspan 2)/기준/최대/유형(colspan 2)` 으로 **평형이 빠진다.**
모바일 객실명은 원본이 `<span>` 으로 한 번 감싼다.
⚠️ **`getRoomtypeImages(rt)` 를 카테고리 없이 부르면 한 장도 안 나온다** —
`img.category === category` 로 거르기 때문에 `undefined` 와 비교하게 된다.
`roomtype_thumbnail` → `roomtype_interior` → `roomtype_exterior` 순으로 모아 붙인다.
⚠️ **`toPyeong()` 은 m² → 평 변환이다.** `sizePyeong` 은 이미 평 단위라 그대로 넘기면
3.3 으로 또 나눠진다(21평 → 6.35평).
⚠️ **유형 문자열은 `roomStructures[0]` + `totalRoomCount` 에서 만들어진다**(`formatRoomStructure`).
둘을 시딩하지 않으면 표에 `객실구조1/…` 플레이스홀더가 그대로 뜬다.
⚠️ **히어로에 문구가 없다.** 원본은 `.inner` 안의 객실명을 주석 처리해 두고 빈 `.inner` 만
남겼다. 자리는 유지한다 — 지우면 `.sub-visual .inner` 규격이 죽는다.
⚠️ 이용안내(`roomInfo`)는 한 덩어리 여러 줄이다. 백오피스에 「굵게」 표시가 없어
**`·` 로 시작하는 줄**을 소제목으로 본다(원본이 실제로 그렇게 쓴다).

⚠️ **히어로 배경과 사진 4칸은 원본이 고른 컷이다**(슬라이더 순서와 무관 — sky 오렌지 4칸 = 1·4·5·8,
queensbay 카카오2 히어로 = 카카오1 사진). `pages.room[]` 사진은 어드민이 미러링하지 않으므로 크롤러가
`roomtype_interior` **사본**에 `room_hero` / `room_grid:N` 마커를 남긴다 → 1순위. 마커 사본은 슬라이더에서 빠진다.
2026-12-03 부터 크롤러는 사진 4칸(조각컷)을 `roomtype_exterior`(백오피스 "컨셉 및 외경")에 원본 순서대로 담는다 — 외경이 2장 이상이면 그 4장을 칸에 쓰고 슬라이더에서는 외경을 뺀다. 1장 이하인 예전 임포트분은 `room_grid:N` 규칙 그대로.
⚠️ 슬라이더는 interior 가 먼저다(thumbnail → interior 였다) — 목록 카드 컷이 맨 앞에 서지 않게.
⚠️ 평면도 — queensbay · seychellesps 는 전 객실에 있다(`.sub-con-img__wrap2` `객실 평면도`). sky 는 없다.

### 평면도 — **미노출이 기본**

`roomtypes[].images[]` 중 `category` 가 `floorplan` 계열인 것이다
(`floorplan` / `roomtype_floorplan` / `room_floorplan` / `floor_plan` 을 받는다).

⚠️ **평면도를 올린 객실에서만 뜬다.** 객실마다 있을 수도 없을 수도 있는 자리라
placeholder 를 세우지 않고 **구간째 숨긴다.**
(`layout-map` 의 **배치도**는 반대다 — 숙소에 하나뿐인 자리라 없어도 placeholder 를
세워 업주가 넣을 곳을 알게 한다. 두 구간의 규칙이 다르다.)
⚠️ **제목·설명 자리를 두지 않는다.** 도면 이미지 한 장이 전부다. (사용자 지시 2026-09-16)
⚠️ 마크업은 layout-map 의 배치도(`.sub02-con-1`)와 **같은 규격**이다 — 어두운 막 +
가운데 코랄 원형 버튼(`pointer-events:none` 장식)이고 링크는 바깥 `<a>` 가 잡는다.
도면은 확대해 봐야 하므로 새 탭으로 연다.
⚠️ URL 이 있는데 죽었으면(404·차단) 구간째 숨긴다 — 깨진 아이콘만 남는 것보다 낫다.

⚠️ **시드에는 평면도가 없다** — 원본에 도면이 없고 백오피스도 아직 그 카테고리를
안 내려준다. 그래서 **지금은 전 객실에서 미노출**이 정상 상태다.
화면을 확인하려면 `roomtypes[].images[]` 중 한 장의 `category` 를 잠시
`floorplan` 으로 바꿔 보면 된다(구간이 뜨고, 그 사진은 슬라이더·그리드에서 빠진다).
검수 때 그렇게 확인했고 값은 되돌렸다.

⚠️ `?room_id=` 가 없거나 못 찾으면 **첫 객실로 떨어진다.** 목록이 layout-map 으로
분리돼 있어 빈 페이지가 되면 안 된다.

---

## 객실 그룹 (`roomtypes[].groupName`)

⚠️ **백오피스가 아직 안 내려준다.** `groupName` 과 이미지 `category: 'floorplan'` 은
**앞으로 내려줄 예정**이라 미리 대응해 둔 것이다. 시드에도 넣지 않는다
(넣으면 「원본에 없는 값」이 된다).

`groupName` 이 하나라도 있으면 **그룹 모드**로 바뀐다(`hasRoomGroups`).
판정과 목록 생성은 `base-mapper` 가 하고(`getRoomMenuItems` / `getRoomTabItems`),
마크업만 스킨별 렌더러가 만든다.

| 위치            | 그룹 없을 때         | 그룹 있을 때               |
| --------------- | -------------------- | -------------------------- |
| 헤더 ROOMS 서브 | 객실 전체            | **그룹명**                 |
| layout-map 탭   | 미리보기 + 객실 전체 | 미리보기 + **그룹명**      |
| 미리보기 카드   | 객실 전체            | **객실 전체** (그룹과 무관) |
| 헤더·탭 링크    | 각 객실 상세         | **그 그룹의 첫 객실 상세** |
| 카드 링크       | 각 객실 상세         | **각 객실 상세** (자기 객실) |
| 객실 상세 탭    | 객실 전체            | **그 그룹의 멤버만 전개**  |

**그룹으로 접히는 곳은 헤더 ROOMS 메뉴와 객실 상세 탭(= layout-map 탭)뿐이다.**
Room Preview(미리보기) 카드는 그룹과 무관하게 **항상 전체 객실**을 깔고,
카드마다 자기 객실 상세로 연결한다 — 원본이 그렇다.

```
헤더 ROOMS 서브 →  3층동 | 독채동 | 분리동                      (그룹 단위)
3층동 클릭       →  룸 미리보기 | *오렌지 | 딸기 | 사과           (그룹 멤버 전개)
미리보기 카드    →  오렌지 | 딸기 | 사과 | 키위 | …              (전체 객실, 그룹과 무관)
```

⚠️ **헤더·탭을 그룹 단위로 접으면 그 경로로는 그룹 안 두 번째 객실부터 도달할 수 없다.**
그래서 **상세 탭이 그 통로가 된다** — 그룹의 첫 객실로 들어간 뒤 탭에서 나머지 멤버를 고른다.
(미리보기 카드에서는 어느 객실이든 바로 갈 수 있다.)
⚠️ **멤버가 1실인 그룹은 펼치지 않는다.** 항목이 하나뿐이라 그룹명 그대로가 낫다
(그 객실에 들어가도 탭은 그룹 단위 목록을 유지한다).
⚠️ `groupName` 이 없는 객실은 그 객실 하나가 항목 하나다.
⚠️ 탭의 `.on` 은 `<li>` 가 아니라 **`<a>`** 에 붙는다 — `isRoomMenuItemActive()` 가
그룹 멤버 전체를 훑어 현재 객실이 그 안에 있으면 활성으로 본다.

**검증 결과** (임시로 3그룹을 주입해 확인, 2026-09-16):

```
헤더 ROOMS 서브   미리보기 | 3층동 | 독채동 | 분리동   → 각 그룹 첫 객실
layout-map 탭     미리보기 + 3그룹 / 카드는 객실 전체
23044(3층동 1번째) 룸 미리보기 | 오렌지◀ | 딸기 | 사과
23045(3층동 2번째) 룸 미리보기 | 오렌지 | 딸기◀ | 사과     ← 2번째 객실 도달 경로
23048(분리동 1번째) 룸 미리보기 | 키위◀ | 바나나 | 포도
23049(독채동, 1실)  룸 미리보기 | 3층동 | 독채동◀ | 분리동  ← 전개 안 함
```

---

## facility.html (원본 `special1~11.html`)

**11개를 전수 대조했고 구성이 한 곳도 다르지 않다.**

| 구간                  | 소스                                           | `data-*`                   |
| --------------------- | ---------------------------------------------- | -------------------------- |
| 히어로 배경           | `special_hero` 마커 → `facility.images[0]`     | `data-facility-hero`       |
| 히어로 문구           | `pages.facility[].hero.title` → 고정 `SPECIAL` | `data-facility-hero-title` |
| 시설 탭               | `property.facilities[]`                        | `data-facility-tabs`       |
| 사진 슬라이더         | `facility.images` 전부                         | `data-facility-slides`     |
| 아이콘+번호+이름+설명 | `facility`                                     | `data-facility-summary`    |
| 사진 그리드           | `special_gallery:0~1` 마커 → `facility.images` 앞 2장 | `data-facility-photos`     |

⚠️ **히어로 배경과 사진 2칸은 원본이 고른 컷이다**(sky 키즈토이 히어로 = 2번째, 사진 2칸 = 1·8번째).
크롤러가 시설 사진 **사본**에 `special_hero` / `special_gallery:N` 마커를 남긴다 → 1순위.
마커 사본(`special_hero` · `special_gallery` · `special_card`)은 슬라이더에서 빠진다.
⚠️ **시설 탭에는 「미리보기」 같은 고정 첫 칸이 없다.** 첫 시설이 곧 첫 칸이라
`base-mapper.renderRoomTabs`(첫 칸을 정적으로 두는 구조)를 쓸 수 없다 — 매퍼가 직접 만든다.
⚠️ **`facilities[].nameEn` 은 쓰지 않는다 — 백오피스가 내려주지 않는다.**
스키마에 슬롯은 있지만 **항상 빈 값으로 온다**(사용자 확인 2026-09-16).
원본 히어로는 `Beach` / `Ocean View` / `Kids Cafe` 처럼 시설마다 다르지만 템플릿은
그걸 만들어 줄 수 없다. 다른 서브 페이지(`ROOMS` / `RESERVATION` / `LOCATION`)와 같은
**페이지 라벨**(`SPECIAL`)로 두고, 업주가 바꾸려면 `pages.facility[].hero.title` 로 덮는다.
(KIDS2 도 같은 이유로 고정 문구를 썼다 — 이식 때 제가 뒤집었다가 되돌렸다.)
⚠️ 상단 `.main-con-3` 제목은 index 와 같은 **고정 문구**다(백오피스 값이 아니다).
⚠️ 이용안내 전용 블록이 없다 — 원본도 소개와 이용안내를 한 `.desc` 에 넣는다.
⚠️ `?id=` 가 없거나 못 찾으면 **첫 시설로 떨어진다.** 헤더 SPECIAL 대메뉴가 쿼리 없이 온다.

---

## reservation.html

| 구간             | 소스                                                                                                                                 | `data-*`                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| 히어로 배경/문구 | `reservation.hero`                                                                                                                   | `data-reservation-hero` / `-hero-title` |
| 큰 제목          | `reservation.about.title` (`예약안내 및 이용규정`)                                                                                   | `data-reservation-title`                |
| 본문 블록        | `property.usageGuide` → `reservationGuide` → `checkInOutInfo` → `about.description` / **환불** `refundSettings.customerRefundNotice` | `data-reservation-blocks`               |
| 서브 탭 첫 칸    | `property.realtimeBookingId`                                                                                                         | `data-booking-wrap` / `-link`           |

⚠️ **블록이 `hero` + `about` 둘뿐이다.** 원본의 「02. 환불안내」를 받을 자리가 없어
`property.refundSettings.customerRefundNotice` 에서 가져온다.
⚠️ **본문 1순위는 `property.usageGuide` 다** — 이용안내는 홈페이지 문구가 아니라
**숙소 데이터**이고, 백오피스가 거의 항상 내려준다(사용자 확인 2026-09-16).
KIDS2 · PET · KIDS1 · F · J 가 모두 같은 순서를 쓴다(하우스 규약).
다만 그 템플릿들은 `about.description` 을 **부제**로 쓰는데 이 스킨에는 부제 자리가
없어서, 버리지 않고 **마지막 폴백**으로 남겼다.
⚠️ 소제목 `01.` / `02.` 는 백오피스 값이 아니라 매퍼 상수다 — 그래서 **블록이 2개로
고정**이고 업주가 세 번째 문단을 추가할 수 없다.
⚠️ **큰 제목과 본문 소제목은 다른 값이다.** `.main-con-7 .title` = `예약안내 및 이용규정`,
본문 소제목 = `01. 이용안내 및 공지사항`(고정 문구). 헷갈리기 쉬운 자리.
⚠️ **서브 탭 첫 칸이 외부 예약 링크다**(`target="_blank"`). 현재 페이지 탭은 **둘째 칸**이다.

---

## nearby-attractions.html (원본 `travel.html`)

| 구간             | 소스                            | `data-*`                           |
| ---------------- | ------------------------------- | ---------------------------------- |
| 히어로 배경/문구 | `nearbyAttractions.hero`        | `data-nearby-hero` / `-hero-title` |
| 소개 설명        | `hero.description`              | `data-nearby-description`          |
| 목록             | `nearbyAttractions.about[]`     | `data-nearby-list`                 |
| 항목 라벨(거리)  | `about[].images[0].description` | 〃                                 |

⚠️ **`about` 이 배열이다**(다른 페이지는 객체다).
⚠️ **`.img` 는 `<img>` 다**(배경이 아니다). 다른 섹션과 반대다.
⚠️ **라벨(거리)은 `about[].images[0].description`(이미지 설명)에서 온다.**
항목마다 하나씩 있는 짧은 텍스트 슬롯이라 거리 정보가 들어가기에 맞는다.
(사용자 지시 2026-09-16 — 처음에는 본문 마지막 줄을 뽑아 썼다가 옮겼다)

⚠️ 이미지 설명이 비어 있으면 `description` 의 **마지막 줄**을 폴백으로 보되,
**거리처럼 보일 때만** 뽑는다 — `거리 :` 로 시작하거나, `km`/`㎞` 숫자가 있거나,
`차량`/`도보`/`버스`/`택시`/`자차` 와 `N분` 이 같이 나오고 60자 이하일 때다.
「여러 줄이면 무조건 마지막 줄」로 잡으면 업주가 설명을 두 문장으로 쓴 것뿐인데
**둘째 문장이 작은 색 알약 안으로 밀려 들어간다.** `.label` 은 한 줄짜리라
긴 문장이 들어가면 모양이 깨진다. 둘 다 없으면 `<div>` 를 만들지 않는다(빈 알약 방지).
⚠️ `.main-con-11` 은 2열 그리드라 항목 수가 달라져도 깨지지 않는다.

---

## directions.html (원본 `traffic.html`)

| 구간             | 소스                                  | `data-*`                                                                                                        |
| ---------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 히어로 배경/문구 | `directions.hero`                     | `data-directions-hero` / `-hero-title`                                                                          |
| 설명             | `directions.notice.description`       | `data-directions-description`                                                                                   |
| 지도             | `property.latitude` / `longitude`     | `#kakao-map`                                                                                                    |
| 주소 / 전화      | `property.address` / `contactPhone[]` | `data-directions-address` + `data-directions-address-wrap` / `data-directions-tel` + `data-directions-tel-wrap` |

⚠️ **`directions.hero` 에는 `description` 이 없고 `notice` 에는 `images` 가 없다**(스키마 형태).
⚠️ `notice.description` 은 **설명문**이다(주소가 아니다). 주소 머리말(`[ 도로명 주소 ]`)로
시작하는 값이 오면 설명으로 쓰지 않는다 — 아래 `.label-text` 와 같은 내용이 두 번 뜬다.
⚠️ **원본 CSS 에는 이 지도의 높이 규칙이 없다.** 위젯이 인라인 높이를 들고 있었기 때문이다.
템플릿이 직접 준다(원본 위젯 수치 360px / 640px 이하 314.5px) — 안 주면 `#kakao-map` 이
0px 이 되어 지도도, 좌표가 없을 때의 placeholder 도 **아무것도 보이지 않는다.**

### 좌표 복구

원본에는 위경도가 없고 다음 지도 위젯 `key` 만 있다. 그 key 로 실제 좌표를 복구했다:

```
t1.kakaocdn.net/roughmap/y3w6.json   → WCONGNAMUL (366010, -1010)
  /2.5 → Bessel 1841 TM 중부원점(127E/38N, FE 200000, FN 500000) 역투영
       → Molodensky(-115.80, 474.99, 674.11) → WGS84
  = 33.491562, 126.421208
```

반환 JSON 의 `name` 이 `제주특별자치도 제주시 계명2길 17` 로 주소와 일치해 교차 검증했다.
⚠️ **눈대중으로 좌표를 넣으면 안 된다.**

---

## 검수용 시드 데이터

`standard-template-data.json` 에 **원본 jejusky.kr 의 실제 값**을 채워 넣어
`localhost:8000` 에서 바로 눈으로 보고 검수한다. 규칙:

- ⚠️ **JSON 구조는 절대 바꾸지 않는다.** 키를 늘리거나 줄이거나 중첩을 바꾸지 않는다.
  값만 채운다 — 백오피스가 내려주는 형태를 그대로 유지해야 한다. (사용자 지시 2026-09-16)
  스켈레톤과 키 구조를 전수 대조해 확인했다.
- ⚠️ **원본에 없는 값을 임의로 채우지 않는다.** 근거가 없으면 빈 값으로 둔다 —
  그러면 placeholder 나 미노출 처리가 뜨므로 「데이터가 없는 상태」가 화면에 정직하게 드러난다.
  - `tripPropertyId` / `partnerType` — sky 에는 상담 버튼이 없다(qb 만 `tid=3435`). 비워 둠
  - `property.amenities` / `services` / `propertyThemes` / `propertyTypes` — 원본에 목록이 없다
  - `rooms[].size`(m²) — 원본은 평만 보여 준다
  - `rooms[].nameEn` / `bedTypes` / `roomViews` — 근거 없음
- ⚠️ **`customFields` 가 최상위 `property` 보다 1순위다.** `getPropertyName()` 은
  `customFields.property.name` 을 먼저 보고 거기 값이 있으면 최상위를 **아예 읽지 않는다.**
  두 곳을 같이 채워야 한다.
- ⚠️ **`roomtypes[].images[]` 에는 `category` 가 필요하다.** `getRoomtypeImages()` 가
  `img.category` 로 거르기 때문에 없으면 **한 장도 통과하지 못한다.**
  값은 `roomtype_thumbnail` / `roomtype_interior` / `roomtype_exterior` / `floorplan` 이다.
  (반대로 `property.images[0].*` 와 `facilities[].images[]` 는 `isSelected` 만 본다 —
  거기에는 `category` 를 넣지 않는다. `rooms[].images[0]` 는 또 **카테고리별 배열**이다.)
- ⚠️ **원본에서 글자를 뽑을 때 순서가 중요하다 — 줄바꿈이 두 배가 된다.**
  원본은 소스 개행(들여쓰기)과 `<br>` 을 **같이** 쓴다:

  ```html
  아이들을 위한 전용공간과 우리집 같은 편안함,
  <br />
  아이와 함께 특별한 순간을 만들어보세요.
  <br />
  ```

  `<br>` 을 먼저 `\n` 으로 바꾸면 뒤따르는 소스 개행까지 합쳐져 **줄바꿈이 두 개**가 되고,
  화면에서는 `<br><br>` 로 렌더돼 **줄 간격이 통째로 벌어진다.**
  순서는 ① 소스 공백을 한 칸으로 접고 → ② `<br>` 을 줄바꿈으로 → ③ 블록 태그
  (`</li>` `</p>` …) 경계도 줄바꿈으로 → ④ 나머지 태그 제거다.
  ③ 을 빠뜨리면 반대로 객실 이용안내(`.add_room_cont` 의 `<li>` 목록)가 **한 줄로 눌린다**
  — 거기엔 `<br>` 이 없고 `<li>` 가 줄을 만들기 때문이다.
  ⚠️ `&nbsp;` 는 `unescape` 뒤 `\xa0` 라 일반 공백 정리에 안 걸린다. 따로 접어야 한다.

- ⚠️ **주석 처리된 내용을 끌어오면 안 된다.** 원본은 안 보여 주기로 한 문단을
  `<!-- -->` 로 꺼 두는 일이 잦다 — `special10`(서비스)의 「1. 유아 침구 제공」 이하,
  `special11`(편의시설)의 목록, index Special 5~8번째 칸, 객실 상세 히어로 제목이 전부
  주석이다. 태그만 지우면 그 안의 글자가 **그대로 딸려 나온다**(실제로 서비스 시설
  설명이 43줄로 부풀어 있었다). 읽는 즉시 `<!--.*?-->` 를 걷어낸다.
  그래서 `facilities[].usageGuide` 와 `pages.facility[].experience.features` 는
  **11개 시설 전부 비어 있다** — 원본이 실제로 보여 주는 내용이 그것뿐이다.
- ⚠️ **2톤 제목은 줄바꿈으로 가른다** — 첫 줄 평문 + 나머지 `.bold`.
  원본은 한 줄에 두 톤을 쓰지만 `.bold` 가 인라인 `<span>` 이라 렌더 결과가 같다.
- ⚠️ `homepage.seo` 에 **네이버/구글 사이트 인증 슬롯이 없다.** 원본에는 두 메타가 있지만
  스키마에 자리가 없어 넣지 않았다(키를 추가하면 구조 변경이다).

시드에 들어간 원본 값: 객실 7실 / 시설 11개 / 히어로 21장 / 외경 28장 / 주변여행지 5곳 /
이용안내·환불안내 본문 / 좌표 / 사업자 정보 / YBS ID.

---

## theme.css 토큰화

백오피스(`js/preview-handler.js`)가 덮는 토큰은 **5개 고정**이다. 다른 이름을 추가해도
업주가 바꿀 수 없다.

| 토큰                | 값                    | 치환                                                                |
| ------------------- | --------------------- | ------------------------------------------------------------------- |
| `--color-primary`   | `#fff`                | **6곳** (`body` 신규 + `.sub-navi` + `.sub03-con-1 .icon`~`.icon4`) |
| `--color-secondary` | `#ff7162`             | **35곳** (+ `color-mix` 파생 6곳)                                   |
| `--font-en-main`    | `'M PLUS Rounded 1c'` | `body` 스택 첫 자리                                                 |
| `--font-ko-main`    | `'Pretendard'`        | `.main-con .title`                                                  |
| `--font-ko-sub`     | `'Pretendard'`        | `body` 스택                                                         |

### 강조색을 **어디에 물리고 어디에 안 물렸나** (사용자 확정 2026-09-16)

기준은 하나다 — **한 화면에 한 색만 서는 자리는 토큰, 4색이 같이 서는 자리는 리터럴.**

| 물린 곳 (`--color-secondary`)                      | 안 물린 곳 (리터럴 유지) |
| -------------------------------------------------- | ------------------------ |
| 헤더 hover 언더라인 · 예약 배지                    | 배지 6종 (`.badge`)      |
| 히어로 컨트롤 바(진행바·정지)                      | 객실 카드 라벨 3주기     |
| VIEW MORE 버튼                                     | index Special 4칸        |
| 푸터 전화번호 pill                                 | 주변여행지 라벨 4주기    |
| 배치도 · 평면도 「크게보기」                       | Address / Tel 라벨       |
| 서브 탭 활성(`.sub-navi a.on`) · 모바일 메뉴 패널  | 객실 카드 hover 배경     |
| 시설 상세 아이콘(마스크) · 원 테두리 · 번호 · 제목 |                          |
| 객실 상세 객실명 · 표 머리 · 화살표                |                          |

⚠️ **알록달록한 자리를 토큰으로 묶으면 오히려 어색해진다.** 노랑·코랄·하늘·네이비가
한 화면에 같이 서는 구성이라, 색을 바꿔도 **4색 중 하나만 바뀐다.** 일부러 리터럴로 둔다.

### 이미지에 구워진 색을 CSS 로 되돌린 곳

원본은 색을 그림에 구워 놨다. 토큰을 따라가게 하려면 **그림을 걷어내야** 한다.

| 자리                 | 원본                                 | 바꾼 방법                                                                        |
| -------------------- | ------------------------------------ | -------------------------------------------------------------------------------- |
| 헤더 예약 배지       | `icon_reservationbg.png` (코랄 구움) | `clip-path: polygon(0 0,100% 0,100% 100%,50% 88.3%,0 100%)` + `background-color` |
| 시설 상세 아이콘 4종 | `icon_1~4.png` `<img>` (단색 실루엣) | `mask-image` 로 모양만 따고 `background-color` 로 칠함                           |
| 파생 연한 배경 6곳   | 고정 tint                            | `color-mix(in srgb, var(--color-secondary) 12%, #fff)`                           |

⚠️ `clip-path` 는 **내용도 같이 자른다** — 배지 안 아이콘·글씨가 아래 꼭짓점에 안 닿게
높이를 맞춰 뒀다. ⚠️ `mask-image` 는 Safari 에서 `-webkit-` 접두가 아직 필요하다.

### ⚠️ 그래도 브랜드색이 4색인데 토큰은 2개다

```
#ff7162  코랄       →  --color-secondary  (35곳)
#253b70  네이비     →  리터럴
#fbb419  노랑       →  리터럴
#43b3d9  스카이블루 →  리터럴
```

색상환에서 19° / 222° / 42° / 194° 로 **서로 무관한 4색**이라 공식으로 묶을 수도 없다.
게다가 **배경 이미지 47장 중 27장에 색이 구워져 있다**(`main_bg01` 남색 · `main_bg02` 하늘색 등).
그림을 바꾸지 않는 한 CSS 로는 못 따라간다. **이 스킨의 색 변경 지원 범위는 태생적으로 제한적이다.**
백오피스에 색 슬롯이 늘어나면 그때 함께 묶는다.

⚠️ `--color-primary` 는 **흰색으로 둔다.** 노랑·네이비 후보가 있었지만 둘 다 위 27장과
어긋나므로, 바탕색 성격으로만 쓴다.
⚠️ `body { background: var(--color-primary) }` 는 **원본에 없는 선언**이다.
이게 없으면 토큰을 바꿔도 바탕이 안 바뀐다(원본은 브라우저 기본 흰색에 기대고 있다).
⚠️ **대비용 흰색은 전부 리터럴**이다(20곳 남짓) — 컬러 배경 위 글씨, 사진 위 글씨,
히어로 진행바·화살표, 객실 카드 라벨 글씨. 바탕이 바뀌어도 흰색이어야 한다.
⚠️ `Recipekorea`(로고 3곳)는 리터럴이다. 영문 슬롯은 하나뿐인데 M PLUS 가 쓰고 있다.
⚠️ **남은 코랄 이미지 2장** — `reser.png` / `talk.png`(모바일 예약·상담 버튼)는 아직
색이 구워진 상태다. 시설 아이콘과 같은 마스크 방식으로 바꿀 수 있다. **(미적용)**

---

## 빈 데이터일 때 (`standard-template-data.json` 스켈레톤)

백오피스 신규 숙소는 이 상태로 시작한다. 화면이 무너져도 안 되고, 반대로
**업주가 채울 자리를 알 수 없게 텅 비어도** 안 된다. 규약은 둘로 갈린다.

| 구간                                                  | 없을 때                | 이유                                                                              |
| ----------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------- |
| 로고 (헤더 ×2 · 푸터)                                 | **placeholder**        | 반드시 채우는 자리. 텍스트 폴백은 URL 이 있는데 죽었을 때만                       |
| 각 페이지 히어로                                      | **placeholder**        | 〃                                                                                |
| **객실 사진 그리드**(4칸) · **시설 사진 그리드**(2칸) | **placeholder** ×칸 수 | 사진은 반드시 들어가는 자리다 (사용자 지시 2026-09-16)                            |
| layout-map **배치도**                                 | **placeholder**        | 숙소에 하나뿐인 필수 자리                                                         |
| **지도**(index · directions)                          | **placeholder**        | 좌표 미입력이 화면에 드러나야 한다                                                |
| 객실 **평면도**                                       | **숨김**               | 있을 수도 없을 수도 있는 자리                                                     |
| index **Landscape**                                   | **숨김**               | 외경 사진이 없는 숙소가 정상                                                      |
| main 소개 사진 그리드                                 | **숨김**               | 회색 띠 + 회전 배지만 남는다                                                      |
| 인트로 영상 밴드                                      | **숨김**               | `mediaType === 'video'` 일 때만                                                   |
| 예약 버튼 · YBS · 상담                                | **숨김**               | 값이 플레이스홀더 문자열(`실시간예약링크` / `YBS ID`)이라 링크로 오인되면 안 된다 |

⚠️ `.smoke-empty.cjs` 가 전 페이지의 placeholder 목록과 숨긴 구간을 찍는다.
**시드가 들어간 상태로 돌리면 의미가 없다** — 스켈레톤일 때만 유효하다.

## 점검 스크립트

`.smoke-*.cjs` 5종만 남긴다(전부 `.gitignore` 대상이라 커밋·배포에 안 실린다).

| 스크립트             | 무엇을 보나                                                                                                                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.smoke-assets.cjs`  | **에셋 경로 전수**(169건). CSS 는 `styles/` 기준, HTML·JS 는 루트 기준으로 각각 해석해 실존을 확인한다. 위 「가장 많이 틀리는 것 1」을 잡는 용도다                                                                         |
| `.smoke-console.cjs` | 전 9페이지의 로컬 스크립트를 jsdom 으로 실제 실행해 `console.error`/`warn`/예외를 모은다                                                                                                                                   |
| `.smoke-render.cjs`  | 한 페이지를 렌더해 **슬롯이 실제로 채워졌는지** 값으로 확인한다 (`node .smoke-render.cjs "room.html?room_id=23043"`). **Swiper 동시 생존 인스턴스 수**도 함께 찍는다 — 컨테이너 하나에 2개가 잡히면 슬라이더가 서로 당긴다 |
| `.smoke-mapping.cjs` | `data-*` 가 **마크업 / 매퍼 / 정의서** 세 곳에서 어긋나지 않는지 본다. 셋 다 콘솔에 흔적을 안 남겨 눈으로는 못 찾는다                                                                                                      |
| `.smoke-empty.cjs`   | **빈 스켈레톤**일 때 각 페이지의 placeholder·숨김이 규약대로인지 본다                                                                                                                                                      |

⚠️ **jsdom 점검이라 실제 브라우저와 다르다.** 외부 CDN(jQuery / Swiper / Kakao SDK)을
스텁으로 대체하므로 **Swiper 초기화 실패나 Kakao 지도 렌더 에러는 여기서 안 잡힌다.**
그건 브라우저 개발자도구로 봐야 한다.
⚠️ `.smoke-render.cjs` / `.smoke-console.cjs` 는 파일을 직접 읽으므로 서버 없이도 돌지만,
**이미지 404 는 못 잡는다** — 그건 `.smoke-assets.cjs` 몫이다.

### 남은 확인 사항 (브라우저 필요)

브라우저 확인이 끝난 것 (사용자 확인 2026-09-16) —
Swiper 4종 동작(히어로 진행바·정지 / 객실 `slidesPerView:'auto'` / Landscape / 서브 갤러리),
`.button__wrap` 이동 후 화살표 위치, 전 9페이지 렌더.

아직 눈으로 안 본 것 —

- Kakao 지도 렌더 (index 오른쪽 절반 / directions 360px) — jsdom 이 SDK 를 스텁으로 대체해 못 잡는다
- 모바일 사이드 메뉴 열기/닫기 및 아코디언 (`.btn-close` 는 원본에 없던 추가분이다)

---

## 카피라이트 (`data-copyright`)

푸터 카피라이트는 `property.tripProviderName`(Trip11 공급자명)으로 렌더한다.

`common/footer.html` 의 카피라이트 요소에 템플릿 문자열을 두고,
`header-footer-mapper.js` 의 `mapCopyright()` 가 `{provider}` 를 치환한다.

```html
<a href="http://trip11.kr/" data-copyright="COPYRIGHT©{provider}. ALL RIGHTS RESERVED.">
  COPYRIGHT©(주)트립일레븐. ALL RIGHTS RESERVED.
</a>
```

| `property.tripProviderName` | 결과                                  |
| --------------------------- | ------------------------------------- |
| `"신비서"`                  | `COPYRIGHT©신비서. ALL RIGHTS RESERVED.` |
| `""` / 미입력               | HTML 에 적힌 기존 문구 그대로          |

- 문구 형식(대소문자, `ⓒ` 접두, `(주)` 표기)은 템플릿마다 달라서 **형식은 `data-copyright` 속성값이 갖고
  매퍼는 이름만 바꾼다**.
- 값이 없을 때(백오피스 미입력 → `""`) 는 건드리지 않으므로 기존 트립일레븐 문구가 그대로 남는다.
- `trip11.kr` 링크는 변경하지 않는다.

## 원본이 고른 컷 표시 — `@` 원본 표시와 사본 (2026-12-01)

크롤러는 원본이 손으로 고른 컷(히어로 · 사진 칸 · SPECIAL 카드 · 배너 등)을 **원본 사진 description 에 `@{mark}` / `@{mark}:{N}`** 로 단다. 한 사진에 여러 개가 공백으로 붙을 수 있다 (예: `@special_hero @special_gallery:0 @special_card:0`).
그 사진은 일반 목록(슬라이더 · 폴백)에도 그대로 남는다. 사본을 덧붙이던 예전 방식은 백오피스 시설 · 객실 · 외경 사진에 같은 사진이 2~4번 보였다 (jejusky.kr).

- 원본 목록에 없는 컷(다른 객실 사진 · 따로 고른 배너 등)은 예전처럼 description 이 `{mark}` / `{mark}:{N}` 하나뿐인 **사본**으로 온다 — 일반 목록에서 뺀다.
- 예전 임포트분(사본)도 그대로 읽는다. 재임포트할 필요 없다.
- 표시 하나가 한 칸이다. 원본이 두 칸에 같은 사진을 고르면 한 사진에 `@special_gallery:0 @special_gallery:1` 이 붙고 두 칸 모두 그 사진이 들어간다.

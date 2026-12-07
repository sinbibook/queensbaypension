/* ============================================================
   nearby-attractions-mapper.js — nearby-attractions.html 배선 (원본 travel.html)

   | 구간 | 소스 | data-* |
   | --- | --- | --- |
   | 히어로 배경 | `nearbyAttractions.hero.images[0]` → property surrounding | `data-nearby-hero` |
   | 히어로 문구 | `hero.title` (원본은 `TRAVLE` 오타 → `Travel`) | `data-nearby-hero-title` |
   | 소개 설명 | 원본 고정 문구 | `data-nearby-description` |
   | 목록 | `nearbyAttractions.about[]` | `data-nearby-list` |
   | 항목 라벨(거리) | `about[].images[0].description` | 〃 |

   ⚠️ **`about` 이 배열이다**(다른 페이지는 객체다).
   ⚠️ 라벨 색이 4주기로 돈다 — yellow → pink → skyblue → blue.
      **index·시설의 4주기와 색 이름이 다르다**(orange/deppblue 가 아니다).
   ⚠️ **`.img` 는 `<img>` 다**(배경이 아니다). 다른 섹션과 반대다.
   ⚠️ **라벨(거리)은 `about[].images[0].description`(이미지 설명)에서 온다.**
      항목마다 하나씩 있는 짧은 텍스트 슬롯이라 거리 정보가 들어가기에 맞는다.
      비어 있으면 본문 마지막 줄을 폴백으로 본다(아래 `looksLikeDistance` 참고).
      둘 다 없으면 `<div>` 를 만들지 않는다 — 빈 알약이 뜬다.
   ⚠️ `sections[0].enabled` 가 꺼지면 404 로 보낸다. `?from=` 을 남겨야
      프리뷰에서 「노출」로 되돌릴 때 not-found.js 가 복귀시킨다.
   ============================================================ */
(function (global) {
  'use strict';

  var TONES = ['yellow', 'pink', 'skyblue', 'blue'];

  /* 라벨(거리 정보)로 볼 만한 줄인지 — **폴백 경로에서만 쓴다.**

     라벨은 `about[i].images[0].description`(이미지 설명)에서 온다. 거기가 비어 있는
     예전 데이터를 위해 `description` 의 마지막 줄을 보되, **거리처럼 보일 때만** 뽑는다.
     ⚠️ 「여러 줄이면 무조건 마지막 줄」로 잡으면 업주가 설명을 두 문장으로 쓴 것뿐인데
        **둘째 문장이 작은 색 알약 안으로 밀려 들어간다.** `.label` 은 한 줄짜리라
        긴 문장이 들어가면 모양이 깨진다.
     ⚠️ 길이도 본다. 원본 라벨은 `거리 : 펜션에서 차량으로 약 8분, 3.7km` 꼴로 짧다. */
  function looksLikeDistance(line) {
    if (!line || line.length > 60) return false;
    return (
      /^거리\s*[:：]/.test(line) ||
      /\d+\s*(km|㎞)/i.test(line) ||
      /(차량|도보|버스|택시|자차)[\s\S]*?\d+\s*분/.test(line)
    );
  }
  var DEFAULT_DESC = '펜션 근처의 관광지 정보를 확인해보세요.';

  function NearbyMapper() {
    BaseDataMapper.call(this);
  }
  NearbyMapper.prototype = Object.create(BaseDataMapper.prototype);
  NearbyMapper.prototype.constructor = NearbyMapper;

  NearbyMapper.prototype.getSection = function () {
    var page = this.getPages().nearbyAttractions;
    return (page && page.sections && page.sections[0]) || {};
  };

  NearbyMapper.prototype.mapPage = function () {
    var self = this;
    var section = this.getSection();
    if (section.enabled === false) {
      window.location.replace('./404.html?from=nearby-attractions');
      return;
    }

    this.applyPropertyCaptions();
    var hero = section.hero || {};

    var images = this.getSelectedImages(hero.images || []).filter(function (i) {
      return i && i.url;
    });
    var url = images.length ? images[0].url : '';
    if (!url) {
      var f = this.pickPropertyImage(['surrounding', 'exterior', 'thumbnail']);
      if (f) url = f.url;
    }
    document.querySelectorAll('[data-nearby-hero]').forEach(function (el) {
      self.setBackground(el, url, '주변여행지 이미지');
    });
    // ⚠️ 원본 문구는 `TRAVLE` 오타다. 바로잡아 `Travel` 로 낸다.
    document.querySelectorAll('[data-nearby-hero-title]').forEach(function (el) {
      el.textContent = self.firstText(hero.title, 'Travel');
    });
    document.querySelectorAll('[data-nearby-description]').forEach(function (el) {
      el.innerHTML = self.nl2br(self.firstText(hero.description, DEFAULT_DESC));
    });

    var items = section.about;
    if (!Array.isArray(items)) items = items ? [items] : [];

    document.querySelectorAll('[data-nearby-list]').forEach(function (host) {
      host.innerHTML = '';
      if (!items.length) {
        host.style.display = 'none';
        return;
      }
      host.style.display = '';

      items.forEach(function (it, i) {
        var title = self.cleanText(it && it.title);
        var raw = self.cleanText(it && it.description);
        var imgs = self.getSelectedImages((it && it.images) || []).filter(function (x) {
          return x && x.url;
        });
        if (!title && !raw && !imgs.length) return;

        /* 라벨(거리)은 **이미지 설명**에서 온다 — 항목마다 하나씩 있는 짧은 슬롯이다.
           비어 있으면 본문 마지막 줄을 폴백으로 본다(거리처럼 보일 때만). */
        var lines = raw.split('\n').filter(function (l) {
          return l.trim();
        });
        var label = self.cleanText(imgs.length && imgs[0].description);
        if (!label && lines.length > 1 && looksLikeDistance(lines[lines.length - 1].trim())) {
          label = lines.pop().trim();
        }
        var desc = lines.join('\n');

        var item = document.createElement('div');
        item.className = 'item';

        var imgBox = document.createElement('div');
        imgBox.className = 'img';
        var img = document.createElement('img');
        if (imgs.length) {
          ImageHelpers.setImage(img, imgs[0].url, title || '주변여행지', function () {
            ImageHelpers.applyPlaceholder(img, '주변여행지 이미지');
          });
        } else {
          ImageHelpers.applyPlaceholder(img, '주변여행지 이미지');
        }
        imgBox.appendChild(img);
        item.appendChild(imgBox);

        if (label) {
          var lab = document.createElement('div');
          lab.className = 'label ' + TONES[i % TONES.length];
          lab.textContent = label;
          item.appendChild(lab);
        }

        var h = document.createElement('div');
        h.className = 'title';
        h.textContent = title;
        item.appendChild(h);

        var p = document.createElement('div');
        p.className = 'desc';
        p.innerHTML = self.nl2br(desc);
        item.appendChild(p);

        host.appendChild(item);
      });
    });
  };

  document.addEventListener('DOMContentLoaded', function () {
    var mapper = new NearbyMapper();
    mapper.initialize();
    global.nearbyMapperInstance = mapper;
  });

  global.NearbyMapper = NearbyMapper;
  // ⚠️ 백오피스 미리보기(preview-handler.js)는 `NearbyAttractionsMapper` 이름으로 찾는다.
  //    이 별칭이 없어서 미리보기에서 매핑이 돌지 않고 샘플 문구(주변관광지 소개 섹션 타이틀)가 남았다 (2026-12-03).
  global.NearbyAttractionsMapper = NearbyMapper;
})(window);

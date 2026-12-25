# 내추럴가든529 — 선물용 홈페이지 시안

경기도 양평군 서종면 내수입길 108-8 **내추럴가든529**(Natural Garden 529)의 선물용 홈페이지 시안입니다.
2026. 12. 24 방문 촬영 사진·영상과 정원에서 찍은 실제 사계절 사진으로 구성했습니다.
대문의 네 계절 사진은 **실제 정원 사진을 바탕으로 만든 연출 이미지**이며, 화면에 그대로 밝혀 두었습니다.
정원 안내도는 실제 항공 사진을 바탕으로 그린 수채화 지도입니다.

- 미리보기: https://hyangja67park-del.github.io/ongi-web/demos/naturalgarden529/
- 상태: **비공개 선물용 시안** — `<meta name="robots" content="noindex, nofollow">` 적용, `robots.txt`의 `Disallow: /demos/`에 포함, `sitemap.xml`에 넣지 않음, 메인 사이트에서 링크하지 않음.
- 원본: 45MB 단일 HTML(`work/ng529-drive/claude-ng529.html`)에서 이미지·영상·폰트를 꺼내 분리·압축했고, 2026. 12. 25에 4계절 대문·코끼리 로고·수채화 지도(`work/ng529-drive/new-hero-20261225.html`, `downloads/ng529-map-watercolor-final-raw.png`)로 업그레이드했습니다.

## 파일 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 문서, 문구, 4계절 대문(`#top`), 수채화 지도 위 핀 1~7(`#map`), 사계절 탭(`#seasons`), 공간 안내 9곳(`#places`), 현장 영상(`#films`), 오시는 길(`#visit`), 하단 고정 바, 라이트박스 `<dialog>` |
| `assets/css/style.css` | 디자인 (깊은 숲 그린 `#1E3328` · 돌집 아이보리 `#F8F5EE` · 세이지 `#5A6E5C` · 웜골드 `#B6843E` · 차콜 `#1C1B18`) |
| `assets/js/main.js` | 대문 4계절 전환·자동 흐름(계절 멈추기), 지도 핀/칩 → 미리보기 카드 전환, 사계절 탭(좌우 키 지원), 영상 클릭 재생·소리 켜기·크게 보기, 사진 확대, 스크롤 등장 |
| `assets/img/` | 사진 24장(WebP, 33~263KB) + 대문 4계절 사진 8장(`hero-*.webp` 데스크톱 1600×924 · `hero-*-m.webp` 모바일 900×881) + `map-watercolor.webp`(993×725) + `logo-naturalgarden529.svg` + `og-cover.jpg` + `favicon.svg` |
| `assets/video/` | 현장 영상 8편(MP4, 0.3~2.2MB, 합계 8.8MB) — 전부 `preload="none"` + 포스터 + 클릭 재생 |
| `assets/fonts/` | `ng-sans.woff2`(Pretendard 가변, 103KB) · `ng-batang.woff2`(Noto Serif KR Medium, 98KB) — 이 페이지 글자만 서브셋 |

첫 화면(대문) 로딩은 **HTML 43KB + CSS 26KB + JS 17KB + 로고 12KB + 폰트 2개 196KB + 대문 겨울 사진 226KB ≈ 0.52MB**(모바일은 겨울 모바일 사진 113KB로 ≈ 0.41MB)입니다.
대문의 나머지 세 계절 사진(봄·여름·가을)은 `requestIdleCallback`으로 첫 화면 뒤에 미리 받아 두고, 나머지 사진은 `loading="lazy"`, 영상은 클릭할 때만 내려받습니다.

## 지도 핀 7개 ↔ 공간 안내 연결

지도는 실제 항공 사진을 바탕으로 그린 수채화(`assets/img/map-watercolor.webp`, 993×725) 위에 핀을 HTML 버튼으로 얹었습니다.
핀 좌표는 지도 이미지 기준 백분율(`left`, `top`)이며, 좁은 화면(≤640px)에서는 번호 원형 핀만 보입니다.

| 번호 | 핀 `data-spot` | 위치 (`left`, `top`) | 이동할 섹션 | 비고 |
|---|---|---|---|---|
| 1 | `waterfall` 인공폭포 | `33%`, `14%` | `#spot-valley` | 벽계천 계곡 · 인공폭포 |
| 2 | `valley` 벽계천 · 겨울 썰매장 | `41%`, `29%` | `#spot-valley` | 카드에 겨울 썰매장 안내(운영 시기·이용은 사장님 확인 후 확정) |
| 3 | `main` 본관 카페 | `75%`, `60.5%` | `#spot-main` | |
| 4 | `bakery` 베이커리 | `90.5%`, `52%` | `#spot-bakery` | 사진·상세는 사장님 확인 후 입력 |
| 5 | `restaurant` 레스토랑 | `41.5%`, `82.5%` | `#spot-restaurant` | 흰 건물 사진, 상호·메뉴는 사장님 확인 후 입력 |
| 6 | `building2` 건물 2 | `20%`, `67.5%` | `#spot-building2` | 용도 확인 후 업데이트 |
| 7 | `gate` 입구 · 주차장 방면 | `90%`, `82%` | `#spot-gate` | |

- 핀(`<button class="wpin" data-spot="…">`) · 이름 칩(`<button class="chip" data-spot="…">`) · 공간 안내 글(`<article class="spot" id="spot-…" data-spot="…">`) · `main.js`의 `SPOTS` 키가 같은 이름을 씁니다.
- 공간 안내(`#places`)는 지도 번호 순서대로 `1·2 벽계천 계곡 · 인공폭포 → 3 본관 카페 → 4 베이커리 → 5 레스토랑 → 6 건물 2 → 7 입구 · 정문`이고, 이어서 지도 핀이 없는 **정원 산책** 코스 세 곳(`맷돌길 · 정자`, `잔디마당`, `족욕 공간`)이 붙습니다.
- 지도 캡션: 「실제 항공 사진 기반 수채화 안내도 · 일부 공간명과 세부 정보는 사장님 확인 후 확정됩니다.」

## 1) 대문 사진 바꾸기 (4계절)

- 사진 파일: `assets/img/hero-spring.webp` · `hero-summer.webp` · `hero-autumn.webp` · `hero-winter.webp`(데스크톱 1600×924)와 같은 이름의 `-m.webp`(모바일 900×881, 화면 비율이 1:1보다 세로일 때 사용).
- `index.html`의 `<section class="hero" id="top" data-season="winter">` 안 `<picture data-key="…">` 네 개가 같은 자리에 겹쳐 있고, `.is-on`이 붙은 사진만 보입니다. 처음에는 **겨울**입니다.
- 계절 버튼(`data-set="spring|summer|autumn|winter"`)은 `봄 → 여름 → 가을 → 겨울` 순서. 직접 고르면 자동 흐름이 멈추고, `계절 멈추기`(자동 6.5초 간격)를 다시 누르면 `계절 흐르게 하기`로 바뀝니다.
- 겨울 외 세 장은 `data-src`/`data-srcset`로 두었다가 첫 화면 뒤 유휴 시간에 미리 받습니다. 파일 이름을 바꾸면 `<picture>`의 `data-src`·`data-srcset`과 첫 겨울 사진의 `src`·`srcset`, `<head>`의 preload 두 줄도 함께 고칩니다.

## 2) 지도 핀 위치·내용 고치기

- **핀 위치**: `index.html`의 `<button class="wpin" data-spot="…" style="left:33%;top:14%">`에서 `left`, `top` 백분율을 바꿉니다(지도 이미지 왼쪽 위가 0%, 0%).
- **핀 이름**: 버튼 안 `<span class="wpin__t">인공폭포</span>`와 아래 칩 버튼 문구를 고칩니다.
- **미리보기 카드 내용**: `assets/js/main.js`의 `SPOTS`에서 `num · title · img · alt · desc · todo · target`을 고칩니다. `img`가 빈 문자열이면 카드 사진 영역을 숨기고, `todo`가 있으면 금색 확인 안내 줄이 보입니다. `target`은 공간 안내 섹션의 `id`(`#spot-…`)입니다.
- **지도 그림**: `assets/img/map-watercolor.webp` 파일을 바꾸거나 새로 그리면 됩니다(993×725 기준).
- **공간 안내 블록**: `#places`의 `<article class="spot" id="spot-…">`를 고칩니다. 사진이 아직 없는 `베이커리`·`건물 2`는 `spot--soon` 클래스의 글만 있는 블록입니다.

## 3) 운영시간·메뉴 입력하고 공개로 바꾸기

### 정보 입력
- `index.html` → `#visit`의 표에서 `[사장님 확인 후 확정]`(class `todo`) 4줄을 실제 정보로 바꿉니다: 운영시간 · 휴무일 · 입장료 · 메뉴. 안내 문구(`주차와 단체 이용 안내는…`)도 실제 내용으로 다듬습니다.
- 각 공간 안내의 `사장님 확인 후 상세 정보 입력` 줄(`<dl class="spot__info">`)도 확인된 내용으로 바꿉니다. (예: 카페 메뉴, 주차, 트램폴린·노키즈존 안내)
- `베이커리`(`#spot-bakery`)·`건물 2`(`#spot-building2`)는 사진과 설명을, `레스토랑`(`#spot-restaurant`)은 상호·메뉴를 사장님 확인 후 채웁니다. 겨울 썰매장 운영 시기·이용 안내도 확인 후 확정합니다.

### 공개 전환 (사장님 승인 후에만)
1. `index.html`의 `<!-- 사장님께 선물로 드리는 비공개 시안 … -->` 아래
   `<meta name="robots" content="noindex, nofollow">` 줄을 **지웁니다.**
2. 저장소 루트 `robots.txt`의 `Disallow: /demos/`와 `Disallow: /ongi-web/demos/`는 모든 데모에 걸린 규칙이라 그대로 둡니다(검색 노출을 원하면 별도 도메인·경로로 옮긴 뒤 규칙을 분리합니다).
3. 화면의 「사장님께 선물로 드리는 홈페이지 시안입니다 · 비공개 미리보기」 배너(`<div class="preview">`)와 푸터의 시안 안내(`.bye__demo`)를 공개용 문구로 바꾸거나 지웁니다.
4. 필요하면 `sitemap.xml`에 주소를 추가하고 메인 사이트에서 링크합니다.

### 글자를 새로 많이 추가할 때
폰트는 이 페이지에 쓰인 글자만 담은 서브셋입니다. 새 한글이 많아지면 일부가 기본 고딕으로 보일 수 있습니다. 그럴 때는 `pyftsubset`으로 다시 만들면 됩니다(원본: PretendardVariable.woff2 · NotoSerifKR-500.ttf).

## 영상·사진 다시 만들기 (참고)

- 영상: 원본 8편을 960px 긴 변 · 24fps · H.264 CRF 32 · `-movflags +faststart`로 다시 인코딩(폭포 영상만 AAC 80k 소리 유지). 카드에는 `<video data-src="…" preload="none">` + 포스터 이미지만 두고, 누를 때 `src`를 넣어 재생합니다.
- 사진: 원본에서 최대 1600px(대문) / 1200~1400px(그 외), WebP 품질 76~80. 대문 4계절 사진은 데스크톱 1600×924(품질 80)·모바일 900×881(품질 78), 수채화 지도는 993×725(품질 80, 207KB).
- 사진/영상 파일 이름을 바꾸면 `index.html`의 `src` · `data-src`와 `main.js`의 `SPOTS`도 함께 바꿉니다.

## 검증 메모

- `node`가 없는 환경이라 JS 문법 검사는 Chromium(Playwright)에서 페이지 오류 0건·콘솔 오류 0건으로 갈음했습니다.
- 1440×900 · 390×844에서 대문 계절 버튼 4개 + `계절 멈추기/계절 흐르게 하기`, 자동 흐름(6.5초 뒤 다음 계절), 지도 핀 1~7 클릭 → 미리보기 카드·활성 표시·`#spot-…` 이동·강조, 칩 클릭, 지도에서 보기 링크, 영상 `preload="none"`·클릭 재생, 이미지 34장 정상·가로 넘침 없음 확인.
- 대문의 겨울·봄·여름·가을 사진과 지도는 각각 `work/ng529-drive/extracted/newhero/`, `downloads/ng529-map-watercolor-final-raw.png`에서 옮겨 압축했습니다. 아이들 썰매 사진(인스타그램 원본)은 초상권 미확인이라 쓰지 않았고, 글 안내만 넣었습니다.

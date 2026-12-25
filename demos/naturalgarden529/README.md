# 내추럴가든529 — 선물용 홈페이지 시안

경기도 양평군 서종면 내수입길 108-8 **내추럴가든529**(Natural Garden 529)의 선물용 홈페이지 시안입니다.
2026. 12. 24 방문 촬영 사진·영상과 정원에서 찍은 실제 사계절 사진만으로 구성했습니다. **AI 합성 이미지는 없습니다.**

- 미리보기: https://hyangja67park-del.github.io/ongi-web/demos/naturalgarden529/
- 상태: **비공개 선물용 시안** — `<meta name="robots" content="noindex, nofollow">` 적용, `robots.txt`의 `Disallow: /demos/`에 포함, `sitemap.xml`에 넣지 않음, 메인 사이트에서 링크하지 않음.
- 원본: 45MB 단일 HTML(`work/ng529-drive/claude-ng529.html`)에서 이미지·영상·폰트를 꺼내 분리·압축했습니다.

## 파일 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 문서, 문구, 인터랙티브 SVG 정원 안내도(`#map`), 사계절 탭(`#seasons`), 공간 안내 7곳(`#places`), 현장 영상(`#films`), 오시는 길(`#visit`), 하단 고정 바, 라이트박스 `<dialog>` |
| `assets/css/style.css` | 디자인 (깊은 숲 그린 `#1E3328` · 돌집 아이보리 `#F8F5EE` · 세이지 `#5A6E5C` · 웜골드 `#B6843E` · 차콜 `#1C1B18`) |
| `assets/js/main.js` | 지도 핀/칩 → 미리보기 카드 전환, 사계절 탭(좌우 키 지원), 영상 클릭 재생·소리 켜기·크게 보기, 사진 확대, 스크롤 등장 |
| `assets/img/` | 사진 24장(WebP, 33~263KB) + `og-cover.jpg` + `favicon.svg` |
| `assets/video/` | 현장 영상 8편(MP4, 0.3~2.2MB, 합계 8.8MB) — 전부 `preload="none"` + 포스터 + 클릭 재생 |
| `assets/fonts/` | `ng-sans.woff2`(Pretendard 가변, 98KB) · `ng-batang.woff2`(Noto Serif KR Medium, 93KB) — 이 페이지 글자만 서브셋 |

첫 화면 로딩(HTML 55KB + CSS 23KB + JS 13KB + 폰트 2개 191KB + 대문 사진 257KB + 첫 카드 사진 63KB)은 **약 0.6MB**입니다. 나머지 사진은 `loading="lazy"`, 영상은 클릭할 때만 내려받습니다.

## 지도 핀 7개 ↔ 공간 안내 7곳 1:1 연결

| 번호 | 지도 핀 `data-spot` | 지도 좌표(핀 끝 `translate(x y)`) | 이동할 섹션 |
|---|---|---|---|
| 01 | `gate` 정문 · 철문 & 줄전구 | `150 566` | `#spot-gate` |
| 02 | `main` 본관 · 돌집 카페 | `540 214` | `#spot-main` |
| 03 | `annex` 별관 · 흰 건물 | `760 270` | `#spot-annex` |
| 04 | `path` 맷돌길 · 정자 산책로 | `348 490` | `#spot-path` |
| 05 | `lawn` 넓은 잔디마당 · 파라솔 | `232 420` | `#spot-lawn` |
| 06 | `footbath` 힐링 족욕 공간 | `397 268` | `#spot-footbath` |
| 07 | `valley` 벽계천 계곡 · 폭포 | `938 500` | `#spot-valley` |

- 핀(`<g class="pin" data-spot="…">`) · 이름 칩(`<button class="chip" data-spot="…">`) · 공간 안내 글(`<article class="spot" id="spot-…" data-spot="…">`) · `main.js`의 `SPOTS` 키가 모두 같은 이름을 씁니다. 하나를 바꾸면 네 곳을 함께 바꿉니다.

## 1) 눈 덮인 겨울 사진 교체하기

지금 겨울 탭 사진은 2026. 12. 24 실제 모습(눈 없는 겨울 정원)입니다. 눈 덮인 사진이 오면:

1. 새 사진을 4:3 가로(예: 1200×900)로 잘라 `assets/img/season-winter.webp` 파일 이름 그대로 덮어씁니다. (WebP 품질 80이면 150~250KB)
2. `index.html`에서 `id="season-winter"` 안의 두 곳을 고칩니다.
   - `<img … alt="맷돌길 끝에 돌집이 보이는 12월 24일의 겨울 정원">` → 새 사진 설명
   - `<p class="season__note">…</p>` 줄(「눈 덮인 겨울 사진 추가 예정」 태그와 안내 문장)을 **지웁니다.**
3. 겨울 탭 설명 문장(`<p>잎을 떨군 나무에는…</p>`)도 눈 풍경에 맞게 다듬습니다.

같은 방법으로 봄·여름·가을도 `assets/img/season-spring.webp` · `season-summer.webp` · `season-autumn.webp`를 덮어쓰면 됩니다.
대문 사진은 `assets/img/hero-winter.webp`(16:9, 1600×900), 공유 썸네일은 `assets/img/og-cover.jpg`(1200×630)입니다.

## 2) 실제 위치 핀 수정하기

지도는 **예시 안내도**입니다(화면에도 그렇게 안내합니다). 실제 동선이 확인되면 `index.html`의 `<svg class="gmap">` 안에서 고칩니다.

- **핀 위치**: `<g class="pin" data-spot="annex" transform="translate(760 270)">`의 `translate(x y)`를 바꿉니다. 좌표는 지도 `viewBox="0 0 1000 700"` 기준이며, 핀 끝(뾰족한 점)이 그 좌표에 닿습니다.
- **강조 표시(둥근 금색 빛)**는 핀 좌표를 읽어 자동으로 따라갑니다. 따로 고칠 곳은 없습니다.
- **핀 이름**은 `<text class="pin-lbl" y="-76">별관</text>`(지도 위 라벨, 좁은 화면에서는 숨겨짐)와 아래 칩 버튼 문구를 고칩니다.
- **미리보기 카드 내용**은 `assets/js/main.js`의 `SPOTS`에서 `num · title · img · alt · desc · target`을 고칩니다. `target`은 공간 안내 섹션의 `id`(`#spot-…`)입니다.
- **지도 그림(건물·길·계곡·나무)**은 같은 `<svg>` 안에서 자유롭게 옮기거나 뺄 수 있습니다.
  - 본관 돌집 `<!-- 본관 돌집 -->` · 족욕 `<!-- 족욕 공간 -->` · 별관 `<!-- 별관 흰 건물 -->` · 정자 `<!-- 정자 -->` · 정문 `<!-- 정문 -->` · 나무 `<!-- 정원 나무 -->` · 계곡 `<!-- 벽계천 계곡 -->` 주석을 찾으면 됩니다.
  - 길(점선)은 `<!-- 길 -->` 아래 `<path>`들입니다.

## 3) 운영시간·메뉴 입력하고 공개로 바꾸기

### 정보 입력
- `index.html` → `#visit`의 표에서 `[사장님 확인 후 확정]`(class `todo`) 4줄을 실제 정보로 바꿉니다: 운영시간 · 휴무일 · 입장료 · 메뉴. 안내 문구(`주차와 단체 이용 안내는…`)도 실제 내용으로 다듬습니다.
- 각 공간 안내의 `사장님 확인 후 상세 정보 입력` 줄(`<dl class="spot__info">`)도 확인된 내용으로 바꿉니다. (예: 카페 메뉴, 주차, 트램폴린·노키즈존 안내)
- 별관(`#spot-annex`)의 이름·소개는 사장님 확인 후 확정합니다.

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
- 사진: 원본에서 최대 1600px(대문) / 1200~1400px(그 외), WebP 품질 76~80.
- 사진/영상 파일 이름을 바꾸면 `index.html`의 `src` · `data-src`와 `main.js`의 `SPOTS`도 함께 바꿉니다.

## 검증 메모

- `node`가 없는 환경이라 JS 문법 검사는 Chromium(Playwright)에서 페이지 오류 0건·콘솔 오류 0건, 핀/칩/탭/영상/라이트박스 동작 테스트로 갈음했습니다.
- 모든 내부 링크(`#map`, `#spot-…`, `#film-…`) 대상 존재 확인, 지도 핀 7개 ↔ 칩 7개 ↔ 섹션 7개 ↔ JS 7개 일치 확인.

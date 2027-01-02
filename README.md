# 온기웍스 · ONGIWORKS

가게와 회사의 매력을 담고, 사장님 일손까지 덜어주는 실전 AI 웹 스튜디오의 포트폴리오 사이트입니다.

- 사이트: https://hyangja67park-del.github.io/ongi-web/
- 전화 상담: 010-2499-0516

## 구성

- `index.html` — 한 페이지 사이트 (히어로 · 제작 강점 · 포트폴리오 · 실제 사장님 후기 · 진행 방식 · 견적 안내 · 질문형 FAQ · 문의)
- `assets/css/style.css` — 디자인 시스템 (아이보리 · 차콜 · 테라코타)
- `assets/js/main.js` — 포트폴리오 필터, 문의 문구 생성기, 스크롤 리빌
- `check/` — 내부 전용 자가진단 도구 (① 홈페이지 검색·AI 검색 진단 ② 상세페이지 전환율 진단). API 키 없이 브라우저에서만 동작. **비공개 잠금 상태** — 메인에서는 링크하지 않음
- `free-check/` — 손님용 공개 **간편 무료진단 v2** (`https://hyangja67park-del.github.io/ongi-web/free-check/`, 메인 상단·메뉴·아래에서 링크, `noindex` 없음, sitemap 포함). 가게 이름·지역/하는 일·홈페이지 주소(없으면 '없어요')·연락처 네 칸 + 개인정보 동의 → 「신청 내용 확인」 화면에서 `문자로 무료진단 신청 보내기`(sms:)·`신청 내용 복사하기`로 전송. 자동 접수는 `assets/js/free-check-v2.js` 맨 위 `LEAD_ENDPOINT`에 Google Apps Script `/exec` 주소를 넣으면 켜짐(비어 있으면 외부 요청 0건). 스타일 `assets/css/free-check-v2.css`, 스크립트 `assets/js/free-check-v2.js`, 폰트 `assets/fonts/freecheck-v2-*.woff2`
- `assets/css/free-check.css`·`assets/js/free-check.js` — 이전 v1 자가진단 (2027-01-02 v2로 교체, 지금은 쓰지 않음)
- `templates/diagnosis-report.html` — 영업용 정밀 진단 리포트 양식 (A4 4장, 인쇄/PDF용). **비공개 잠금 상태**
- `assets/img/` — 실제 제작 화면 캡처 (WebP)
- `assets/fonts/` — Pretendard · Noto Serif KR 서브셋 (woff2)

## 수정 방법

글자는 `index.html`에서 그대로 고치면 됩니다. 폰트는 사용 중인 글자만 담은 서브셋이라,
새로운 한글을 많이 추가하면 일부 글자가 기본 고딕으로 보일 수 있습니다.

## 내부 전용 자가진단 (`/check/`)

- 주소: https://hyangja67park-del.github.io/ongi-web/check/ (메인 페이지에는 링크 없음, `robots.txt`·`noindex`로 검색 비노출)
- 들어가면 비밀번호 잠금 화면만 보입니다. 비밀번호는 저장소에 적지 않고 `assets/js/lock.js`의 SHA-256 해시하고만 비교합니다(평문 없음). 한 번 풀면 탭을 닫을 때까지 유지(sessionStorage).
- 비밀번호를 바꾸려면: 새 비밀번호의 SHA-256 값을 구해(`printf '새비밀번호' | shasum -a 256`) `assets/js/lock.js`의 `PASSWORD_SHA256` 값을 바꿉니다.
- 홈페이지 소스(HTML)를 붙여넣으면 title·description·canonical·OG·JSON-LD·robots·sitemap·noindex·본문 구조를 자동 판별해 100점과 "가장 급한 수리 3가지"를 냅니다. robots.txt·sitemap.xml·llms.txt는 붙여넣거나 있다/없다로 답하면 반영됩니다.
- 상세페이지는 12문항(가중치 30점)으로 전환율 점수와 처방을 냅니다.
- 결과는 카톡 복사용 텍스트, A4 인쇄/PDF로 나옵니다. 입력값은 서버로 전송되지 않습니다.
- 스타일: `assets/css/check.css`, 스크립트: `assets/js/check.js`, 잠금: `assets/css/lock.css`·`assets/js/lock.js`, 폰트 서브셋: `assets/fonts/check-*.woff2`

## 정밀 진단 리포트 양식 (`templates/`)

- `templates/diagnosis-report.html` — 빈칸(점선)을 눌러 채우고 "인쇄 / PDF 저장"을 누르면 A4 4장으로 출력됩니다. 상단 "예시 채우기"로 작성 예를 볼 수 있습니다. `/check/`와 같은 비밀번호 잠금이 걸려 있습니다(`noindex`).
- 사장님께는 PDF로 보내고, 원본 HTML은 내부에서만 씁니다.

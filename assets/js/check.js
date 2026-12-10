/* ==========================================================================
   온기웹 스튜디오 — 무료 자가진단 (/check/)
   모든 계산은 브라우저 안에서만. 서버 전송·저장 없음.
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function len(s) { return Array.from(String(s || "")).length; }
  function cut(s, n) { s = String(s || ""); return len(s) > n ? Array.from(s).slice(0, n).join("") + "…" : s; }
  function pct(a, b) { return b > 0 ? Math.round((a / b) * 100) : 0; }
  function fmtNum(n) { return String(Math.round(n * 10) / 10); }

  var state = { seo: null, cro: null, check: null };

  /* ---------------------------------------------------------------- tabs */
  var tabs = $$(".tab");
  function activateTab(id, focusTab) {
    tabs.forEach(function (t) {
      var on = t.id === id;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
    if (focusTab) document.getElementById(id).focus();
    if (history.replaceState) {
      var HASH = { "tab-cro": "#cro", "tab-check": "#check" };
      var url = location.pathname + location.search + (HASH[id] || "#seo");
      history.replaceState(null, "", url);
    }
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { activateTab(t.id); });
    t.addEventListener("keydown", function (e) {
      var i = tabs.indexOf(t);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        activateTab(next.id, true);
      }
    });
  });
  if (location.hash === "#cro") activateTab("tab-cro");
  else if (location.hash === "#check") activateTab("tab-check");

  /* ------------------------------------------------------------- helpers */
  var AI_BOTS = ["gptbot", "ccbot", "perplexitybot", "claudebot", "claude-web", "google-extended", "bytespider", "amazonbot", "applebot-extended"];

  function parseRobots(text) {
    var groups = [], cur = null;
    String(text).split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/#.*/, "").trim();
      if (!line) return;
      var m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
      if (!m) return;
      var k = m[1].toLowerCase(), v = m[2].trim();
      if (k === "user-agent") {
        if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); }
        cur.agents.push(v.toLowerCase());
      } else if (cur && (k === "disallow" || k === "allow")) {
        cur.rules.push({ k: k, v: v });
      }
    });
    return groups;
  }

  function collectTypes(node, out) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) { node.forEach(function (n) { collectTypes(n, out); }); return; }
    if (node["@type"]) { [].concat(node["@type"]).forEach(function (t) { if (typeof t === "string") out.push(t); }); }
    Object.keys(node).forEach(function (k) {
      if (k !== "@type" && node[k] && typeof node[k] === "object") collectTypes(node[k], out);
    });
  }

  var GRADES = [
    { min: 85, label: "튼튼", cls: "good" },
    { min: 70, label: "양호", cls: "good" },
    { min: 50, label: "보통", cls: "mid" },
    { min: 30, label: "취약", cls: "low" },
    { min: 0, label: "위험", cls: "low" }
  ];
  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) if (score >= GRADES[i].min) return GRADES[i];
    return GRADES[GRADES.length - 1];
  }

  var SEO_MSG = {
    high: "검색·공유·AI 검색의 기본은 갖춰져 있습니다. 남은 것은 콘텐츠의 밀도와 꾸준한 업데이트입니다.",
    good: "큰 구멍은 없습니다. 아래 몇 가지를 고치면 손님이 찾아올 확률이 눈에 띄게 올라갑니다.",
    mid: "기본은 있지만 새는 곳이 있습니다. 급한 3가지만 고쳐도 첫인상이 달라집니다.",
    low: "검색엔진이 페이지를 이해하기 어려운 상태입니다. 급한 3가지를 먼저 고치세요.",
    bad: "지금은 검색에서 찾기 어려운 상태입니다. 아래 3가지는 꼭 고치시길 권합니다."
  };
  var CRO_MSG = {
    high: "손님이 행동하기 좋은 페이지입니다. 이제 유입을 늘릴 차례입니다.",
    good: "거의 다 왔습니다. 버튼과 증거만 다듬으면 전환이 달라집니다.",
    mid: "설명은 있지만 손님의 결정을 막는 구멍이 있습니다.",
    low: "손님이 무엇을 얻는지, 왜 믿어야 하는지가 약합니다.",
    bad: "지금은 손님이 와도 행동하지 않을 가능성이 큽니다. 3가지만 먼저 고치세요."
  };
  function msgFor(score, set) {
    if (score >= 85) return set.high;
    if (score >= 70) return set.good;
    if (score >= 50) return set.mid;
    if (score >= 30) return set.low;
    return set.bad;
  }

  /* ------------------------------------------------------------- SEO run */
  function analyzeSeo(src, opts) {
    var doc = new DOMParser().parseFromString(src, "text/html");
    var head = doc.head || doc.documentElement;
    var body = doc.body;
    var bodyText = body ? body.textContent.replace(/\s+/g, " ").trim() : "";
    var bodyEls = body ? body.querySelectorAll("*").length : 0;
    var headOnly = bodyEls === 0 && bodyText.length < 20;

    function meta(names) {
      for (var i = 0; i < names.length; i++) {
        var el = head.querySelector('meta[property="' + names[i] + '"], meta[name="' + names[i] + '"]');
        if (el) return (el.getAttribute("content") || "").trim();
      }
      return "";
    }

    var items = [];
    function add(group, label, w, got, st, val, fix, app) {
      items.push({
        group: group, label: label, w: w, got: got, st: st,
        val: val || "", fix: fix || "", app: app !== false
      });
    }
    var BODY_SKIP = headOnly ? "본문이 없어 판단 제외" : "";

    /* --- 검색 기본 --- */
    var title = (doc.querySelector("title") ? doc.querySelector("title").textContent : "").trim();
    var tLen = len(title), tGot = 0, tSt = "fail", tVal = "없음", tFix = "";
    if (!title) {
      tFix = '<code>&lt;title&gt;지역 · 업종 · 상호&lt;/title&gt;</code>를 &lt;head&gt;에 넣으세요. 예: "남양주 화도읍 빵집 아틀리에 온기 — 매일 아침 천연발효빵". 검색 결과의 파란 제목이 됩니다.';
    } else if (tLen < 10) {
      tGot = 3; tSt = "warn"; tVal = '"' + cut(title, 30) + '" · ' + tLen + "자 (짧음)";
      tFix = "제목이 너무 짧아 무엇을 하는 곳인지 드러나지 않습니다. 지역·업종·상호를 넣어 20~40자로 늘리세요.";
    } else if (tLen > 65) {
      tGot = 3; tSt = "warn"; tVal = tLen + "자 (김)";
      tFix = "65자가 넘으면 검색 결과에서 뒤가 잘립니다. 중요한 말을 앞 30자 안에 넣고 줄이세요.";
    } else {
      tGot = 6; tSt = "pass"; tVal = '"' + cut(title, 34) + '" · ' + tLen + "자";
    }
    add("검색 기본", "페이지 제목(title)", 6, tGot, tSt, tVal, tFix);

    var desc = meta(["description"]);
    var dLen = len(desc), dGot = 0, dSt = "fail", dVal = "없음", dFix = "";
    if (!desc) {
      dFix = '<code>&lt;meta name="description" content="..."&gt;</code>로 80~150자 소개를 넣으세요. 검색 결과 제목 아래 설명이 되고, 손님이 누를지 말지를 가릅니다.';
    } else if (dLen < 50) {
      dGot = 2; dSt = "warn"; dVal = dLen + "자 (짧음)";
      dFix = "설명이 짧아 클릭할 이유가 약합니다. 누구에게 무엇을 주는지 80~150자로 채우세요.";
    } else if (dLen > 170) {
      dGot = 2; dSt = "warn"; dVal = dLen + "자 (김)";
      dFix = "170자가 넘으면 검색 결과에서 잘립니다. 핵심 혜택을 앞쪽으로 옮기고 줄이세요.";
    } else {
      dGot = 5; dSt = "pass"; dVal = dLen + "자";
    }
    add("검색 기본", "검색 설명(meta description)", 5, dGot, dSt, dVal, dFix);

    var vp = meta(["viewport"]);
    add("검색 기본", "모바일 화면 설정(viewport)", 3, vp ? 3 : 0, vp ? "pass" : "fail",
      vp ? "있음" : "없음",
      vp ? "" : '<code>&lt;meta name="viewport" content="width=device-width, initial-scale=1"&gt;</code>가 없으면 휴대폰에서 글씨가 작게 보여 손님이 바로 나갑니다.');

    var lang = (doc.documentElement.getAttribute("lang") || "").trim();
    add("검색 기본", "언어 표시(html lang)", 3, /^ko/i.test(lang) ? 3 : 0, /^ko/i.test(lang) ? "pass" : "fail",
      lang || "없음",
      /^ko/i.test(lang) ? "" : '<code>&lt;html lang="ko"&gt;</code>로 바꾸세요. 검색엔진이 한국어 페이지로 인식합니다.');

    var h1s = body ? body.querySelectorAll("h1") : [];
    var h1n = h1s.length, h1Got = 0, h1St = "fail", h1Val = BODY_SKIP || "0개", h1Fix = "";
    if (!headOnly) {
      if (h1n === 1) { h1Got = 5; h1St = "pass"; h1Val = "1개"; }
      else if (h1n === 0) { h1Val = "0개"; h1Fix = "페이지 주제를 담은 큰 제목(h1)이 없습니다. 로고나 슬로건이 아니라, 손님이 무엇을 얻는지 담은 문장을 h1으로 넣으세요."; }
      else { h1Got = 3; h1St = "warn"; h1Val = h1n + "개 (여러 개)"; h1Fix = "h1이 여러 개면 검색엔진이 주제를 못 정합니다. 가장 중요한 하나만 h1, 나머지는 h2로 바꾸세요."; }
    }
    add("검색 기본", "대표 제목(h1) 한 개", 5, h1Got, h1St, h1Val, h1Fix, !headOnly);

    /* --- 공유·정규화 --- */
    var canonEl = head.querySelector('link[rel="canonical"]');
    var canon = canonEl ? (canonEl.getAttribute("href") || "").trim() : "";
    var cGot = 0, cSt = "fail", cVal = "없음", cFix = "";
    if (!canon) {
      cFix = '<code>&lt;link rel="canonical" href="https://내주소/"&gt;</code>를 넣으세요. 같은 내용이 여러 주소로 보일 때 검색 점수가 나뉘는 것을 막습니다.';
    } else if (!/^https?:\/\//i.test(canon)) {
      cGot = 3; cSt = "warn"; cVal = "상대 주소";
      cFix = "canonical은 https://부터 시작하는 전체 주소로 적어야 합니다.";
    } else {
      cGot = 5; cSt = "pass"; cVal = cut(canon.replace(/^https?:\/\//, ""), 40);
    }
    add("공유·정규화", "대표 주소(canonical)", 5, cGot, cSt, cVal, cFix);

    var ogT = meta(["og:title"]), ogD = meta(["og:description"]);
    var ogTD = (ogT ? 1 : 0) + (ogD ? 1 : 0);
    add("공유·정규화", "카톡 공유 제목·설명(og:title/description)", 4, ogTD === 2 ? 4 : ogTD === 1 ? 2 : 0,
      ogTD === 2 ? "pass" : ogTD === 1 ? "warn" : "fail",
      ogTD === 2 ? "둘 다 있음" : ogTD === 1 ? "하나만 있음" : "없음",
      ogTD === 2 ? "" : '카톡으로 링크를 보내면 제목·설명이 나오게 <code>og:title</code>, <code>og:description</code>을 넣으세요. 없으면 주소만 덩그러니 보입니다.');

    var ogI = meta(["og:image"]);
    var ogIGot = 0, ogISt = "fail", ogIVal = "없음", ogIFix = "";
    if (!ogI) {
      ogIFix = '<code>&lt;meta property="og:image" content="https://.../og.jpg"&gt;</code>를 넣으세요. 1200×630 사진. 카톡 공유의 큰 미리보기 이미지입니다.';
    } else if (!/^https?:\/\//i.test(ogI)) {
      ogIGot = 2; ogISt = "warn"; ogIVal = "상대 주소";
      ogIFix = "og:image는 https://부터 시작하는 전체 주소여야 카톡에서 뜹니다.";
    } else {
      ogIGot = 5; ogISt = "pass"; ogIVal = cut(ogI.split("/").pop(), 30);
    }
    add("공유·정규화", "공유 미리보기 이미지(og:image)", 5, ogIGot, ogISt, ogIVal, ogIFix);

    var tw = meta(["twitter:card"]);
    add("공유·정규화", "트위터/X 카드(twitter:card)", 2, tw ? 2 : 0, tw ? "pass" : "fail",
      tw || "없음",
      tw ? "" : '<code>&lt;meta name="twitter:card" content="summary_large_image"&gt;</code> 한 줄이면 X(트위터) 공유도 사진이 뜹니다.');

    /* --- 구조화 데이터 --- */
    var lds = $$('script[type="application/ld+json"]', doc);
    var types = [], ldOk = 0, ldBad = 0, ldRaw = "";
    lds.forEach(function (s) {
      try { var j = JSON.parse(s.textContent); ldOk++; ldRaw += s.textContent; collectTypes(j, types); }
      catch (e) { ldBad++; }
    });
    var ldGot = ldOk > 0 ? 8 : ldBad > 0 ? 3 : 0;
    add("구조화 데이터", "구조화 데이터(JSON-LD)", 8, ldGot,
      ldOk > 0 ? "pass" : ldBad > 0 ? "warn" : "fail",
      ldOk > 0 ? ldOk + "개 정상" : ldBad > 0 ? "문법 오류 " + ldBad + "개" : "없음",
      ldOk > 0 ? (ldBad > 0 ? "일부 스키마에 문법 오류가 있습니다. 검증기에서 확인하세요." : "")
        : '검색엔진과 AI에게 "무슨 가게인지" 알려주는 코드입니다. <code>&lt;script type="application/ld+json"&gt;</code>로 상호·전화·주소를 넣으세요.');

    var BIZ = /(LocalBusiness|Store|Restaurant|CafeOrCoffeeShop|Bakery|HairSalon|BeautySalon|NailSalon|ProfessionalService|HomeAndConstructionBusiness|Electrician|Plumber|RoofingContractor|GeneralContractor|MedicalBusiness|Dentist|Physician|AutoRepair|LodgingBusiness|Organization|Corporation|Product|Service|Course|Event)/i;
    var hasBiz = types.some(function (t) { return BIZ.test(t); });
    var onlyGeneric = ldOk > 0 && !hasBiz;
    add("구조화 데이터", "업종에 맞는 스키마 종류", 6, hasBiz ? 6 : onlyGeneric ? 3 : 0,
      hasBiz ? "pass" : onlyGeneric ? "warn" : "fail",
      types.length ? types.slice(0, 4).join(", ") : "없음",
      hasBiz ? "" : onlyGeneric
        ? "WebSite·WebPage만으로는 업종이 드러나지 않습니다. 매장은 LocalBusiness(또는 Restaurant·Store·HairSalon), 온라인 판매는 Product를 추가하세요."
        : "상호·주소·전화가 담긴 LocalBusiness(매장) 또는 Product(상품) 스키마를 넣으세요.");

    /* --- 콘텐츠·GEO --- */
    var h2n = body ? body.querySelectorAll("h2").length : 0;
    add("콘텐츠·GEO", "소제목(h2) 구조", 4, !headOnly ? (h2n >= 2 ? 4 : h2n === 1 ? 2 : 0) : 0,
      !headOnly ? (h2n >= 2 ? "pass" : h2n === 1 ? "warn" : "fail") : "info",
      headOnly ? BODY_SKIP : h2n + "개",
      !headOnly && h2n < 2 ? "소제목(h2)으로 3~5개 단락을 나누세요. 검색엔진과 AI가 내용을 집어가기 쉬워집니다." : "", !headOnly);

    var qCount = 0;
    if (body) {
      $$("h2, h3", body).forEach(function (h) {
        var t = h.textContent.trim();
        if (/[?？]\s*$/.test(t) || /(까요|나요|가요|인가요|있나요|없나요|될까요)\s*[?.!]?$/.test(t)) qCount++;
      });
    }
    var hasFaq = types.some(function (t) { return /FAQPage/i.test(t); });
    var faqGot = hasFaq || qCount >= 2 ? 6 : qCount === 1 ? 3 : 0;
    add("콘텐츠·GEO", "질문형 소제목·FAQ", 6, headOnly ? 0 : faqGot,
      headOnly ? "info" : faqGot === 6 ? "pass" : faqGot === 3 ? "warn" : "fail",
      headOnly ? BODY_SKIP : hasFaq ? "FAQ 스키마 있음" : qCount + "개",
      !headOnly && faqGot < 6 ? "손님이 실제로 묻는 질문 3~5개를 소제목으로 만들고, 첫 문장에 답을 먼저 쓰세요. AI 검색이 인용하기 좋은 형태입니다." : "", !headOnly);

    var lists = body ? body.querySelectorAll("ul, ol, table").length : 0;
    add("콘텐츠·GEO", "목록·표로 정리", 4, headOnly ? 0 : (lists > 0 ? 4 : 0),
      headOnly ? "info" : lists > 0 ? "pass" : "fail",
      headOnly ? BODY_SKIP : lists + "개",
      !headOnly && lists === 0 ? "가격·메뉴·진행 순서는 목록이나 표로 정리하세요. 문단에 묻어 두면 아무도 읽지 않습니다." : "", !headOnly);

    var firstP = "";
    if (body) {
      var ps = $$("p", body);
      for (var i = 0; i < ps.length; i++) {
        var t = ps[i].textContent.replace(/\s+/g, " ").trim();
        if (len(t) >= 20) { firstP = t; break; }
      }
    }
    var fpLen = len(firstP);
    var fpGot = fpLen >= 40 ? 5 : fpLen >= 20 ? 3 : 0;
    add("콘텐츠·GEO", "첫 문단에 핵심 답", 5, headOnly ? 0 : fpGot,
      headOnly ? "info" : fpGot === 5 ? "pass" : fpGot === 3 ? "warn" : "fail",
      headOnly ? BODY_SKIP : fpLen + "자",
      !headOnly && fpGot < 5 ? "첫 문단 40자 안에 \"무엇을, 누구에게, 어디서\"를 답하세요. AI 검색은 페이지 앞부분을 먼저 인용합니다." : "", !headOnly);

    var imgs = body ? $$("img", body) : [];
    var noAlt = imgs.filter(function (im) { return !(im.getAttribute("alt") || "").trim(); }).length;
    var altRatio = imgs.length ? (imgs.length - noAlt) / imgs.length : 1;
    var altGot = !imgs.length ? 0 : altRatio >= 0.9 ? 5 : altRatio >= 0.6 ? 3 : 1;
    add("콘텐츠·GEO", "사진 설명(alt)", 5, headOnly || !imgs.length ? 0 : altGot,
      headOnly || !imgs.length ? "info" : altGot === 5 ? "pass" : altGot === 3 ? "warn" : "fail",
      headOnly ? BODY_SKIP : !imgs.length ? "사진 없음 (해당 없음)" : (imgs.length - noAlt) + "/" + imgs.length + "개",
      !headOnly && imgs.length && altGot < 5 ? "사진마다 무엇이 보이는지 alt를 넣으세요. \"이미지1\" 대신 \"화도읍 매장 외관\"처럼. 검색과 화면읽기 모두에 쓰입니다." : "",
      !headOnly && imgs.length > 0);

    /* --- 크롤링 --- */
    var rState = opts.robots.state, rText = opts.robots.text;
    var rApp = !!(rText || rState !== "unknown");
    var rGot = 0, rSt = rApp ? "fail" : "info", rVal = "확인 안 됨 (점수 제외)", rFix = "";
    if (rText) {
      var robotsGroups = parseRobots(rText);
      var hasSitemapLine = /^\s*sitemap\s*:/im.test(rText);
      var blocksAll = robotsGroups.some(function (g) { return g.agents.indexOf("*") > -1 && g.rules.some(function (r) { return r.k === "disallow" && r.v === "/"; }); });
      var aiBlocked = robotsGroups.filter(function (g) {
        return g.agents.some(function (a) { return AI_BOTS.indexOf(a) > -1; }) &&
          g.rules.some(function (r) { return r.k === "disallow" && r.v === "/"; });
      }).map(function (g) { return g.agents.join("/"); });
      if (blocksAll) {
        rSt = "fail"; rVal = "전체 차단(Disallow: /)";
        rFix = "robots.txt가 모든 검색엔진을 막고 있습니다. 이대로면 검색에 전혀 나오지 않습니다. <code>Disallow: /</code>를 지우세요.";
      } else if (!hasSitemapLine) {
        rGot = 4; rSt = "warn"; rVal = "있음 · Sitemap 줄 없음";
        rFix = "robots.txt 끝에 <code>Sitemap: https://내주소/sitemap.xml</code> 한 줄을 넣으세요. 검색엔진이 사이트맵을 더 빨리 찾습니다.";
      } else {
        rGot = 7; rSt = "pass"; rVal = "있음 · Sitemap 연결됨";
      }
      if (aiBlocked.length) {
        rVal += " · AI 크롤러 차단: " + cut(aiBlocked.join(", "), 40);
        if (rGot === 7) { rGot = 5; rSt = "warn"; }
        rFix = (rFix ? rFix + " " : "") + "ChatGPT·퍼플렉시티 같은 AI 검색에 인용되려면 GPTBot·PerplexityBot을 막지 마세요.";
      }
    } else if (rState === "yes") {
      rGot = 5; rSt = "warn"; rVal = "있다고 응답 (직접 확인 권장)";
      rFix = "주소 끝에 <code>/robots.txt</code>를 붙여, <code>Sitemap:</code> 줄과 <code>Disallow: /</code>가 없는지 확인하세요.";
    } else if (rState === "no") {
      rVal = "없음"; rFix = "robots.txt가 없어도 색인은 되지만, 사이트맵 위치를 알려줄 수 없습니다. <code>User-agent: *</code> / <code>Allow: /</code> / <code>Sitemap: ...</code> 세 줄이면 충분합니다.";
    } else {
      rFix = "주소 끝에 <code>/robots.txt</code>를 붙여 내용을 확인하고, 위 칸에 붙여넣으면 정확히 진단해 드립니다.";
    }
    add("크롤링", "robots.txt", 7, rGot, rSt, rVal, rFix, rApp);

    var sState = opts.sitemap.state, sText = opts.sitemap.text;
    var sApp = !!(sText || sState !== "unknown");
    var sGot = 0, sSt = sApp ? "fail" : "info", sVal = "확인 안 됨 (점수 제외)", sFix = "";
    if (sText) {
      var locs = (sText.match(/<loc>/gi) || []).length;
      if (locs > 0) { sGot = 6; sSt = "pass"; sVal = locs + "개 주소"; }
      else { sGot = 2; sSt = "warn"; sVal = "url 없음"; sFix = "sitemap.xml 안에 <code>&lt;loc&gt;주소&lt;/loc&gt;</code>가 없습니다. 페이지 주소를 넣고 사이트맵 형식으로 만드세요."; }
    } else if (sState === "yes") {
      sGot = 4; sSt = "warn"; sVal = "있다고 응답 (직접 확인 권장)";
      sFix = "구글 서치콘솔·네이버 서치어드바이저에 사이트맵 주소를 제출했는지도 확인하세요.";
    } else if (sState === "no") {
      sVal = "없음";
      sFix = "페이지 주소를 모은 sitemap.xml을 만들고, 구글 서치콘솔·네이버 서치어드바이저에 제출하세요. 새 페이지가 빨리 검색됩니다.";
    } else {
      sFix = "주소 끝에 <code>/sitemap.xml</code>을 붙여 열리는지 확인하세요.";
    }
    add("크롤링", "사이트맵(sitemap.xml)", 6, sGot, sSt, sVal, sFix, sApp);

    var robotsMeta = meta(["robots"]);
    var noindex = /noindex/i.test(robotsMeta);
    add("크롤링", "검색 노출 허용(noindex)", 5, noindex ? 0 : 5, noindex ? "fail" : "pass",
      noindex ? "noindex 설정됨" : "정상",
      noindex ? "<code>&lt;meta name=\"robots\" content=\"noindex\"&gt;</code>가 있습니다. 검색에서 빠지도록 스스로 설정한 상태입니다. 노출하려면 이 줄을 지우세요." : "");

    var lState = opts.llms.state, lText = opts.llms.text;
    var lVal = lText ? "있음 (" + len(lText) + "자)" : lState === "yes" ? "있다고 응답" : lState === "no" ? "없음" : "확인 안 됨";
    items.push({
      group: "크롤링", label: "AI 안내 파일(llms.txt)", w: 0, got: 0,
      st: lText || lState === "yes" ? "pass" : "info", val: lVal,
      fix: "구글은 llms.txt를 순위 요소로 보지 않습니다(2026 기준). 일부 AI 도구가 참고하는 안내 파일이라 있으면 손해는 없지만, 점수에는 넣지 않았습니다.",
      app: true
    });

    /* --- 신뢰·접근성 --- */
    var telLink = body && body.querySelector('a[href^="tel:"]');
    var phoneText = /(0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4})/.test(bodyText);
    var hasContact = !!(telLink || phoneText);
    add("신뢰·접근성", "전화·연락처 연결", 3, headOnly ? 0 : (hasContact ? 3 : 0),
      headOnly ? "info" : hasContact ? "pass" : "fail",
      headOnly ? BODY_SKIP : hasContact ? "있음" : "없음",
      !headOnly && !hasContact ? "전화번호를 <code>&lt;a href=\"tel:+821024990516\"&gt;</code>로 감싸세요. 휴대폰에서 누르면 바로 걸립니다." : "", !headOnly);

    var modMeta = meta(["article:modified_time", "last-modified", "og:updated_time"]);
    var hasMod = !!modMeta || /dateModified/i.test(ldRaw) || (body && body.querySelector("time[datetime]"));
    add("신뢰·접근성", "최신 수정일 표시", 3, hasMod ? 3 : 0, hasMod ? "pass" : "fail",
      modMeta ? cut(modMeta, 24) : hasMod ? "구조화 데이터에 있음" : "없음",
      hasMod ? "" : "최신 수정일(article:modified_time 또는 JSON-LD dateModified)을 넣으세요. 가격·사진이 바뀌면 함께 갱신해야 검색과 AI가 최신으로 봅니다.");

    /* --- score --- */
    var appItems = items.filter(function (it) { return it.app && it.w > 0; });
    var total = appItems.reduce(function (s, it) { return s + it.w; }, 0);
    var earned = appItems.reduce(function (s, it) { return s + it.got; }, 0);
    var score = pct(earned, total);

    var groups = {};
    appItems.forEach(function (it) {
      groups[it.group] = groups[it.group] || { w: 0, got: 0 };
      groups[it.group].w += it.w; groups[it.group].got += it.got;
    });

    var fixes = items.filter(function (it) { return it.app && it.w > 0 && it.got < it.w; })
      .sort(function (a, b) { return (b.w - b.got) - (a.w - a.got) || b.w - a.w; })
      .slice(0, 3);
    var wins = items.filter(function (it) { return it.st === "pass" && it.w >= 3; }).slice(0, 5);

    return {
      kind: "seo", score: score, grade: gradeOf(score), msg: msgFor(score, SEO_MSG),
      items: items, fixes: fixes, wins: wins, groups: groups,
      judged: appItems.length, totalItems: items.filter(function (it) { return it.w > 0; }).length,
      target: opts.url, headOnly: headOnly, dest: opts.dest
    };
  }

  /* ------------------------------------------------------------- render */
  function scoreRing(score, grade) {
    var C = 2 * Math.PI * 52;
    return '<div class="score"><svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle class="score-track" cx="60" cy="60" r="52"></circle>' +
      '<circle class="score-fill" cx="60" cy="60" r="52" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-p="' + score + '"></circle>' +
      '</svg><div class="score-num"><strong>' + score + '</strong><span>/ 100</span><em>' + grade.label + '</em></div></div>';
  }

  function areaBars(groups) {
    var order = ["검색 기본", "공유·정규화", "구조화 데이터", "콘텐츠·GEO", "크롤링", "신뢰·접근성",
      "첫 3초·메시지", "증거·신뢰", "오퍼·가격", "행동 유도", "모바일·일관성",
      "첫 3초", "숫자·신뢰", "가격·절차", "문의 동선", "모바일", "기술·마감"];
    var html = "";
    order.forEach(function (name) {
      var g = groups[name];
      if (!g || !g.w) return;
      var p = pct(g.got, g.w);
      var cls = p >= 85 ? "g" : p >= 55 ? "m" : "";
      html += '<div class="area"><div class="area-top"><b>' + esc(name) + '</b><span>' + fmtNum(g.got) + " / " + g.w + "</span></div>" +
        '<div class="track"><i class="' + cls + '" style="width:' + p + '%"></i></div></div>';
    });
    return '<div class="areas">' + html + "</div>";
  }

  function fixesList(fixes) {
    if (!fixes.length) return '<p class="win-chip">급한 수리가 없습니다. 아주 잘 되어 있습니다.</p>';
    var html = '<ol class="fixes">';
    fixes.forEach(function (f) {
      html += "<li><div><strong>" + esc(f.label) + '<span class="w">' + f.w + "점</span></strong><p>" + f.fix + "</p></div></li>";
    });
    return html + "</ol>";
  }

  function tableHtml(items, isCro) {
    var html = '<details class="checklist"><summary><span>전체 항목 ' + items.length + '개 보기</span></summary><div class="table-wrap"><table class="check ' + (isCro ? "cro" : "seo") + '">' +
      (isCro ? "<thead><tr><th>영역</th><th>항목</th><th>응답</th><th>점수</th></tr></thead><tbody>"
        : "<thead><tr><th>상태</th><th>항목</th><th>확인 결과</th><th>수리 방법</th></tr></thead><tbody>");
    var lastGroup = "";
    items.forEach(function (it) {
      if (!isCro && it.group !== lastGroup) {
        html += '<tr class="check-group"><td colspan="4">' + esc(it.group) + "</td></tr>";
        lastGroup = it.group;
      }
      if (isCro) {
        var mark = it.ratio >= 1 ? "st-pass" : it.ratio > 0 ? "st-warn" : "st-fail";
        var word = it.ratio >= 1 ? "그렇다" : it.ratio > 0 ? "애매하다" : "아니다";
        html += "<tr><td class=\"val\">" + esc(it.group) + "</td><td>" + esc(it.label) + "</td><td class=\"" + mark + "\">" + word + "</td><td class=\"st\">" + Math.round(it.got) + " / " + it.w + "</td></tr>";
      } else {
        var cls = "st-" + (it.st === "info" ? "info" : it.st);
        var icon = it.st === "pass" ? "✓" : it.st === "warn" ? "!" : it.st === "fail" ? "✗" : "–";
        html += "<tr><td class=\"st " + cls + "\">" + icon + "</td><td>" + esc(it.label) + "</td><td class=\"val\">" + esc(it.val) + "</td><td class=\"fix-cell\">" +
          (it.got < it.w || it.w === 0 ? it.fix : "") + "</td></tr>";
      }
    });
    return html + "</tbody></table></div></details>";
  }
  function actionsHtml(kind) {
    return '<div class="report-actions no-print">' +
      '<button type="button" class="btn btn-primary btn-sm" data-copy="' + kind + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h8a2 2 0 0 1 2 2v10h-2V5H9V3Zm-4 4h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm0 2v10h8V9H5Z" fill="currentColor"/></svg>' +
      '결과 복사 (카톡·문자)</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-print="' + kind + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v4H6V3Zm-2 5h16a2 2 0 0 1 2 2v6h-4v4H6v-4H2v-6a2 2 0 0 1 2-2Zm4 7v3h8v-3H8Z" fill="currentColor"/></svg>' +
      'A4 인쇄 / PDF 저장</button>' +
      '<span class="status" aria-live="polite"></span></div>';
  }

  function renderSeo(res) {
    var el = $("#result-seo");
    var meta = [];
    meta.push("<span>대상 <b>" + esc(res.dest) + "</b></span>");
    meta.push("<span>진단일 <b>" + esc(today()) + "</b></span>");
    meta.push("<span>판단 항목 <b>" + res.judged + " / " + res.totalItems + "</b></span>");
    if (res.headOnly) meta.push("<span>본문 없음 — 구조 항목 제외</span>");

    var wins = res.wins.length ? '<div class="block"><div class="block-head"><h3>잘 되어 있는 것</h3></div><div class="wins">' +
      res.wins.map(function (w) { return '<span class="win-chip">✓ ' + esc(w.label) + "</span>"; }).join("") + "</div></div>" : "";

    el.innerHTML =
      '<article class="report ' + res.grade.cls + '" id="report-seo-card">' +
      '<div class="report-hero">' + scoreRing(res.score, res.grade) +
      '<div class="report-title"><p class="eyebrow">HOMEPAGE · SEO + AI SEARCH</p><h2>홈페이지 검색 진단</h2>' +
      '<p class="lede">' + esc(res.msg) + "</p>" +
      '<div class="report-meta">' + meta.join("") + "</div></div></div>" +
      '<div class="report-body">' +
      '<div class="block"><div class="block-head"><h3>가장 급한 수리 3가지</h3><p>점수가 큰 순서입니다</p></div>' + fixesList(res.fixes) + "</div>" +
      wins +
      '<div class="block"><div class="block-head"><h3>영역별 점수</h3></div>' + areaBars(res.groups) + "</div>" +
      '<div class="block">' + tableHtml(res.items, false) + "</div>" +
      "</div>" + actionsHtml("seo") + "</article>";

    animateRing(el);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function animateRing(scope) {
    var c = scope.querySelector(".score-fill");
    if (!c) return;
    var p = parseFloat(c.getAttribute("data-p")) || 0;
    var C = 2 * Math.PI * 52;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { c.style.strokeDashoffset = (C * (1 - p / 100)).toFixed(1); });
    });
  }

  /* ------------------------------------------------------------- CRO run */
  var CRO_FIX = {
    q1: "첫 화면 맨 위에 \"누구에게 · 무엇을 · 어디서\"를 한 문장으로 넣으세요. 예: \"남양주 화도읍에서 매일 아침 굽는 천연발효 빵, 아틀리에 온기.\" 사진보다 문장이 먼저 보이게 하세요.",
    q2: "헤드라인을 \"우리는 ~합니다\"에서 \"손님은 ~하게 됩니다\"로 바꾸세요. 기능(24시간 예약)이 아니라 결과(밤 10시에도 예약 끝)를 쓰세요.",
    q3: "손님이 검색창에 치는 말을 그대로 쓰세요. \"프리미엄 토탈 케어\" 대신 \"손톱이 자라서 다시 오셨죠? 3주 만에 깔끔하게.\"",
    q4: "같은 각도에서 찍은 전·후 사진 2장을 나란히. 문장보다 사진이 먼저, 그 아래 한 줄 설명을 붙이세요.",
    q5: "후기를 버튼 바로 위로 옮기세요. 이름·얼굴·구체적 상황(예: \"화도읍 30평 아파트, 3일 만에\")이 있는 후기 3개면 충분합니다.",
    q6: "\"상담 후 안내\"만 있으면 손님은 비교할 수 없어 떠납니다. \"기본 30만 원부터\"처럼 시작가나 범위를 쓰세요.",
    q7: "\"무엇이 포함되는지\"를 체크 목록으로 정리하세요. 빠지는 것도 한 줄로 적으면 오히려 신뢰가 올라갑니다.",
    q8: "FAQ 5개를 실제 문의에서 뽑으세요. \"환불되나요\", \"얼마나 걸리나요\", \"우리 가게도 되나요\" — 답은 첫 문장에.",
    q9: "버튼을 하나만 남기고 나머지는 작은 글씨 링크로. 첫 화면·중간·끝에 같은 버튼을 반복하세요.",
    q10: "\"신청하기\" 대신 \"무료 진단 받기\", \"우리 가게 견적 보기\"처럼 손님이 얻는 것을 쓰세요.",
    q11: "본문 16px 이상, 버튼 높이 44px 이상. 엄지손가락 하나로 잡고 눌러 보세요.",
    q12: "한 페이지에 주장 하나. \"싸다\"를 고르면 가격을, \"고급\"을 고르면 사진과 후기를 앞에 두세요."
  };

  function readCro() {
    var items = [], missing = 0;
    $$(".q").forEach(function (fs) {
      var name = fs.getAttribute("data-id");
      var w = parseFloat(fs.getAttribute("data-w")) || 0;
      var group = fs.getAttribute("data-group") || "";
      var legend = fs.querySelector("legend");
      var label = legend ? legend.textContent.replace(/^\s*\d+\s*/, "").replace(/\s+/g, " ").trim() : name;
      var checked = fs.querySelector('input[name="' + name + '"]:checked');
      if (!checked) missing++;
      var ratio = checked ? parseFloat(checked.value) : 0;
      items.push({ group: group, label: label, w: w, got: w * ratio, ratio: ratio, fix: CRO_FIX[name] || "" });
    });
    return { items: items, missing: missing };
  }

  function renderCro(res) {
    var el = $("#result-cro");
    var groups = {};
    res.items.forEach(function (it) {
      groups[it.group] = groups[it.group] || { w: 0, got: 0 };
      groups[it.group].w += it.w; groups[it.group].got += it.got;
    });
    var fixes = res.items.filter(function (it) { return it.ratio < 1; })
      .sort(function (a, b) { return (b.w * (1 - b.ratio)) - (a.w * (1 - a.ratio)) || b.w - a.w; })
      .slice(0, 3);
    var wins = res.items.filter(function (it) { return it.ratio === 1; });

    var fixHtml = '<ol class="fixes">' + fixes.map(function (f) {
      return "<li><div><strong>" + esc(cut(f.label, 60)) + '<span class="w">' + f.w + "점</span></strong><p>" + esc(f.fix) + "</p></div></li>";
    }).join("") + "</ol>";
    if (!fixes.length) fixHtml = '<p class="win-chip">12항목 모두 통과했습니다. 아주 잘 되어 있습니다.</p>';

    el.innerHTML =
      '<article class="report ' + res.grade.cls + '" id="report-cro-card">' +
      '<div class="report-hero">' + scoreRing(res.score, res.grade) +
      '<div class="report-title"><p class="eyebrow">LANDING · COPY + CRO</p><h2>상세페이지 전환율 진단</h2>' +
      '<p class="lede">' + esc(res.msg) + "</p>" +
      '<div class="report-meta"><span>진단일 <b>' + esc(today()) + "</b></span><span>응답 <b>12 / 12</b></span><span>만점 <b>30점</b></span></div></div></div>" +
      '<div class="report-body">' +
      '<div class="block"><div class="block-head"><h3>가장 먼저 고칠 3가지</h3><p>점수를 가장 많이 잃은 항목입니다</p></div>' + fixHtml + "</div>" +
      '<div class="block"><div class="block-head"><h3>영역별 점수</h3></div>' + areaBars(groups) + "</div>" +
      (wins.length ? '<div class="block"><div class="block-head"><h3>이미 잘 되어 있는 것</h3></div><div class="wins">' +
        wins.map(function (w) { return '<span class="win-chip">✓ ' + esc(cut(w.label, 64)) + "</span>"; }).join("") + "</div></div>" : "") +
      '<div class="block">' + tableHtml(res.items, true) + "</div>" +
      "</div>" + actionsHtml("cro") + "</article>";

    animateRing(el);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ------------------------------------------- 문의 전환 12항목 점검 */
  var CHECK_FIX = {
    k1: "첫 화면 맨 위에 ‘누구에게 · 무엇을 · 어디서’를 한 문장으로 넣으세요. 예: ‘남양주 화도읍에서 2014년부터 짓는 단독주택, ○○건설.’ 사진보다 문장이 먼저 보이게 하고, 헤드라인 후보 3개 중 하나를 골라 확정합니다.",
    k2: "‘경험 많음 · 최고의 기술력’을 찾아 ‘2014년부터 12년, 시공 4,000건’처럼 확인되는 숫자로 바꾸세요. 확인되지 않은 숫자는 쓰지 말고 [입력 필요]로 남겼다가 사장님께 확인합니다.",
    k3: "문의 직전에 망설이는 것을 5개 적고(추가금·실력·기간·연락 귀찮음·A/S) 답하는 섹션을 숫자 다음, 서비스 앞에 넣으세요. ‘추가금은 견적서에 다 적습니다’처럼 한 줄로 끊어 줍니다.",
    k4: "같은 각도·같은 거리에서 찍은 전·후 사진을 사례 3건 이상. 사진이 없으면 지어내지 말고 사진 요청 목록([사진 필요])을 사장님께 먼저 보냅니다.",
    k5: "‘상담 후 안내’만 있으면 손님은 비교를 못 해 떠납니다. ‘기본 30만 원부터(평수별)’, ‘1박 12만 원부터’처럼 시작가나 가격이 정해지는 기준을 쓰세요.",
    k6: "‘문의 → 방문 견적 → 계약 → 작업 → A/S’처럼 4~5단계로 나누고, 단계마다 걸리는 시간(당일·3일·1주)을 붙이세요.",
    k7: "FAQ는 실제 문의에서 5개 이상 뽑으세요. 답은 첫 문장에 결론부터. <details>로 접어 두면 스크롤이 길어지지 않습니다.",
    k8: "헤더 · 중간 섹션 끝 · 맨 아래 · 모바일 하단 고정 — 네 곳에 같은 행동 버튼을 두고, 문구도 ‘무료 견적 받기’ 하나로 통일하세요.",
    k9: "휴대폰으로 직접 눌러 보세요. tel: · sms: · 카톡 채널 · 예약 링크가 살아 있는지, PC에서 전화번호를 눌러 바로 걸리는지 확인합니다. 죽은 링크 하나가 문의를 끊습니다.",
    k10: "브라우저 폭 360px에서 확인하세요. 표는 가로 스크롤(.table-wrap)로 감싸고, 하단 고정 바 높이만큼 body에 padding-bottom을 주고, 긴 제목·주소는 줄바꿈되게 합니다.",
    k11: "페이지별 title(60자 이내) · description(80~120자) · og:image(1200×630) · 업종에 맞는 JSON-LD(LocalBusiness) · sitemap.xml · robots.txt를 넣고, 서치콘솔·서치어드바이저에 등록합니다. 1번 탭에서 자동 진단됩니다.",
    k12: "페이지 소스에서 ‘입력 필요’, ‘사진 필요’, ‘TODO’, ‘lorem’을 검색해 0건인지 확인하세요. 남은 칸은 사장님 확인 목록 표로 뽑아 전달하고, 확인 전에는 납품하지 않습니다."
  };

  var CHECK_GRADES = [
    { min: 90, label: "납품 가능", cls: "good" },
    { min: 75, label: "거의 완성", cls: "good" },
    { min: 55, label: "보완 필요", cls: "mid" },
    { min: 35, label: "구조 보강", cls: "low" },
    { min: 0, label: "미완성", cls: "low" }
  ];
  function checkGradeOf(score) {
    for (var i = 0; i < CHECK_GRADES.length; i++) if (score >= CHECK_GRADES[i].min) return CHECK_GRADES[i];
    return CHECK_GRADES[CHECK_GRADES.length - 1];
  }
  var CHECK_MSG = {
    high: "납품해도 되는 구조입니다. 남은 것은 숫자·후기·사진을 최신으로 유지하는 일입니다.",
    good: "문의 동선은 거의 다 갖춰졌습니다. 비어 있는 한두 항목만 채우면 납품 기준을 넘습니다.",
    mid: "모양은 있지만 손님이 망설이는 지점이 남아 있습니다. 아래 3가지를 먼저 채우세요.",
    low: "문의로 이어지는 구조가 아직 약합니다. 첫 화면·가격·문의 버튼부터 순서대로 손보세요.",
    bad: "지금은 손님이 와도 문의하지 않을 가능성이 큽니다. 12항목 중 아래 3가지만 먼저 고치세요."
  };

  function readCheck() {
    var items = [], missing = 0;
    $$(".cq").forEach(function (row) {
      var name = row.getAttribute("data-id");
      var w = parseFloat(row.getAttribute("data-w")) || 1;
      var group = row.getAttribute("data-group") || "";
      var short = row.getAttribute("data-short") || name;
      var labelEl = row.querySelector(".cq-label");
      var label = labelEl ? labelEl.textContent.replace(/\s+/g, " ").trim() : name;
      var checked = row.querySelector('input[name="' + name + '"]:checked');
      if (!checked) missing++;
      var ratio = checked ? parseFloat(checked.value) : 0;
      items.push({ group: group, label: label, short: short, w: w, got: w * ratio, ratio: ratio, fix: CHECK_FIX[name] || "" });
    });
    return { items: items, missing: missing };
  }

  function checkTable(items) {
    var html = '<details class="checklist"><summary><span>전체 ' + items.length + '항목 보기</span></summary><div class="table-wrap"><table class="check ck">' +
      '<thead><tr><th>판정</th><th>항목</th><th>점수</th><th>고치는 법</th></tr></thead><tbody>';
    var lastGroup = "";
    items.forEach(function (it) {
      if (it.group !== lastGroup) {
        html += '<tr class="check-group"><td colspan="4">' + esc(it.group) + "</td></tr>";
        lastGroup = it.group;
      }
      var mark = it.ratio >= 1 ? "st-pass" : it.ratio > 0 ? "st-warn" : "st-fail";
      var word = it.ratio >= 1 ? "○ 충족" : it.ratio > 0 ? "△ 보완" : "✗ 없음";
      html += '<tr><td class="st ' + mark + '">' + word + "</td><td>" + esc(it.label) + '</td><td class="val">' + fmtNum(it.got) + " / " + it.w + "</td><td class=\"fix-cell\">" +
        (it.ratio < 1 ? esc(it.fix) : "") + "</td></tr>";
    });
    return html + "</tbody></table></div></details>";
  }

  function renderCheck(res) {
    var el = $("#result-check");
    var groups = {};
    res.items.forEach(function (it) {
      groups[it.group] = groups[it.group] || { w: 0, got: 0 };
      groups[it.group].w += it.w; groups[it.group].got += it.got;
    });
    var fixes = res.items.filter(function (it) { return it.ratio < 1; })
      .sort(function (a, b) { return (b.w * (1 - b.ratio)) - (a.w * (1 - a.ratio)) || b.w - a.w; })
      .slice(0, 3);
    var wins = res.items.filter(function (it) { return it.ratio === 1; });

    var fixHtml = fixes.length
      ? '<ol class="fixes">' + fixes.map(function (f) {
        return "<li><div><strong>" + esc(cut(f.label, 62)) + '<span class="w">' + f.w + "점</span></strong><p>" + esc(f.fix) + "</p></div></li>";
      }).join("") + "</ol>"
      : '<p class="win-chip">12항목 모두 충족입니다. 납품 기준을 넘었습니다.</p>';

    el.innerHTML =
      '<article class="report ' + res.grade.cls + '" id="report-check-card">' +
      '<div class="report-hero">' + scoreRing(res.score, res.grade) +
      '<div class="report-title"><p class="eyebrow">DELIVERY · INQUIRY STRUCTURE</p><h2>문의 전환 12항목 점검</h2>' +
      '<p class="lede">' + esc(res.msg) + "</p>" +
      '<div class="report-meta"><span>판정일 <b>' + esc(today()) + "</b></span><span>판정 <b>" + res.items.length + " / " + res.items.length + "</b></span><span>만점 <b>" + res.total + "점</b></span></div></div></div>" +
      '<div class="report-body">' +
      '<div class="block"><div class="block-head"><h3>먼저 고칠 3가지</h3><p>점수를 가장 많이 잃은 항목입니다</p></div>' + fixHtml + "</div>" +
      '<div class="block"><div class="block-head"><h3>영역별 점수</h3></div>' + areaBars(groups) + "</div>" +
      (wins.length ? '<div class="block"><div class="block-head"><h3>이미 갖춰진 것</h3></div><div class="wins">' +
        wins.map(function (w) { return '<span class="win-chip">○ ' + esc(w.short) + "</span>"; }).join("") + "</div></div>" : "") +
      '<div class="block">' + checkTable(res.items) + "</div>" +
      "</div>" + actionsHtml("check") + "</article>";

    animateRing(el);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* -------------------------------------------------------------- events */
  function today() {
    var d = new Date();
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ".";
  }

  function parseTarget(url) {
    if (!url) return "";
    try {
      var u = new URL(url);
      return u.hostname.replace(/^www\./, "") + (u.pathname !== "/" ? u.pathname : "");
    } catch (e) { return url; }
  }

  $("#run-seo").addEventListener("click", function () {
    var note = $("#seo-note");
    var src = $("#html-input").value.trim();
    var url = $("#site-url").value.trim();
    note.innerHTML = "";

    if (!src) {
      note.innerHTML = "HTML 소스를 붙여넣어 주세요. 위 <strong>‘소스 보는 방법’</strong>을 참고하시면 30초면 됩니다." +
        (url ? ' 주소만으로는 페이지 안을 읽을 수 없습니다. <a href="tel:+821024990516">전화 주시면</a> 대신 진단해 드립니다.' : "");
      return;
    }
    if (!/<[a-z!]/i.test(src)) {
      note.textContent = "HTML 소스가 아닌 것 같습니다. 주소가 아니라 페이지 소스 전체를 붙여넣어 주세요.";
      return;
    }
    if (src.length > 600000) {
      note.textContent = "소스가 너무 큽니다(60만 자 초과). <head> 부분만 붙여넣어 주세요.";
      return;
    }

    var opts = {
      url: url,
      dest: parseTarget(url) || "붙여넣은 HTML",
      robots: { text: $("#robots-input").value.trim(), state: $("#robots-state").value },
      sitemap: { text: $("#sitemap-input").value.trim(), state: $("#sitemap-state").value },
      llms: { text: $("#llms-input").value.trim(), state: $("#llms-state").value }
    };

    var res;
    try { res = analyzeSeo(src, opts); }
    catch (e) {
      note.textContent = "소스를 읽지 못했습니다. 페이지 전체 소스인지 확인해 주세요.";
      return;
    }
    state.seo = res;
    renderSeo(res);
    note.textContent = "";
  });

  $("#cro-form").addEventListener("change", function () {
    var answered = $$(".q input:checked").length;
    $("#cro-count").textContent = answered + " / 12 응답";
    $("#cro-bar").style.width = (answered / 12 * 100) + "%";
  });

  $("#cro-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var note = $("#cro-note");
    var r = readCro();
    if (r.missing > 0) {
      note.textContent = r.missing + "문항이 남았습니다. 12문항을 모두 답해 주세요. 애매하면 ‘애매하다’를 고르시면 됩니다.";
      var firstEmpty = $$(".q").filter(function (fs) { return !fs.querySelector("input:checked"); })[0];
      if (firstEmpty) firstEmpty.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    note.textContent = "";
    var total = r.items.reduce(function (s, it) { return s + it.w; }, 0);
    var got = r.items.reduce(function (s, it) { return s + it.got; }, 0);
    var score = Math.round(got / total * 100);
    var res = { items: r.items, score: score, grade: gradeOf(score), msg: msgFor(score, CRO_MSG) };
    state.cro = res;
    renderCro(res);
  });

  $("#check-form").addEventListener("change", function () {
    var answered = $$(".cq input:checked").length;
    $("#check-count").textContent = answered + " / 12 판정";
    $("#check-bar").style.width = (answered / 12 * 100) + "%";
  });

  $("#check-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var note = $("#check-note");
    var r = readCheck();
    if (r.missing > 0) {
      note.textContent = r.missing + "항목이 남았습니다. 12항목을 모두 표시해 주세요. 아직이면 ‘✗ 없음’, 반쯤 되어 있으면 ‘△ 보완’을 고르시면 됩니다.";
      var firstEmpty = $$(".cq").filter(function (row) { return !row.querySelector("input:checked"); })[0];
      if (firstEmpty) firstEmpty.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    note.textContent = "";
    var total = r.items.reduce(function (s, it) { return s + it.w; }, 0);
    var got = r.items.reduce(function (s, it) { return s + it.got; }, 0);
    var score = Math.round(got / total * 100);
    var res = { items: r.items, score: score, total: total, grade: checkGradeOf(score), msg: msgFor(score, CHECK_MSG) };
    state.check = res;
    renderCheck(res);
  });

  $("#sample-seo").addEventListener("click", function () {
    $("#site-url").value = "https://example-bakery.kr/";
    $("#html-input").value = SAMPLE;
    $("#robots-input").value = "";
    $("#sitemap-input").value = "";
    $("#llms-input").value = "";
    $("#robots-state").value = "unknown";
    $("#sitemap-state").value = "unknown";
    $("#llms-state").value = "unknown";
    $("#seo-note").textContent = "예시 페이지를 넣었습니다. ‘진단하기’를 눌러 결과를 확인해 보세요.";
  });

  $("#clear-seo").addEventListener("click", function () {
    $("#site-url").value = "";
    $("#html-input").value = "";
    $("#robots-input").value = ""; $("#sitemap-input").value = ""; $("#llms-input").value = "";
    $("#robots-state").value = "unknown"; $("#sitemap-state").value = "unknown"; $("#llms-state").value = "unknown";
    $("#seo-note").textContent = "";
    $("#result-seo").innerHTML = "";
    state.seo = null;
  });

  $("#clear-cro").addEventListener("click", function () {
    $("#cro-form").reset();
    $("#cro-count").textContent = "0 / 12 응답";
    $("#cro-bar").style.width = "0%";
    $("#cro-note").textContent = "";
    $("#result-cro").innerHTML = "";
    state.cro = null;
  });

  $("#clear-check").addEventListener("click", function () {
    $("#check-form").reset();
    $("#check-count").textContent = "0 / 12 판정";
    $("#check-bar").style.width = "0%";
    $("#check-note").textContent = "";
    $("#result-check").innerHTML = "";
    state.check = null;
  });

  document.addEventListener("click", function (e) {
    var copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      var kind = copyBtn.getAttribute("data-copy");
      var text = kind === "seo" ? seoText(state.seo) : kind === "check" ? checkText(state.check) : croText(state.cro);
      var status = copyBtn.parentElement.querySelector(".status");
      copyText(text).then(function (ok) {
        if (status) status.textContent = ok ? "복사되었습니다. 카톡·문자에 붙여넣으세요." : "복사가 막혔습니다. 결과를 길게 눌러 선택해 주세요.";
        if (ok) {
          copyBtn.classList.add("is-copied");
          setTimeout(function () { copyBtn.classList.remove("is-copied"); }, 1800);
        }
      });
      return;
    }
    var printBtn = e.target.closest("[data-print]");
    if (printBtn) {
      $("#print-meta").textContent = targetLine();
      window.print();
    }
  });

  function targetLine() {
    var bits = [today()];
    if (state.seo) bits.push("홈페이지 " + state.seo.score + "점 (" + state.seo.grade.label + ")");
    if (state.cro) bits.push("상세페이지 " + state.cro.score + "점 (" + state.cro.grade.label + ")");
    if (state.check) bits.push("문의 구조 " + state.check.score + "점 (" + state.check.grade.label + ")");
    return bits.join(" · ");
  }

  var openBeforePrint = [];
  window.addEventListener("beforeprint", function () {
    $("#print-meta").textContent = targetLine();
    openBeforePrint = $$("details").map(function (d) { return d.open; });
    $$("details").forEach(function (d) { d.open = true; });
  });
  window.addEventListener("afterprint", function () {
    $$("details").forEach(function (d, i) { d.open = !!openBeforePrint[i]; });
  });

  /* ---------------------------------------------------------- copy text */
  function seoText(res) {
    if (!res) return "";
    var L = [];
    L.push("[온기웹 무료 자가진단 · 홈페이지] " + today());
    if (res.target) L.push("대상: " + res.target);
    L.push("점수: " + res.score + "/100 (" + res.grade.label + ")");
    L.push("");
    L.push("■ 가장 급한 수리 3가지");
    res.fixes.forEach(function (f, i) {
      L.push((i + 1) + ") " + f.label + " (" + f.got + "/" + f.w + ")");
      L.push("   → " + stripTags(f.fix));
    });
    L.push("");
    L.push("■ 영역별");
    Object.keys(res.groups).forEach(function (g) {
      var v = res.groups[g];
      if (v.w) L.push("- " + g + ": " + Math.round(v.got) + "/" + v.w);
    });
    L.push("");
    L.push("정밀 진단·수리 문의 — 온기웹 스튜디오 010-2499-0516");
    return L.join("\n");
  }
  function croText(res) {
    if (!res) return "";
    var L = [];
    L.push("[온기웹 무료 자가진단 · 상세페이지] " + today());
    L.push("전환율 점수: " + res.score + "/100 (" + res.grade.label + ")");
    L.push("");
    L.push("■ 먼저 고칠 3가지");
    res.items.filter(function (it) { return it.ratio < 1; })
      .sort(function (a, b) { return (b.w * (1 - b.ratio)) - (a.w * (1 - a.ratio)) || b.w - a.w; })
      .slice(0, 3).forEach(function (f, i) {
        L.push((i + 1) + ") " + f.label);
        L.push("   → " + f.fix);
      });
    L.push("");
    L.push("정밀 진단·수리 문의 — 온기웹 스튜디오 010-2499-0516");
    return L.join("\n");
  }
  function stripTags(s) { var d = document.createElement("div"); d.innerHTML = s; return (d.textContent || "").trim(); }

  function checkText(res) {
    if (!res) return "";
    var L = [];
    L.push("[온기웹 무료 자가진단 · 문의 전환 12항목] " + today());
    L.push("점수: " + res.score + "/100 (" + res.grade.label + ")");
    L.push("");
    L.push("■ 12항목 판정");
    res.items.forEach(function (it, i) {
      var mark = it.ratio >= 1 ? "○" : it.ratio > 0 ? "△" : "✗";
      L.push(mark + " " + (i + 1) + ". " + it.label + " (" + it.got + "/" + it.w + ")");
    });
    L.push("");
    L.push("■ 먼저 고칠 3가지");
    res.items.filter(function (it) { return it.ratio < 1; })
      .sort(function (a, b) { return (b.w * (1 - b.ratio)) - (a.w * (1 - a.ratio)) || b.w - a.w; })
      .slice(0, 3).forEach(function (f, i) {
        L.push((i + 1) + ") " + f.label);
        L.push("   → " + f.fix);
      });
    L.push("");
    L.push("정밀 진단·수리 문의 — 온기웹 스튜디오 010-2499-0516");
    return L.join("\n");
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ------------------------------------------------------------- sample */
  var SAMPLE = [
    '<!DOCTYPE html>',
    '<html>',
    '<head>',
    '  <meta charset="utf-8">',
    '  <title>동네 빵집</title>',
    '  <link rel="stylesheet" href="/style.css">',
    '</head>',
    '<body>',
    '  <h1>아틀리에 온기</h1>',
    '  <h1>매일 아침 굽는 빵</h1>',
    '  <img src="/shop.jpg" width="1200" height="800">',
    '  <img src="/bread1.jpg">',
    '  <p>저희는 좋은 재료로 정성을 다해 빵을 만듭니다.</p>',
    '  <h2>메뉴</h2>',
    '  <p>소금빵 3,500원 / 크루아상 4,000원 / 식빵 6,000원 / 케이크 32,000원 / 쿠키 2,500원</p>',
    '  <h2>오시는 길</h2>',
    '  <p>경기도 남양주시 화도읍 비룡로 123</p>',
    '  <p>전화 010-1234-5678</p>',
    '  <a href="/contact">문의하기</a>',
    '  <script src="/app.js"></script>',
    '</body>',
    '</html>'
  ].join("\n");

})();

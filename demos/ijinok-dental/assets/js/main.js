/* =========================================================================
   이진옥치과의원 미리보기 시안 — 화면 조립 + 위젯 동작
   문구는 전부 assets/js/content.js 에 있습니다. 이 파일은 손대지 않으셔도 됩니다.
   ========================================================================= */
(function () {
  "use strict";

  var C = window.SITE_CONTENT;
  if (!C) return;

  var esc = function (v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- small inline icons ---------- */
  var ICON = {
    phone: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 3.5h3l1.5 4-2 1.4a12.5 12.5 0 0 0 6 6l1.4-2 4 1.5v3c0 1.1-.9 2-2 2C10.4 19.4 4.6 13.6 4.6 5.5c0-1.1.9-2 2-2Z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    tooth: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M16 6.2c-2.6-1.9-7.3-1.3-8 3.1-.5 3 .8 5.2 1.7 8.2.7 2.5 1.1 5.8 2.5 7.4 1.1 1.2 2.5.6 2.8-1.2l.6-4.2c.1-.8 1.1-.8 1.2 0l.6 4.2c.3 1.8 1.7 2.4 2.8 1.2 1.4-1.6 1.8-4.9 2.5-7.4.9-3 2.2-5.2 1.7-8.2-.7-4.4-5.4-5-8-3.1z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    image: '<svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="10" width="34" height="28" rx="4"/><circle cx="17" cy="20" r="3"/><path d="M9 34l10-9 7 6 5-5 8 8"/></svg>',
    portrait: '<svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="18" r="8"/><path d="M9 41c2.8-7.5 8.4-11 15-11s12.2 3.5 15 11"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };

  var tel = esc(C.brand.phoneLink);
  var phone = esc(C.brand.phone);

  /* ---------- 날짜/시간 계산 (항상 한국 시간 기준) ---------- */
  var KST = C.schedule.tz || "Asia/Seoul";
  var WEEK_KO = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
  var DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function nowKST() {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: KST, year: "numeric", month: "numeric", day: "numeric",
      weekday: "short", hour: "numeric", minute: "numeric", hour12: false
    }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { if (p.type !== "literal") o[p.type] = p.value; });
    var wd = DAY_SHORT.indexOf(o.weekday);
    if (wd < 0) wd = new Date().getDay();
    var hh = parseInt(o.hour, 10);
    if (hh === 24) hh = 0;
    return { y: +o.year, m: +o.month, d: +o.day, wd: wd, hh: hh, mm: +o.minute, mins: hh * 60 + +o.minute };
  }
  function toMin(t) { var a = t.split(":"); return (+a[0]) * 60 + (+a[1]); }

  function getTodayState(n) {
    var T = C.today, sch = C.schedule;
    var day = sch.days[String(n.wd)];
    var st = { state: "closed", badge: "", msg: "", dateText: n.m + "월 " + n.d + "일 " + WEEK_KO[n.wd] };
    if (!day || !day.open) {
      st.state = "closed"; st.badge = T.closedDay; st.msg = T.reopenTomorrow;
      return st;
    }
    var open = toMin(day.open), close = toMin(day.close);
    var lunchS = toMin(sch.lunch.start), lunchE = toMin(sch.lunch.end);
    if (n.mins < open) { st.state = "before"; st.badge = T.before; st.msg = day.open + "에 진료를 시작합니다."; }
    else if (n.mins >= close) { st.state = "after"; st.badge = T.after; st.msg = "오늘 진료는 " + day.close + "에 마칩니다. " + T.reopenTomorrow; }
    else if (!day.noLunch && n.mins >= lunchS && n.mins < lunchE) { st.state = "lunch"; st.badge = T.lunch; st.msg = T.lunchMsg; }
    else { st.state = "open"; st.badge = T.open; st.msg = day.close === "18:00" ? "18:00" + T.until + " 진료합니다." : day.close + T.until + " 진료합니다."; }
    return st;
  }

  /* =====================================================================
     상단 미리보기 안내바 + 헤더 + 모바일 메뉴
     ===================================================================== */
  function renderPreviewBar() {
    $("#previewBar").innerHTML =
      '<div class="preview-inner container">' +
        '<span class="preview-dot" aria-hidden="true"></span>' +
        '<strong>' + esc(C.preview.notice) + '</strong>' +
        '<span class="preview-sep" aria-hidden="true">·</span>' +
        '<span>' + esc(C.preview.noticeSub) + '</span>' +
      '</div>';
  }

  function brandMarkup() {
    return '<span class="brand-mark" aria-hidden="true">' + ICON.tooth + '</span>' +
      '<span class="brand-text"><strong>' + esc(C.brand.name) + '</strong><small>' + esc(C.brand.sub) + '</small></span>';
  }

  function renderHeader() {
    var nav = C.nav.map(function (n) {
      return '<a href="' + esc(n.href) + '">' + esc(n.label) + '</a>';
    }).join("");
    $("#siteHeader").innerHTML =
      '<div class="head-inner container">' +
        '<a class="brand" href="#top" aria-label="' + esc(C.brand.name) + ' 맨 위로">' + brandMarkup() + '</a>' +
        '<nav class="head-nav" aria-label="주요 메뉴">' + nav + '</nav>' +
        '<div class="head-actions">' +
          '<a class="head-call" href="' + tel + '" aria-label="전화 걸기 ' + phone + '">' + ICON.phone + '<span>' + phone + '</span></a>' +
          '<button type="button" class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="drawer"><span class="menu-bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="sr-only">' + esc(C.ui.menu) + '</span></button>' +
        '</div>' +
      '</div>';
  }

  function renderDrawer() {
    var nav = C.nav.map(function (n) {
      return '<a href="' + esc(n.href) + '" data-drawer-link>' + esc(n.label) + '</a>';
    }).join("");
    $("#drawer").innerHTML =
      '<div class="drawer-panel" role="dialog" aria-modal="true" aria-label="' + esc(C.ui.menu) + '">' +
        '<div class="drawer-head">' +
          '<span class="brand-text"><strong>' + esc(C.brand.name) + '</strong><small>' + esc(C.brand.sub) + '</small></span>' +
          '<button type="button" class="drawer-close" id="drawerClose" aria-label="' + esc(C.ui.close) + '"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '</div>' +
        '<nav class="drawer-nav" aria-label="모바일 메뉴">' + nav + '</nav>' +
        '<div class="drawer-foot">' +
          '<p class="drawer-hours">' + esc(C.hours.weekdays.label) + ' ' + esc(C.hours.weekdays.time) + ' · ' + esc(C.hours.saturday.label) + ' ' + esc(C.hours.saturday.time) + ' · ' + esc(C.hours.sunday.label) + ' ' + esc(C.hours.sunday.time) + '</p>' +
          '<a class="btn btn-primary btn-block" href="' + tel + '">' + ICON.phone + '<span>' + esc(C.hero.callBtn) + ' ' + phone + '</span></a>' +
        '</div>' +
      '</div>';

    var drawer = $("#drawer");
    var btn = $("#menuBtn");
    function setOpen(open) {
      drawer.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      document.documentElement.classList.toggle("drawer-open", open);
      if (open) { var first = $(".drawer-close", drawer); if (first) first.focus(); }
    }
    btn.addEventListener("click", function () { setOpen(drawer.hidden); });
    $("#drawerClose").addEventListener("click", function () { setOpen(false); btn.focus(); });
    drawer.addEventListener("click", function (e) { if (e.target === drawer) setOpen(false); });
    $$("[data-drawer-link]", drawer).forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !drawer.hidden) { setOpen(false); btn.focus(); } });
    window.__closeDrawer = function () { if (!drawer.hidden) { drawer.hidden = true; btn.setAttribute("aria-expanded", "false"); document.documentElement.classList.remove("drawer-open"); } };
  }

  /* =====================================================================
     ① 첫 화면 + 오늘 진료 안내 카드
     ===================================================================== */
  function hoursListMarkup() {
    var H = C.hours;
    function row(h, cls) {
      return '<div class="hours-row' + (cls ? " " + cls : "") + '"><dt>' + esc(h.label) + '</dt><dd><strong>' + esc(h.time) + '</strong><small>' + esc(h.sub) + '</small></dd></div>';
    }
    return '<dl class="hours-list">' +
      row(H.weekdays, "is-week") + row(H.saturday, "is-sat") + row(H.sunday, "is-sun") +
      '</dl>';
  }

  function renderHero() {
    var h = C.hero, t = C.today, n = nowKST(), st = getTodayState(n);
    var facts = h.facts.map(function (f) { return '<li>' + ICON.check + '<span>' + esc(f) + '</span></li>'; }).join("");

    return '' +
    '<section class="hero" id="top">' +
      '<div class="hero-deco" aria-hidden="true"><span class="hero-arc a1"></span><span class="hero-arc a2"></span><span class="hero-arc a3"></span></div>' +
      '<div class="container hero-grid">' +
        '<div class="hero-copy">' +
          '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>' + esc(h.eyebrow) + '</p>' +
          '<h1 class="hero-title"><span class="h1-top">' + esc(h.titleTop) + '</span><span class="h1-bottom"><em class="hl">' + esc(h.titleBottom.split(" ").slice(0, 2).join(" ")) + '</em> ' + esc(h.titleBottom.split(" ").slice(2).join(" ")) + '</span></h1>' +
          '<p class="hero-lead">' + esc(h.lead) + '</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary btn-lg" href="' + tel + '">' + ICON.phone + '<span>' + esc(h.callBtn) + ' <b>' + phone + '</b></span></a>' +
            '<a class="btn btn-outline btn-lg" href="' + esc(h.subHref) + '">' + ICON.pin + '<span>' + esc(h.subBtn) + '</span></a>' +
          '</div>' +
          '<p class="hero-note">' + esc(h.callNote) + '</p>' +
          '<ul class="hero-facts" aria-label="한눈에 보는 이진옥치과의원">' + facts + '</ul>' +
        '</div>' +
        '<aside class="today-card" aria-label="' + esc(t.label) + '">' +
          '<div class="today-top">' +
            '<div><p class="today-label">' + ICON.clock + esc(t.label) + '</p><p class="today-date">' + esc(st.dateText) + '</p></div>' +
            '<span class="today-badge" data-state="' + st.state + '"><i aria-hidden="true"></i>' + esc(st.badge) + '</span>' +
          '</div>' +
          '<p class="today-msg">' + esc(st.msg) + '</p>' +
          hoursListMarkup() +
          '<div class="today-closed"><span class="closed-label">' + esc(t.closedTitle) + ' <small>' + esc(t.closedNote) + '</small></span><p>' + esc(t.closedDays.join(" · ")) + '</p></div>' +
          '<p class="today-note">' + esc(t.satNote) + '</p>' +
        '</aside>' +
      '</div>' +
    '</section>';
  }

  /* =====================================================================
     ② 숫자
     ===================================================================== */
  function renderStats() {
    var s = C.stats;
    var items = s.items.map(function (it) {
      return '<li class="stat"><p class="stat-num">' + esc(it.num) + '<span>' + esc(it.unit) + '</span></p><p class="stat-desc">' + esc(it.desc) + '</p></li>';
    }).join("");
    var strip = s.strip.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("");
    return '' +
    '<section class="section stats reveal" id="numbers">' +
      '<div class="container">' +
        '<header class="sec-head"><p class="sec-eyebrow">' + esc(s.eyebrow) + '</p><h2 class="sec-title">' + esc(s.title) + '</h2><p class="sec-sub">' + esc(s.sub) + '</p></header>' +
        '<ul class="stat-grid">' + items + '</ul>' +
        '<ul class="stat-strip">' + strip + '</ul>' +
        '<p class="small-note">' + esc(s.source) + '</p>' +
      '</div>' +
    '</section>';
  }

  /* =====================================================================
     ③ 반박 제거 — 걱정 7가지
     ===================================================================== */
  function renderWorry() {
    var w = C.worry;
    var cards = w.items.map(function (it) {
      var ev = it.evidence.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join("");
      var pending = it.pending
        ? '<p class="worry-pending"><span class="slot-chip">' + esc(w.pendingTag) + '</span><span>' + esc(it.pending) + '</span></p>'
        : "";
      return '' +
      '<li class="worry-card">' +
        '<p class="worry-no" aria-hidden="true">' + esc(it.no) + '</p>' +
        '<h3 class="worry-q">' + esc(it.q) + '</h3>' +
        '<p class="worry-voice">“' + esc(it.worry) + '”</p>' +
        '<div class="worry-block">' +
          '<p class="worry-label">' + esc(w.evidenceLabel) + '</p>' +
          '<ul class="worry-ev">' + ev + '</ul>' +
        '</div>' +
        '<div class="worry-relief">' +
          '<p class="worry-label">' + esc(w.reliefLabel) + '</p>' +
          '<p class="worry-relief-text">' + esc(it.relief) + '</p>' +
        '</div>' +
        pending +
      '</li>';
    }).join("");

    return '' +
    '<section class="section worry" id="worry">' +
      '<div class="container">' +
        '<header class="sec-head"><p class="sec-eyebrow">' + esc(w.eyebrow) + '</p><h2 class="sec-title">' + esc(w.title) + '</h2><p class="sec-sub">' + esc(w.sub) + '</p></header>' +
        '<ol class="worry-grid">' +
          cards +
          '<li class="worry-card worry-cta reveal">' +
            '<p class="worry-label">그 밖에 궁금한 것이 있다면</p>' +
            '<h3 class="worry-q">전화로 먼저 물어보세요</h3>' +
            '<p class="worry-voice">예약, 주차, 비용, 진료시간 무엇이든 괜찮습니다.</p>' +
            '<a class="btn btn-light btn-block" href="' + tel + '">' + ICON.phone + '<span>' + phone + '</span></a>' +
          '</li>' +
        '</ol>' +
      '</div>' +
    '</section>';
  }

  /* =====================================================================
     ④ 위젯 — 진료과목 찾기 + 요일별 진료시간
     ===================================================================== */
  var finderState = { key: null, day: null };

  function finderResultMarkup() {
    var f = C.finder;
    if (!finderState.key) {
      return '<div class="result-empty"><p class="result-empty-title">' + esc(f.resultEmpty) + '</p></div>';
    }
    var item = null;
    for (var i = 0; i < f.items.length; i++) { if (f.items[i].key === finderState.key) item = f.items[i]; }
    if (!item) return '<div class="result-empty"><p class="result-empty-title">' + esc(f.resultEmpty) + '</p></div>';
    return '' +
      '<p class="result-label">' + esc(f.resultTitle) + '</p>' +
      '<p class="result-dept">' + esc(item.dept) + '</p>' +
      '<p class="result-desc">' + esc(item.desc) + '</p>' +
      '<p class="result-chip-note">“' + esc(item.chip) + '”</p>' +
      '<div class="result-actions">' +
        '<a class="btn btn-primary btn-sm" href="' + tel + '">' + ICON.phone + '<span>' + esc(f.ctaCall) + '</span></a>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="copyBtn">' + esc(f.ctaCopy) + '</button>' +
        '<span class="copy-msg" id="copyMsg" role="status" aria-live="polite"></span>' +
      '</div>';
  }

  function dayResultMarkup() {
    var f = C.finder, sch = C.schedule, H = C.hours, n = nowKST();
    var d = finderState.day === null ? n.wd : finderState.day;
    var day = sch.days[String(d)];
    var isToday = d === n.wd;
    var title = f.days[d] + "요일" + (isToday ? ' <span class="today-mark">' + esc(f.dayToday) + '</span>' : "");
    if (!day || !day.open) {
      return '<p class="day-name">' + title + '</p><p class="day-time is-closed">' + esc(f.dayClosed) + '</p>';
    }
    var lunch = day.noLunch ? f.dayLunchNone : (f.dayLunchLabel + " " + sch.lunch.start + " ~ " + sch.lunch.end);
    return '<p class="day-name">' + title + '</p>' +
      '<p class="day-time">' + esc(f.dayOpenLabel) + ' <strong>' + esc(day.open + " ~ " + day.close) + '</strong>' +
      '<span class="day-lunch">' + esc(lunch) + '</span></p>';
  }

  function renderFinder() {
    var f = C.finder;
    var chips = f.items.map(function (it) {
      return '<button type="button" class="chip" data-key="' + esc(it.key) + '" aria-pressed="false">' + esc(it.chip) + '</button>';
    }).join("");
    var days = f.days.map(function (label, i) {
      return '<button type="button" class="day-btn" data-day="' + i + '" aria-pressed="false">' + esc(label) + '</button>';
    }).join("");

    return '' +
    '<section class="section finder" id="finder">' +
      '<div class="container">' +
        '<header class="sec-head"><p class="sec-eyebrow">' + esc(f.eyebrow) + '</p><h2 class="sec-title">' + esc(f.title) + '</h2><p class="sec-sub">' + esc(f.sub) + '</p></header>' +
        '<div class="finder-card">' +
          '<div class="finder-pick">' +
            '<p class="panel-step"><span>1</span>' + esc(f.chipLabel) + '</p>' +
            '<div class="chip-grid" role="group" aria-label="' + esc(f.chipLabel) + '">' + chips + '</div>' +
          '</div>' +
          '<div class="finder-result" aria-live="polite" id="finderResult">' + finderResultMarkup() + '</div>' +
        '</div>' +
        '<div class="day-card">' +
          '<div class="day-head"><h3>' + esc(f.dayTitle) + '</h3><p>' + esc(f.daySub) + '</p></div>' +
          '<div class="day-btns" role="group" aria-label="' + esc(f.dayTitle) + '">' + days + '</div>' +
          '<div class="day-result" aria-live="polite" id="dayResult">' + dayResultMarkup() + '</div>' +
          '<p class="small-note">' + esc(f.dayNote) + '</p>' +
        '</div>' +
        '<p class="small-note finder-note">' + esc(f.disclaimer) + '</p>' +
      '</div>' +
    '</section>';
  }

  function bindFinder() {
    var f = C.finder;
    var resultEl = $("#finderResult");
    var dayEl = $("#dayResult");

    $$(".chip-grid .chip").forEach(function (btn) {
      btn.addEventListener("click", function () {
        finderState.key = btn.getAttribute("data-key");
        $$(".chip-grid .chip").forEach(function (b) {
          var on = b === btn;
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.classList.toggle("is-active", on);
        });
        resultEl.innerHTML = finderResultMarkup();
      });
    });

    resultEl.addEventListener("click", function (e) {
      var copyBtn = e.target.closest ? e.target.closest("#copyBtn") : null;
      if (!copyBtn) return;
      var msgEl = $("#copyMsg");
      function done(text) { if (msgEl) { msgEl.textContent = text; setTimeout(function () { msgEl.textContent = ""; }, 2400); } }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(C.brand.phone).then(function () { done(f.copied); }, function () { fallbackCopy(); });
      } else { fallbackCopy(); }
      function fallbackCopy() {
        try {
          var ta = document.createElement("textarea");
          ta.value = C.brand.phone; ta.setAttribute("readonly", "");
          ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select();
          var ok = document.execCommand("copy");
          document.body.removeChild(ta);
          done(ok ? f.copied : C.brand.phone);
        } catch (err) { done(C.brand.phone); }
      }
    });

    var n = nowKST();
    finderState.day = n.wd;
    $$(".day-btns .day-btn").forEach(function (btn) {
      var d = +btn.getAttribute("data-day");
      if (d === n.wd) { btn.classList.add("is-active"); btn.setAttribute("aria-pressed", "true"); btn.innerHTML = esc(f.days[d]) + '<i class="today-dot" aria-hidden="true"></i>'; }
      btn.addEventListener("click", function () {
        finderState.day = d;
        $$(".day-btns .day-btn").forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        dayEl.innerHTML = dayResultMarkup();
      });
    });
  }

  /* =====================================================================
     ⑤ 진료과목 / ⑥ 사진 자리
     ===================================================================== */
  function renderServices() {
    var s = C.services;
    var depts = s.departments.map(function (d, i) {
      return '<li class="dept-card"><span class="dept-no" aria-hidden="true">' + String(i + 1).padStart(2, "0") + '</span><h3>' + esc(d.name) + '</h3><p>' + esc(d.desc) + '</p></li>';
    }).join("");
    var badges = s.badges.map(function (b) {
      return '<li class="env-card"><span class="env-tag">' + esc(b.tag) + '</span><h3>' + esc(b.title) + '</h3><p>' + esc(b.desc) + '</p></li>';
    }).join("");
    return '' +
    '<section class="section services" id="services">' +
      '<div class="container">' +
        '<header class="sec-head"><p class="sec-eyebrow">' + esc(s.eyebrow) + '</p><h2 class="sec-title">' + esc(s.title) + '</h2><p class="sec-sub">' + esc(s.sub) + '</p></header>' +
        '<ol class="dept-grid">' + depts + '</ol>' +
        '<h3 class="sub-head">' + esc(s.badgesTitle) + '</h3>' +
        '<ul class="env-grid">' + badges + '</ul>' +
        '<p class="small-note">' + esc(s.note) + '</p>' +
      '</div>' +
    '</section>';
  }

  function renderPhotos() {
    var p = C.photos;
    var tiles = p.items.map(function (it) {
      return '' +
      '<li class="photo-item">' +
        '<div class="photo-slot" role="img" aria-label="사진 자리: ' + esc(it.label) + ' — ' + esc(p.slotTag) + '">' +
          '<span class="slot-chip">' + esc(p.slotTag) + '</span>' +
          '<span class="slot-icon" aria-hidden="true">' + ICON.image + '</span>' +
          '<span class="slot-text">' + esc(it.hint) + '</span>' +
        '</div>' +
        '<p class="photo-label">' + esc(it.label) + '</p>' +
      '</li>';
    }).join("");
    return '' +
    '<section class="section photos" id="photos">' +
      '<div class="container">' +
        '<header class="sec-head"><p class="sec-eyebrow">' + esc(p.eyebrow) + '</p><h2 class="sec-title">' + esc(p.title) + '</h2><p class="sec-sub">' + esc(p.sub) + '</p></header>' +
        '<ul class="photo-grid">' + tiles + '</ul>' +
      '</div>' +
    '</section>';
  }

  /* =====================================================================
     ⑦ 후기 벽
     ===================================================================== */
  function renderReviews() {
    var r = C.reviews;
    var real = r.items.map(function (it) {
      return '' +
      '<li class="review-card">' +
        '<span class="quote-mark" aria-hidden="true">“</span>' +
        '<p class="review-text">' + esc(it.text) + '</p>' +
        '<p class="review-meta"><span>' + esc(it.date) + '</span><span>' + esc(it.source) + '</span></p>' +
      '</li>';
    }).join("");
    var slots = "";
    for (var i = 0; i < r.placeholders; i++) {
      slots += '<li class="review-slot"><span class="slot-chip">' + esc(r.placeholderTag) + '</span><p class="review-slot-title">' + esc(r.placeholderTitle) + ' ' + (i + 1) + '</p></li>';
    }
    var kws = r.keywords.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join("");
    return '' +
    '<section class="section reviews" id="reviews">' +
      '<div class="container">' +
        '<header class="sec-head"><p class="sec-eyebrow">' + esc(r.eyebrow) + '</p><h2 class="sec-title">' + esc(r.title) + '</h2></header>' +
        '<div class="review-top">' +
          '<div class="review-count"><p class="count-num"><strong>' + esc(r.countNum) + '</strong><span>' + esc(r.countUnit) + '</span></p><p class="count-label">' + esc(r.countLabel) + '</p></div>' +
          '<div class="review-keywords"><p class="keywords-label">' + esc(r.keywordsLabel) + '</p><ul class="keyword-list">' + kws + '</ul><p class="small-note">' + esc(r.keywordsNote) + '</p></div>' +
        '</div>' +
        '<p class="scroll-hint" aria-hidden="true">' + esc(r.scrollHint) + '</p>' +
        '<ul class="review-wall" aria-label="손님 후기 벽">' + real + slots + '</ul>' +
        '<p class="review-note">' + esc(r.note) + '</p>' +
        '<p class="review-more">' + esc(r.more) + '</p>' +
      '</div>' +
    '</section>';
  }

  /* =====================================================================
     ⑧ 절차 / ⑨ 비용 / ⑩ 원장님 / ⑪ FAQ / ⑫ 문의
     ===================================================================== */
  function renderSteps() {
    var s = C.steps;
    var items = s.items.map(function (it) {
      return '<li class="step"><span class="step-no" aria-hidden="true">' + esc(it.no) + '</span><h3>' + esc(it.title) + '</h3><p>' + esc(it.desc) + '</p></li>';
    }).join("");
    return '' +
    '<section class="section steps" id="process">' +
      '<div class="container">' +
        '<header class="sec-head"><p class="sec-eyebrow">' + esc(s.eyebrow) + '</p><h2 class="sec-title">' + esc(s.title) + '</h2></header>' +
        '<ol class="step-grid">' + items + '</ol>' +
        '<p class="small-note">' + esc(s.note) + '</p>' +
      '</div>' +
    '</section>';
  }

  function renderPricing() {
    var p = C.pricing;
    var items = p.items.map(function (it) {
      return '<li class="price-card' + (it.pending ? " is-pending" : "") + '">' +
        '<span class="price-tag' + (it.pending ? " slot-chip" : "") + '">' + esc(it.tag) + '</span>' +
        '<h3>' + esc(it.title) + '</h3><p>' + esc(it.desc) + '</p></li>';
    }).join("");
    return '' +
    '<section class="section pricing" id="pricing">' +
      '<div class="container">' +
        '<header class="sec-head"><p class="sec-eyebrow">' + esc(p.eyebrow) + '</p><h2 class="sec-title">' + esc(p.title) + '</h2><p class="sec-sub">' + esc(p.sub) + '</p></header>' +
        '<ul class="price-grid">' + items + '</ul>' +
        '<p class="small-note">' + esc(p.note) + '</p>' +
      '</div>' +
    '</section>';
  }

  function renderAbout() {
    var a = C.about;
    var facts = a.facts.map(function (f) { return '<li>' + ICON.check + '<span>' + esc(f) + '</span></li>'; }).join("");
    var pending = a.pending.map(function (p) {
      return '<div class="pending-row"><dt>' + esc(p.label) + '</dt><dd class="slot-inline">' + esc(p.text) + '</dd></div>';
    }).join("");
    return '' +
    '<section class="section about" id="about">' +
      '<div class="container about-grid">' +
        '<div class="about-photo">' +
          '<div class="portrait-slot" role="img" aria-label="' + esc(a.photoSlotTag) + ' — ' + esc(a.photoSlotText) + '">' +
            '<span class="slot-chip">' + esc(a.photoSlotTag) + '</span>' +
            '<span class="portrait-icon" aria-hidden="true">' + ICON.portrait + '</span>' +
            '<span class="slot-text">' + esc(a.photoSlotText) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="about-copy">' +
          '<header class="sec-head is-left"><p class="sec-eyebrow">' + esc(a.eyebrow) + '</p><h2 class="sec-title">' + esc(a.title) + '</h2></header>' +
          '<p class="about-name"><span>' + esc(a.nameSlot.split(" — ")[0]) + '</span><span class="slot-chip">' + esc(a.nameSlot.split(" — ")[1] || "") + '</span></p>' +
          '<p class="about-role">' + esc(a.role) + '</p>' +
          '<div class="about-facts"><p class="about-label">' + esc(a.factsLabel) + '</p><ul>' + facts + '</ul></div>' +
          '<div class="about-pending"><p class="about-label">' + esc(a.pendingLabel) + '</p><dl>' + pending + '</dl></div>' +
          '<p class="small-note">' + esc(a.note) + '</p>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function renderFaq() {
    var f = C.faq;
    var items = f.items.map(function (it) {
      return '<details class="faq-item"><summary><span class="faq-q" aria-hidden="true">Q</span><span class="faq-qtext">' + esc(it.q) + '</span><span class="faq-plus" aria-hidden="true"></span></summary><div class="faq-a"><p>' + esc(it.a) + '</p></div></details>';
    }).join("");
    return '' +
    '<section class="section faq" id="faq">' +
      '<div class="container narrow">' +
        '<header class="sec-head"><p class="sec-eyebrow">' + esc(f.eyebrow) + '</p><h2 class="sec-title">' + esc(f.title) + '</h2></header>' +
        '<div class="faq-list">' + items + '</div>' +
      '</div>' +
    '</section>';
  }

  function renderContact() {
    var c = C.contact, H = C.hours;
    var transport = c.transport.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("");
    var maps = c.maps.map(function (m) {
      return '<a class="map-link" href="' + esc(m.href) + '" target="_blank" rel="noopener">' + ICON.pin + '<span>' + esc(m.label) + '</span>' + ICON.arrow + '</a>';
    }).join("");
    return '' +
    '<section class="section contact" id="contact">' +
      '<div class="container">' +
        '<div class="contact-card">' +
          '<div class="contact-main">' +
            '<p class="sec-eyebrow light">' + esc(c.eyebrow) + '</p>' +
            '<h2 class="contact-title">' + esc(c.title) + '</h2>' +
            '<p class="contact-desc">' + esc(c.desc) + '</p>' +
            '<a class="call-big" href="' + tel + '"><span class="call-icon" aria-hidden="true">' + ICON.phone + '</span><span class="call-text"><small>' + esc(c.callSub) + '</small><strong>' + esc(c.callLabel) + '</strong></span></a>' +
            '<p class="contact-reserve">' + esc(c.reserveNote) + '</p>' +
          '</div>' +
          '<div class="contact-info">' +
            '<dl class="info-list">' +
              '<div class="info-row"><dt>' + esc(c.addressLabel) + '</dt><dd>' + esc(c.address) + '</dd></div>' +
              '<div class="info-row"><dt>진료시간</dt><dd class="info-hours">' +
                '<span><b>' + esc(H.weekdays.label) + '</b> ' + esc(H.weekdays.time) + ' <small>(' + esc(H.weekdays.sub) + ')</small></span>' +
                '<span><b>' + esc(H.saturday.label) + '</b> ' + esc(H.saturday.time) + ' <small>(' + esc(H.saturday.sub) + ')</small></span>' +
                '<span><b>' + esc(H.sunday.label) + '</b> ' + esc(H.sunday.time) + '</span>' +
              '</dd></div>' +
              '<div class="info-row"><dt>' + esc(c.transportLabel) + '</dt><dd><ul class="info-bullets">' + transport + '</ul></dd></div>' +
              '<div class="info-row"><dt>' + esc(c.parkingLabel) + '</dt><dd><span class="slot-chip">' + esc(c.parkingSlot) + '</span> ' + esc(c.parkingDesc) + '</dd></div>' +
            '</dl>' +
            '<div class="map-links" aria-label="' + esc(c.mapsLabel) + '">' + maps + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function renderFooter() {
    var f = C.footer;
    return '' +
    '<div class="container foot-inner">' +
      '<div class="foot-brand"><strong>' + esc(C.brand.name) + '</strong><span>' + esc(f.line1) + '</span><span>' + esc(f.line2) + '</span></div>' +
      '<p class="foot-source">' + esc(f.source) + '</p>' +
      '<p class="foot-note">' + esc(C.preview.footerNote) + '</p>' +
      '<p class="foot-maker">' + esc(f.maker) + '</p>' +
    '</div>';
  }

  function renderBottomBar() {
    $("#bottomBar").innerHTML =
      '<div class="bottom-inner container">' +
        '<a class="bottom-call" href="' + tel + '">' + ICON.phone + '<span><small>' + esc(C.ui.bottomCall) + '</small><b>' + phone + '</b></span></a>' +
        '<a class="bottom-find" href="#contact">' + ICON.pin + '<span>' + esc(C.ui.bottomFind) + '</span></a>' +
      '</div>';
  }

  /* =====================================================================
     조립 + 스크롤 효과
     ===================================================================== */
  function initReveal() {
    var nodes = $$(".reveal");
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window)) {
      nodes.forEach(function (n) { n.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  function bindHeader() {
    var head = $("#siteHeader");
    var onScroll = function () { head.classList.toggle("is-scrolled", window.scrollY > 12); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function boot() {
    renderPreviewBar();
    renderHeader();
    renderDrawer();

    var app = $("#app");
    app.setAttribute("tabindex", "-1");
    app.innerHTML =
      renderHero() +
      renderStats() +
      renderWorry() +
      renderFinder() +
      renderServices() +
      renderPhotos() +
      renderReviews() +
      renderSteps() +
      renderPricing() +
      renderAbout() +
      renderFaq() +
      renderContact();

    $("#siteFooter").innerHTML = renderFooter();
    renderBottomBar();

    bindHeader();
    bindFinder();

    // 앵커 이동 시 열린 모바일 메뉴 닫기
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (a && window.__closeDrawer) window.__closeDrawer();
    });

    // 첫 화면을 뺀 섹션에 스크롤 등장 효과
    $$("main > section").forEach(function (s, i) { if (i > 0) s.classList.add("reveal"); });
    initReveal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

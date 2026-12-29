/* 내추럴가든529 선물용 시안 — 정원 안내도 · 사계절 탭 · 현장 영상 · 라이트박스 */
(function () {
  "use strict";

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ── 고정 헤더 그림자 ───────────────────────── */
  var hdr = document.getElementById("hdr");
  function onScroll() {
    if (hdr) hdr.classList.toggle("is-stuck", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ── 스크롤 등장 ────────────────────────────── */
  var rvs = $$("[data-rv]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.06 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ── 00 대문: 네 계절이 한자리에서 흐른다 ─────── */
  var hero = document.getElementById("top");
  var heroSay = document.getElementById("heroSay");
  var heroPics = $$(".hero__flow picture");
  var heroBtns = $$("[data-set]");
  var heroAuto = document.getElementById("heroAuto");
  var stone = document.getElementById("yearStone");
  var KEYS = ["spring", "summer", "autumn", "winter"];
  var KO = { spring: "봄", summer: "여름", autumn: "가을", winter: "겨울" };
  var AUTO_MS = 6500;
  var heroCur = "winter";
  var heroAutoOn = !reduce;
  var heroTurn = 3;                 // 겨울(3)에서 시작
  var heroTimer = null;
  var heroInView = true;

  function heroResize() {
    if (!hero) return;
    var top = Math.max(0, Math.round(hero.getBoundingClientRect().top + (window.pageYOffset || 0)));
    hero.style.setProperty("--hero-top", top + "px");
  }
  function loadHeroPic(key) {
    var pic = null, i;
    for (i = 0; i < heroPics.length; i++) {
      if (heroPics[i].getAttribute("data-key") === key) pic = heroPics[i];
    }
    if (!pic) return Promise.resolve();
    if (pic._load) return pic._load;
    var img = pic.querySelector("img");
    var src = pic.querySelector("source");
    if (src && src.getAttribute("data-srcset")) {
      src.setAttribute("srcset", src.getAttribute("data-srcset"));
      src.removeAttribute("data-srcset");
    }
    if (img && img.getAttribute("data-src")) {
      img.setAttribute("src", img.getAttribute("data-src"));
      img.removeAttribute("data-src");
    }
    pic._load = new Promise(function (res) {
      if (!img || (img.complete && img.naturalWidth > 0)) { res(); return; }
      img.addEventListener("load", function () { res(); }, { once: true });
      img.addEventListener("error", function () { pic.classList.add("is-missing"); res(); }, { once: true });
    });
    return pic._load;
  }
  function paintHero() {
    heroPics.forEach(function (p) {
      p.classList.toggle("is-on", p.getAttribute("data-key") === heroCur);
    });
    heroBtns.forEach(function (bt) {
      bt.setAttribute("aria-pressed", String(bt.getAttribute("data-set") === heroCur));
    });
    if (hero) hero.setAttribute("data-season", heroCur);
    if (stone) {
      stone.style.left = ((KEYS.indexOf(heroCur) + 0.5) * 25) + "%";
      stone.style.transform = "translate(-50%,-50%) rotate(" + (heroTurn * 270) + "deg)";
    }
  }
  function heroTimerRestart() {
    if (heroTimer) clearTimeout(heroTimer);
    heroTimer = null;
    if (!heroAutoOn) return;
    heroTimer = setTimeout(function () {
      if (document.hidden || !heroInView) { heroTimerRestart(); return; }
      heroGo(KEYS[(KEYS.indexOf(heroCur) + 1) % 4], true);
    }, AUTO_MS);
  }
  function heroSetAuto(on) {
    heroAutoOn = on;
    if (heroAuto) {
      heroAuto.setAttribute("aria-pressed", String(on));
      heroAuto.textContent = on ? "계절 멈추기" : "계절 흐르게 하기";
    }
    if (on) heroTimerRestart();
    else if (heroTimer) { clearTimeout(heroTimer); heroTimer = null; }
  }
  function heroGo(key, fromAuto) {
    if (KEYS.indexOf(key) < 0) return;
    if (key !== heroCur) {
      var prev = KEYS.indexOf(heroCur), next = KEYS.indexOf(key);
      heroCur = key;
      heroTurn += (next - prev + 4) % 4;
    }
    var apply = function () {
      paintHero();
      if (heroSay && !fromAuto) heroSay.textContent = KO[key] + " 풍경";
    };
    var p = loadHeroPic(key);
    if (p && p.then) p.then(apply); else apply();
    if (heroAutoOn) heroTimerRestart();
  }
  heroBtns.forEach(function (bt) {
    bt.addEventListener("click", function () {
      heroSetAuto(false);       // 계절을 직접 고르면 자동 흐름은 멈춘다
      heroGo(bt.getAttribute("data-set"), false);
    });
  });
  if (heroAuto) {
    heroAuto.addEventListener("click", function () { heroSetAuto(!heroAutoOn); });
  }
  if ("IntersectionObserver" in window && hero) {
    new IntersectionObserver(function (es) {
      heroInView = es[0].isIntersecting;
      if (heroInView && heroAutoOn) heroTimerRestart();
    }, { threshold: 0.12 }).observe(hero);
  }
  function preloadHeroRest() {
    KEYS.forEach(function (k) { if (k !== heroCur) loadHeroPic(k); });
  }
  heroResize();
  window.addEventListener("resize", heroResize);
  window.addEventListener("load", heroResize);
  paintHero();
  if (heroAutoOn) heroTimerRestart();
  else if (heroAuto) { heroAuto.setAttribute("aria-pressed", "false"); heroAuto.textContent = "계절 흐르게 하기"; }
  if ("requestIdleCallback" in window) requestIdleCallback(preloadHeroRest, { timeout: 2500 });
  else setTimeout(preloadHeroRest, 1200);

  /* ── 01 정원 안내도(수채화 지도) ─────────────── */
  var SPOTS = {
    waterfall: {
      num: "1", title: "인공폭포",
      img: "assets/img/spot-valley-2.webp", alt: "계곡 건너편 바위에서 폭포가 떨어지는 모습",
      desc: "정원 한가운데 하천 위로 인공폭포가 떨어집니다. 물소리를 따라 산책로가 이어지고, 폭포 아래로는 넓은 조약돌 하천이 펼쳐집니다.",
      target: "#spot-valley"
    },
    valley: {
      num: "2", title: "벽계천 · 겨울 썰매장",
      img: "assets/img/w-sledge.webp", alt: "눈이 덮이고 얼어붙은 계곡과 썰매장 안내판",
      desc: "계곡 물가를 따라 산책로가 이어집니다. 겨울에는 계곡이 얼어 아이들 썰매장으로 쓰입니다. 현장 안내판에 ‘이곳은 썰매장입니다. 얼음판에 돌을 던지지 마세요’라고 적혀 있습니다.",
      todo: "썰매장 운영 시기·이용 안내는 사장님 확인 후 확정",
      target: "#spot-valley"
    },
    main: {
      num: "3", title: "본관 카페",
      img: "assets/img/spot-main-1.webp", alt: "파란 겨울 하늘 아래 소나무가 드리운 돌집 본관",
      desc: "돌로 지은 본관에서 차를 마십니다. 소나무가 드리운 현관과 넝쿨 아치 너머 카페 입구, 12월의 코끼리 로고와 MERRY CHRISTMAS 장식이 겨울의 표정을 만듭니다.",
      target: "#spot-main"
    },
    bakery: {
      num: "4", title: "베이커리 · 건강빵집",
      img: "assets/img/spot-bakery-1.webp", alt: "Natural Garden 529 BAKERY·건강빵집 간판과 신라호텔 20년 배너가 걸린 베이커리 건물",
      desc: "‘Natural Garden 529 BAKERY’·‘건강빵집’ 간판이 붙은 별도 건물로, 왼쪽에 비밀 족욕실 유리온실이 맞닿아 있습니다. 신라호텔 20년, 이제는 정원에서 굽습니다. 제빵 장인이 손으로 빚는 건강빵집으로, 시그니처 무화과 깜빠뉴와 소금빵·단팥빵·한 봉지 순삭 러스크가 있습니다. 빵 판매는 본관 카페에서 합니다.",
      todo: "가격·운영시간은 사장님 확인 후 확정",
      target: "#spot-bakery"
    },
    restaurant: {
      num: "5", title: "레스토랑 · BEST SET MENU",
      img: "assets/img/spot-restaurant-building-1.webp", alt: "소나무 아래에 선 Natural Garden 529 레스토랑 건물 — 지붕 간판과 레스토랑 표시, 입구의 BEST SET MENU 배너",
      desc: "지붕 ‘Natural Garden 529’ 간판과 ‘레스토랑’ 표시가 있고 BEST SET MENU 배너가 서 있는 흰 건물입니다. 현장 배너에서 확인한 피자 & 파스타 2인 세트(식전빵+샐러드+파스타/리조또 택 2+미니피자+디저트 2)와 패밀리 4인 세트(식전빵+샐러드+파스타/리조또 택 2+피자+한우 안심 스테이크+디저트 4).",
      todo: "가격·운영시간은 사장님 확인 후 확정",
      target: "#spot-restaurant"
    },
    building2: {
      num: "6", title: "건물 2",
      img: "", alt: "",
      desc: "지도 왼쪽에 ‘건물 2’로 표시된 건물입니다. 용도가 확인되면 사진과 안내를 채워 올립니다.",
      todo: "용도 확인 후 업데이트",
      target: "#spot-building2"
    },
    gate: {
      num: "7", title: "입구 · 주차장 방면",
      img: "assets/img/spot-gate-1.webp", alt: "줄전구와 산타 현수막이 걸린 정문",
      desc: "줄전구와 산타 현수막, 코끼리 표지석이 손님을 맞는 입구입니다. 해가 짧아진 저녁에는 장식 철문과 소나무에 불이 들어오고, 입구 양옆에는 넓은 주차장이 있습니다.",
      target: "#spot-gate"
    }
  };

  var pins = $$(".wpin");
  var chips = $$(".chip");
  var cardFig = document.getElementById("pcardFig");
  var cardImg = document.getElementById("pcardImg");
  var cardNum = document.getElementById("pcardNum");
  var cardKick = document.getElementById("pcardKicker");
  var cardTitle = document.getElementById("pcardTitle");
  var cardDesc = document.getElementById("pcardDesc");
  var cardTodo = document.getElementById("pcardTodo");
  var cardGo = document.getElementById("pcardGo");
  var current = "waterfall";
  var flashTimer = null;

  function flash(el) {
    if (!el) return;
    el.classList.add("is-flash");
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { el.classList.remove("is-flash"); }, 2300);
  }

  function selectSpot(id, silent) {
    var d = SPOTS[id];
    if (!d) return;
    current = id;
    pins.forEach(function (p) {
      var on = p.getAttribute("data-spot") === id;
      p.classList.toggle("is-on", on);
      p.setAttribute("aria-pressed", on ? "true" : "false");
    });
    chips.forEach(function (c) {
      var on = c.getAttribute("data-spot") === id;
      c.classList.toggle("is-on", on);
      c.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (cardFig) cardFig.hidden = !d.img;
    if (cardImg && d.img && !silent) {
      if (cardImg.getAttribute("src") !== d.img) {
        cardImg.classList.remove("is-pop");
        cardImg.setAttribute("src", d.img);
        void cardImg.offsetWidth;
        cardImg.classList.add("is-pop");
      }
      cardImg.setAttribute("alt", d.alt || "");
    }
    if (cardNum) cardNum.textContent = d.num;
    if (cardKick) cardKick.textContent = "정원 안내도";
    if (cardTitle) cardTitle.textContent = d.title;
    if (cardDesc) cardDesc.textContent = d.desc;
    if (cardTodo) {
      cardTodo.textContent = d.todo || "";
      cardTodo.hidden = !d.todo;
    }
    if (cardGo) cardGo.setAttribute("href", d.target);
  }

  pins.forEach(function (p) {
    p.addEventListener("click", function () { selectSpot(p.getAttribute("data-spot")); });
  });
  chips.forEach(function (c) {
    c.addEventListener("click", function () { selectSpot(c.getAttribute("data-spot")); });
  });
  if (cardGo) {
    cardGo.addEventListener("click", function () {
      var t = document.querySelector(cardGo.getAttribute("href"));
      if (t) flash(t);
    });
  }
  $$("[data-map-link]").forEach(function (a) {
    a.addEventListener("click", function () { selectSpot(a.getAttribute("data-map-link")); });
  });

  /* ── 02 사계절 탭 ───────────────────────────── */
  var tabs = $$('[role="tab"]');
  var panels = $$(".season");
  function selectSeason(s, focus) {
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-season") === s;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach(function (p) {
      p.classList.toggle("is-on", p.getAttribute("data-season") === s);
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectSeason(t.getAttribute("data-season")); });
    t.addEventListener("keydown", function (e) {
      var dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      var n = (i + dir + tabs.length) % tabs.length;
      selectSeason(tabs[n].getAttribute("data-season"), true);
    });
  });

  /* ── 04 현장 영상 ───────────────────────────── */
  var films = $$(".film");
  function stopOthers(except) {
    films.forEach(function (o) {
      if (o === except) return;
      if (!o.classList.contains("is-playing")) return;
      var v = o.querySelector("video");
      if (v) v.pause();
      o.classList.remove("is-playing");
    });
  }
  films.forEach(function (fig) {
    var box = fig.querySelector("[data-play]");
    var vid = fig.querySelector("video");
    if (!box || !vid) return;
    var src = vid.getAttribute("data-src");

    box.addEventListener("click", function () {
      if (!vid.getAttribute("src")) vid.setAttribute("src", src);
      if (vid.paused) {
        stopOthers(fig);
        fig.classList.add("is-playing");
        var p = vid.play();
        if (p && p.catch) p.catch(function () { fig.classList.remove("is-playing"); });
      } else {
        vid.pause();
      }
    });
    vid.addEventListener("pause", function () { fig.classList.remove("is-playing"); });
    vid.addEventListener("play", function () { fig.classList.add("is-playing"); });

    var snd = fig.querySelector("[data-sound]");
    if (snd) {
      snd.addEventListener("click", function (e) {
        e.stopPropagation();
        var turnOn = vid.muted;
        vid.muted = !turnOn;
        snd.setAttribute("aria-pressed", turnOn ? "true" : "false");
        snd.textContent = turnOn ? "소리 끄기" : "소리 켜기";
        if (vid.paused) {
          if (!vid.getAttribute("src")) vid.setAttribute("src", src);
          stopOthers(fig);
          fig.classList.add("is-playing");
          var p = vid.play();
          if (p && p.catch) p.catch(function () {});
        }
      });
    }

    var more = fig.querySelector("[data-full]");
    if (more) {
      more.addEventListener("click", function (e) {
        e.stopPropagation();
        openVideo(src, fig.getAttribute("data-name") || "", vid.muted);
      });
    }

    var jump = document.getElementById(fig.id);
    if (jump) jump.style.scrollMarginTop = "84px";
  });

  $$("[data-film-jump]").forEach(function (a) {
    a.addEventListener("click", function () {
      var t = document.querySelector(a.getAttribute("href"));
      if (!t) return;
      setTimeout(function () {
        t.classList.add("is-flash");
        setTimeout(function () { t.classList.remove("is-flash"); }, 2000);
      }, 380);
    });
  });

  /* ── 라이트박스(영상 · 사진) ────────────────── */
  var lb = document.getElementById("lb");
  var lbBody = document.getElementById("lbBody");
  var lbCap = document.getElementById("lbCap");
  var lbVid = null;

  function openLb() {
    if (!lb) return;
    if (typeof lb.showModal === "function") {
      if (!lb.open) lb.showModal();
    } else {
      lb.setAttribute("open", "");
    }
  }
  function closeLb() {
    if (!lb) return;
    if (lbVid) {
      try { lbVid.pause(); } catch (err) {}
      lbVid.removeAttribute("src");
      if (lbVid.load) { try { lbVid.load(); } catch (err2) {} }
      lbVid = null;
    }
    if (typeof lb.close === "function" && lb.open) lb.close();
    else lb.removeAttribute("open");
    if (lbBody) lbBody.innerHTML = "";
  }
  function openVideo(src, cap, muted) {
    if (!lb || !lbBody) return;
    lbBody.innerHTML = "";
    var v = document.createElement("video");
    v.src = src;
    v.controls = true;
    v.autoplay = true;
    v.loop = true;
    v.muted = muted !== false;
    v.setAttribute("playsinline", "");
    v.setAttribute("aria-label", cap || "영상");
    lbBody.appendChild(v);
    if (lbCap) lbCap.textContent = cap || "";
    lbVid = v;
    openLb();
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  function openImage(src, cap) {
    if (!lb || !lbBody) return;
    lbBody.innerHTML = "";
    var im = document.createElement("img");
    im.src = src;
    im.alt = cap || "";
    lbBody.appendChild(im);
    if (lbCap) lbCap.textContent = cap || "";
    openLb();
  }

  var zoomEls = $$("[data-zoom]");
  zoomEls.forEach(function (el) {
    var img = el.querySelector("img");
    if (!img) return;
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    var cap = el.getAttribute("data-cap") || "";
    el.setAttribute("aria-label", (cap || img.getAttribute("alt") || "사진") + " — 크게 보기");
    el.addEventListener("click", function () {
      openImage(img.getAttribute("src"), cap || img.getAttribute("alt") || "");
    });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openImage(img.getAttribute("src"), cap || img.getAttribute("alt") || "");
      }
    });
  });

  if (lb) {
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLb();
    });
    $$("[data-close]", lb).forEach(function (b) {
      b.addEventListener("click", closeLb);
    });
    lb.addEventListener("close", function () {
      if (lbVid) {
        try { lbVid.pause(); } catch (err) {}
        lbVid = null;
      }
      if (lbBody) lbBody.innerHTML = "";
    });
    lb.addEventListener("cancel", function () {
      if (lbVid) {
        try { lbVid.pause(); } catch (err) {}
        lbVid = null;
      }
    });
  }
})();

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

  /* ── 01 정원 안내도 ─────────────────────────── */
  var SPOTS = {
    gate: {
      num: "01", title: "정문 · 철문 & 줄전구",
      img: "assets/img/spot-gate-1.webp", alt: "줄전구와 산타 현수막이 걸린 정문",
      desc: "줄전구와 산타 현수막, 코끼리 표지석이 손님을 맞는 정문입니다. 해가 짧아진 저녁에는 장식 철문과 소나무에 불이 들어옵니다.",
      target: "#spot-gate"
    },
    main: {
      num: "02", title: "본관 · 돌집 카페",
      img: "assets/img/spot-main-1.webp", alt: "소나무가 드리운 돌집 본관",
      desc: "돌로 지은 본관에서 차를 마십니다. 소나무가 드리운 현관과 12월의 크리스마스 장식이 겨울의 표정을 만듭니다.",
      target: "#spot-main"
    },
    annex: {
      num: "03", title: "별관 · 흰 건물",
      img: "assets/img/spot-annex-1.webp", alt: "정원 안쪽의 흰 건물",
      desc: "정원 안쪽에 자리한 흰 건물입니다. 식사 공간으로 소개할 예정이며, 상호와 메뉴는 사장님 확인 후 정리합니다.",
      target: "#spot-annex"
    },
    path: {
      num: "04", title: "맷돌길 · 정자 산책로",
      img: "assets/img/spot-path-1.webp", alt: "파라솔 아래 이어지는 맷돌길",
      desc: "맷돌을 놓아 만든 징검다리 길입니다. 소나무와 정자를 지나며 본관 앞과 계곡 쪽으로 이어집니다.",
      target: "#spot-path"
    },
    lawn: {
      num: "05", title: "넓은 잔디마당 · 파라솔",
      img: "assets/img/spot-lawn-1.webp", alt: "꽃수레가 놓인 잔디마당",
      desc: "마당 둘레로 파라솔 자리가 놓인 넓은 잔디밭입니다. 아이와 함께 뛰어놀기 좋은 야외 공간입니다.",
      target: "#spot-lawn"
    },
    footbath: {
      num: "06", title: "힐링 족욕 공간",
      img: "assets/img/spot-footbath-1.webp", alt: "편백 벽 앞에 족욕조 두 개와 방석이 놓인 공간",
      desc: "편백 벽 앞에 두 자리를 둔 족욕 공간입니다. 따뜻한 물에 발을 담그고 잠시 쉬어 갑니다.",
      target: "#spot-footbath"
    },
    valley: {
      num: "07", title: "벽계천 계곡 · 폭포",
      img: "assets/img/spot-valley-1.webp", alt: "가을 단풍 너머로 흐르는 계곡",
      desc: "계곡 물가를 따라 산책로가 이어지고, 건너편 바위에서는 폭포가 떨어집니다.",
      target: "#spot-valley"
    }
  };

  var pins = $$(".pin");
  var chips = $$(".chip");
  var cardImg = document.getElementById("pcardImg");
  var cardNum = document.getElementById("pcardNum");
  var cardKick = document.getElementById("pcardKicker");
  var cardTitle = document.getElementById("pcardTitle");
  var cardDesc = document.getElementById("pcardDesc");
  var cardGo = document.getElementById("pcardGo");
  var glow = document.getElementById("spotGlow");
  var current = "gate";
  var flashTimer = null;

  function flash(el) {
    if (!el) return;
    el.classList.add("is-flash");
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { el.classList.remove("is-flash"); }, 2300);
  }

  function moveGlow(id) {
    if (!glow) return;
    var i, p, m;
    for (i = 0; i < pins.length; i++) {
      p = pins[i];
      if (p.getAttribute("data-spot") === id) {
        m = /translate\(\s*([-\d.]+)[ ,]+([-\d.]+)\s*\)/.exec(p.getAttribute("transform") || "");
        if (m) {
          glow.setAttribute("cx", m[1]);
          glow.setAttribute("cy", m[2]);
        }
        break;
      }
    }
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
    moveGlow(id);
    if (cardImg && !silent) {
      var next = d.img;
      if (cardImg.getAttribute("src") !== next) {
        cardImg.classList.remove("is-pop");
        cardImg.setAttribute("src", next);
        cardImg.setAttribute("alt", d.alt);
        void cardImg.offsetWidth;
        cardImg.classList.add("is-pop");
      }
    }
    if (cardNum) cardNum.textContent = d.num;
    if (cardKick) cardKick.textContent = "정원 안내도";
    if (cardTitle) cardTitle.textContent = d.title;
    if (cardDesc) cardDesc.textContent = d.desc;
    if (cardGo) cardGo.setAttribute("href", d.target);
  }

  pins.forEach(function (p) {
    p.addEventListener("click", function () { selectSpot(p.getAttribute("data-spot")); });
    p.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        selectSpot(p.getAttribute("data-spot"));
      }
    });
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

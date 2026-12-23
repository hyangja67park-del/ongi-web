(function () {
  "use strict";

  var PHONE_TEL = "tel:+821024990516";
  var PHONE_SMS = "sms:01024990516";

  /* ---------- header ---------- */
  var header = document.getElementById("header");
  var callBar = document.querySelector(".mobile-call-bar");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
    if (callBar) callBar.classList.toggle("is-hidden", window.scrollY < 420);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var toggle = document.querySelector(".nav-toggle");
  var mobileNav = document.getElementById("mobile-nav");
  if (toggle && mobileNav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.setAttribute("aria-label", open ? "메뉴 열기" : "메뉴 닫기");
      mobileNav.hidden = open;
    });
    mobileNav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "메뉴 열기");
        mobileNav.hidden = true;
      }
    });
  }

  /* ---------- portfolio filter ---------- */
  var filters = Array.prototype.slice.call(document.querySelectorAll(".filter"));
  var works = Array.prototype.slice.call(document.querySelectorAll("#work-grid .work"));

  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-filter");
      filters.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      works.forEach(function (card) {
        var cat = card.getAttribute("data-cat");
        var show = key === "all" || cat === key || cat === "always";
        card.classList.toggle("is-hidden", !show);
        card.classList.remove("is-in");
        if (show) {
          // restart the entrance animation on filter change
          void card.offsetWidth;
          card.classList.add("is-in");
        }
      });
    });
  });

  /* ---------- inquiry builder ---------- */
  var state = { biz: null, needs: [] };
  var memoEl = document.getElementById("memo");
  var previewEl = document.getElementById("preview-text");
  var smsBtn = document.getElementById("sms-btn");
  var copyBtn = document.getElementById("copy-btn");
  var copyStatus = document.getElementById("copy-status");

  function buildMessage() {
    var biz = state.biz;
    var needs = state.needs;
    var memo = memoEl ? memoEl.value.trim() : "";

    if (!biz && needs.length === 0 && !memo) {
      return (
        "안녕하세요, 온기웹 스튜디오에 문의드립니다.\n" +
        "가게 업종과 필요한 기능을 알려드리면 견적과 일정을 안내받을 수 있을까요?"
      );
    }

    var lines = ["안녕하세요, 온기웹 스튜디오에 문의드립니다."];
    if (biz) lines.push("· 업종: " + biz);
    if (needs.length) lines.push("· 필요한 것: " + needs.join(", "));
    if (memo) lines.push("· 하고 싶은 말: " + memo);
    lines.push("");
    lines.push("견적과 일정을 알려주세요. 감사합니다.");
    return lines.join("\n");
  }

  function render() {
    var msg = buildMessage();
    if (previewEl) previewEl.textContent = msg;
    if (smsBtn) smsBtn.setAttribute("href", PHONE_SMS + "?body=" + encodeURIComponent(msg));
  }

  Array.prototype.slice
    .call(document.querySelectorAll(".chips-input"))
    .forEach(function (group) {
      var kind = group.getAttribute("data-group");
      var buttons = Array.prototype.slice.call(group.querySelectorAll("button"));
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", function () {
          var value = b.getAttribute("data-value");
          if (kind === "biz") {
            var wasOn = b.getAttribute("aria-pressed") === "true";
            buttons.forEach(function (o) {
              o.setAttribute("aria-pressed", "false");
            });
            b.setAttribute("aria-pressed", wasOn ? "false" : "true");
            state.biz = wasOn ? null : value;
          } else {
            var on = b.getAttribute("aria-pressed") === "true";
            b.setAttribute("aria-pressed", on ? "false" : "true");
            if (on) {
              state.needs = state.needs.filter(function (v) {
                return v !== value;
              });
            } else {
              state.needs.push(value);
            }
          }
          render();
        });
      });
    });

  if (memoEl) memoEl.addEventListener("input", render);

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var msg = buildMessage();
      var label = copyBtn.querySelector("span, em");
      var done = function (ok) {
        if (!ok) return;
        if (copyStatus) copyStatus.textContent = "복사했어요";
        copyBtn.classList.add("is-copied");
        var original = label ? label.textContent : null;
        if (label) label.textContent = "복사했어요";
        window.setTimeout(function () {
          if (copyStatus) copyStatus.textContent = "";
          copyBtn.classList.remove("is-copied");
          if (label && original) label.textContent = original;
        }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(
          function () {
            done(true);
          },
          function () {
            done(fallbackCopy(msg));
          }
        );
      } else {
        done(fallbackCopy(msg));
      }
    });
  }

  render();

  /* ---------- scroll reveal ---------- */
  var reduce =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduce && "IntersectionObserver" in window) {
    var targets = Array.prototype.slice.call(
      document.querySelectorAll(
        ".hero-copy, .hero-visual, .section-head, .trust-grid li, .strength, .steps li, .price-card, .pricing-head, .faq-copy, .faq-item, .about-photo, .about-body, .call-card, .builder, .section-head-row > div"
      )
    );
    var groups = {};
    targets.forEach(function (el) {
      el.classList.add("reveal");
      var key = el.parentElement ? el.parentElement.className : "root";
      groups[key] = (groups[key] || 0) + 1;
      var i = groups[key] - 1;
      if (i > 0) el.style.transitionDelay = Math.min(i, 4) * 80 + "ms";
    });
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    );
    targets.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- active nav on scroll ---------- */
  var sections = ["works", "why", "process", "pricing", "faq", "about", "contact"]
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav a"));

  function syncNav() {
    if (!sections.length) return;
    var line = window.scrollY + Math.min(window.innerHeight * 0.38, 320);
    var current = null;
    sections.forEach(function (s) {
      if (s.offsetTop <= line && (!current || s.offsetTop > current.offsetTop)) current = s;
    });
    navLinks.forEach(function (a) {
      a.classList.toggle("is-current", !!current && a.getAttribute("href") === "#" + current.id);
    });
  }
  window.addEventListener("scroll", syncNav, { passive: true });
  window.addEventListener("resize", syncNav);
  window.addEventListener("hashchange", syncNav);
  window.addEventListener("load", syncNav);
  syncNav();
})();

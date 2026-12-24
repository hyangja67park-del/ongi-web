/* 문호리팥죽 선물용 시안 — 모바일 메뉴 열기/닫기만 담당 (팝업 없음) */
(function () {
  "use strict";

  var btn = document.getElementById("menuBtn");
  var nav = document.getElementById("nav");
  if (!btn || !nav) return;

  function setOpen(open) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    nav.classList.toggle("is-open", open);
  }

  btn.addEventListener("click", function () {
    var open = btn.getAttribute("aria-expanded") !== "true";
    setOpen(open);
  });

  nav.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      btn.focus();
    }
  });

  document.addEventListener("click", function (e) {
    if (!nav.classList.contains("is-open")) return;
    if (nav.contains(e.target) || btn.contains(e.target)) return;
    setOpen(false);
  });
})();

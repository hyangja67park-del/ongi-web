/* ==========================================================================
   온기웹 스튜디오 · 내부 전용 페이지 잠금 (lock.js)
   /check/ · /templates/diagnosis-report.html 전용

   - 비밀번호는 평문으로 저장하지 않고 SHA-256 해시와 비교합니다.
   - 잠금 해제 상태는 sessionStorage 에만 남습니다(탭을 닫으면 사라짐).
   - 스크립트가 없거나 실패하면 본문은 계속 숨겨 둡니다(닫힌 채로 실패).
   ========================================================================== */
(function () {
  "use strict";

  /* SHA-256("초기 비밀번호") — 평문은 이 파일에 남기지 않습니다. */
  var PASSWORD_SHA256 = "ed77e1a0f2358e25e8d7d31e7e7e33639d0a0468a3f62875b695d5e6438763a1";
  var STORAGE_KEY = "ongi-web:internal-unlocked";
  var STORAGE_VALUE = "v1";
  var MAX_FREE_TRIES = 3;

  var screenEl = document.getElementById("lock-screen");
  var contentEl = document.getElementById("page-content");
  var formEl = document.getElementById("lock-form");
  var inputEl = document.getElementById("lock-password");
  var errorEl = document.getElementById("lock-error");
  var cardEl = screenEl ? screenEl.querySelector(".lock-card") : null;
  var tries = 0;
  var busy = false;

  if (!screenEl || !contentEl) return;

  function rotr(x, n) {
    return ((x >>> n) | (x << (32 - n))) >>> 0;
  }

  /* ---------- sha256 (환경에 crypto.subtle 이 없을 때 쓰는 대체 구현) ---------- */
  var SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256Hex(str) {
    var bytes;
    if (typeof TextEncoder !== "undefined") {
      bytes = new TextEncoder().encode(str);
    } else {
      bytes = [];
      for (var i = 0; i < str.length; i++) bytes.push(str.charCodeAt(i) & 0xff);
    }

    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var len = bytes.length;
    var total = (((len + 9) + 63) >> 6) << 6;
    var msg = new Uint8Array(total);
    msg.set(bytes);
    msg[len] = 0x80;

    var bitsHi = Math.floor(len / 536870912);
    var bitsLo = (len << 3) >>> 0;
    msg[total - 8] = (bitsHi >>> 24) & 0xff;
    msg[total - 7] = (bitsHi >>> 16) & 0xff;
    msg[total - 6] = (bitsHi >>> 8) & 0xff;
    msg[total - 5] = bitsHi & 0xff;
    msg[total - 4] = (bitsLo >>> 24) & 0xff;
    msg[total - 3] = (bitsLo >>> 16) & 0xff;
    msg[total - 2] = (bitsLo >>> 8) & 0xff;
    msg[total - 1] = bitsLo & 0xff;

    var w = new Uint32Array(64);
    for (var off = 0; off < total; off += 64) {
      for (var t = 0; t < 16; t++) {
        var j = off + t * 4;
        w[t] = ((msg[j] << 24) | (msg[j + 1] << 16) | (msg[j + 2] << 8) | msg[j + 3]) >>> 0;
      }
      for (t = 16; t < 64; t++) {
        var s0 = (rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)) >>> 0;
        var s1 = (rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)) >>> 0;
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }

      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        var ch = ((e & f) ^ (~e & g)) >>> 0;
        var t1 = (h + S1 + ch + SHA256_K[t] + w[t]) >>> 0;
        var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        var t2 = (S0 + maj) >>> 0;
        h = g;
        g = f;
        f = e;
        e = (d + t1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (t1 + t2) >>> 0;
      }

      H[0] = (H[0] + a) >>> 0;
      H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0;
      H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0;
      H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0;
      H[7] = (H[7] + h) >>> 0;
    }

    var out = "";
    for (var k = 0; k < 8; k++) {
      out += ("00000000" + H[k].toString(16)).slice(-8);
    }
    return out;
  }

  function hex(buf) {
    var out = "";
    for (var i = 0; i < buf.length; i++) out += ("0" + buf[i].toString(16)).slice(-2);
    return out;
  }

  function digest(str, cb) {
    var cryptoObj = window.crypto || window.msCrypto;
    if (cryptoObj && cryptoObj.subtle && cryptoObj.subtle.digest && typeof TextEncoder !== "undefined") {
      cryptoObj.subtle
        .digest("SHA-256", new TextEncoder().encode(str))
        .then(function (buf) { cb(hex(new Uint8Array(buf))); })
        .catch(function () { cb(sha256Hex(str)); });
      return;
    }
    cb(sha256Hex(str));
  }

  /* ---------- 잠금 상태 ---------- */
  function isUnlocked() {
    try {
      return window.sessionStorage.getItem(STORAGE_KEY) === STORAGE_VALUE;
    } catch (err) {
      return false;
    }
  }

  function rememberUnlock() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, STORAGE_VALUE);
    } catch (err) {
      /* 저장이 막혀 있으면 이번 화면에서만 열립니다. */
    }
  }

  function showContent() {
    screenEl.hidden = true;
    screenEl.setAttribute("aria-hidden", "true");
    contentEl.hidden = false;
    contentEl.removeAttribute("aria-hidden");
    document.documentElement.removeAttribute("data-locked");
  }

  function showLock() {
    document.documentElement.setAttribute("data-locked", "true");
    screenEl.hidden = false;
    contentEl.hidden = true;
    contentEl.setAttribute("aria-hidden", "true");
    if (formEl) formEl.reset();
    if (errorEl) errorEl.textContent = "";
    if (inputEl) {
      // 화면이 그려진 다음에 커서를 올립니다.
      window.setTimeout(function () { try { inputEl.focus({ preventScroll: true }); } catch (e) { inputEl.focus(); } }, 30);
    }
  }

  function setError(msg) {
    if (errorEl) errorEl.textContent = msg || "";
    if (!msg) {
      if (cardEl) cardEl.classList.remove("is-error");
      return;
    }
    if (cardEl) {
      cardEl.classList.remove("is-error");
      // 같은 애니메이션이 다시 돌도록 리플로우를 한 번 강제합니다.
      void cardEl.offsetWidth;
      cardEl.classList.add("is-error");
    }
  }

  function unlock() {
    rememberUnlock();
    showContent();
    var main = document.getElementById("main") || contentEl;
    if (main && main.focus) {
      main.setAttribute("tabindex", "-1");
      try { main.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function onSubmit(e) {
    if (e) e.preventDefault();
    if (busy || !inputEl) return;

    var value = inputEl.value;
    if (!value) {
      setError("비밀번호를 입력해 주세요.");
      inputEl.focus();
      return;
    }

    busy = true;
    if (formEl) formEl.classList.add("is-busy");

    digest(value, function (hash) {
      window.setTimeout(function () {
        busy = false;
        if (formEl) formEl.classList.remove("is-busy");

        if (hash === PASSWORD_SHA256) {
          inputEl.value = "";
          setError("");
          unlock();
          return;
        }

        tries += 1;
        inputEl.value = "";
        if (tries >= MAX_FREE_TRIES) {
          tries = 0;
          setError("비밀번호가 맞지 않습니다. 잠시 후 다시 시도해 주세요.");
          inputEl.disabled = true;
          window.setTimeout(function () {
            inputEl.disabled = false;
            inputEl.focus();
          }, 2500);
        } else {
          setError("비밀번호가 맞지 않습니다.");
          inputEl.focus();
        }
      }, 220);
    });
  }

  if (isUnlocked()) {
    showContent();
    return;
  }

  showLock();

  if (formEl) formEl.addEventListener("submit", onSubmit);
  if (inputEl) {
    inputEl.addEventListener("input", function () {
      if (errorEl && errorEl.textContent) setError("");
    });
  }
})();

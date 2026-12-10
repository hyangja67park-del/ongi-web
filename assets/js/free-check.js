/* ==========================================================================
   온기웹 스튜디오 — 공개 1분 자가진단 (/free-check/)
   - 응답은 서버로 보내지 않습니다. 브라우저 안에서만 계산합니다.
   - 내부용 /check/ 의 점수 산식·잠금과는 별개입니다.
   ========================================================================== */
(function () {
  "use strict";

  var form = document.getElementById("fc-form");
  var resultEl = document.getElementById("fc-result");
  var countEl = document.getElementById("fc-count");
  var barEl = document.getElementById("fc-bar");
  var noteEl = document.getElementById("fc-note");
  var submitEl = document.getElementById("fc-submit");
  var resetEl = document.getElementById("fc-reset");
  var rows = Array.prototype.slice.call(document.querySelectorAll(".fc-q"));
  if (!form || !resultEl) return;

  var TOTAL = rows.length;

  /* 그룹 점수판 (A 검색·AI 노출 / B 문의 전환) */
  var GROUPS = {
    A: { name: "검색 · AI 노출", w: 0, got: 0 },
    B: { name: "문의 전환", w: 0, got: 0 }
  };

  var GRADES = [
    { min: 90, cls: "good", label: "아주 잘 갖춰짐", msg: "손님이 검색에서 찾아오고 문의까지 이어지는 구조가 거의 다 갖춰져 있습니다. 비어 있는 항목만 채우면 충분합니다." },
    { min: 70, cls: "good", label: "거의 다 갖춰짐", msg: "기본은 갖춰져 있습니다. 점수를 가장 많이 잃은 3곳만 손봐도 손님이 문의까지 가는 길이 한결 짧아집니다." },
    { min: 45, cls: "mid", label: "보완 필요", msg: "모양은 있지만 손님이 망설이는 곳이 남아 있습니다. 아래 3곳을 먼저 고쳐 보세요." },
    { min: 20, cls: "low", label: "구조 보강", msg: "지금은 손님이 우리 가게를 찾기 어렵거나, 찾아와도 문의하지 않을 가능성이 큽니다. 아래 3곳부터 순서대로 손보세요." },
    { min: 0, cls: "low", label: "출발 전", msg: "검색에도, 문의 동선에도 거의 잡히지 않는 상태입니다. 새로 만드는 것보다 아래 3가지를 먼저 채우는 편이 빠릅니다." }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function cut(s, n) {
    var a = Array.from(String(s || ""));
    return a.length > n ? a.slice(0, n).join("") + "…" : a.join("");
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ".";
  }
  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) if (score >= GRADES[i].min) return GRADES[i];
    return GRADES[GRADES.length - 1];
  }

  /* ---------- 응답 읽기 ---------- */
  function read() {
    var items = [];
    var missing = 0;
    GROUPS.A.w = GROUPS.A.got = 0;
    GROUPS.B.w = GROUPS.B.got = 0;

    rows.forEach(function (row) {
      var id = row.getAttribute("data-id");
      var w = parseFloat(row.getAttribute("data-w")) || 0;
      var shortName = row.getAttribute("data-short") || id;
      var labelEl = row.querySelector(".fc-q-label");
      var label = labelEl ? labelEl.textContent.replace(/\s+/g, " ").trim() : id;
      label = label.replace(/^\d+\s*/, "");
      var fixEl = row.querySelector(".fc-fix");
      var fix = fixEl ? fixEl.textContent.replace(/\s+/g, " ").trim() : "";
      var checked = row.querySelector('input[name="' + id + '"]:checked');

      var yes = checked ? checked.value === "1" : false;
      if (!checked) missing++;

      row.classList.toggle("is-done", !!checked);
      row.classList.toggle("is-miss", !!checked && !yes);

      var key = id.charAt(0).toUpperCase();
      if (GROUPS[key]) {
        GROUPS[key].w += w;
        if (yes) GROUPS[key].got += w;
      }

      items.push({
        id: id,
        group: key,
        label: label,
        short: shortName,
        w: w,
        yes: yes,
        got: yes ? w : 0,
        fix: fix
      });
    });

    var earned = items.reduce(function (s, it) { return s + it.got; }, 0);
    var max = items.reduce(function (s, it) { return s + it.w; }, 0) || 100;
    var score = Math.round((earned / max) * 100);

    return { items: items, missing: missing, score: Math.min(100, score), earned: earned, max: max };
  }

  function updateProgress() {
    var answered = rows.filter(function (r) { return !!r.querySelector("input:checked"); }).length;
    countEl.textContent = answered + " / " + TOTAL + " 응답";
    barEl.style.width = (answered / TOTAL * 100) + "%";
    return answered;
  }

  /* ---------- 결과 그리기 ---------- */
  function ring(score, grade) {
    var C = 326.7;
    return '<div class="fc-score">' +
      '<svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle class="track" cx="60" cy="60" r="52"></circle>' +
      '<circle class="fill" cx="60" cy="60" r="52" data-p="' + score + '"></circle>' +
      "</svg>" +
      '<span class="fc-score-num"><b>' + score + "</b><span>/ 100점</span></span>" +
      "</div>";
  }

  function fixList(fixes) {
    if (!fixes.length) {
      return '<p class="fc-allpass">10항목을 모두 갖추셨습니다. 이 상태를 유지하는 것이 다음 일입니다 — 숫자와 사진을 최신으로 바꿔 주세요.</p>';
    }
    return '<ol class="fc-fixes-list">' + fixes.map(function (f) {
      return "<li><strong>" + esc(cut(f.label, 58)) + '<span>' + f.w + "점</span></strong>" +
        "<p>" + esc(f.fix) + "</p></li>";
    }).join("") + "</ol>";
  }

  function winChips(wins) {
    if (!wins.length) return "";
    return '<div class="fc-block"><div class="fc-block-head"><h4>이미 갖춰진 것</h4></div>' +
      '<div class="fc-wins">' + wins.map(function (w) {
        return "<span>✓ " + esc(w.short) + "</span>";
      }).join("") + "</div></div>";
  }

  function bars() {
    return '<div class="fc-block"><div class="fc-block-head"><h4>영역별 점수</h4><p>어느 쪽이 더 약한지 보세요</p></div>' +
      '<div class="fc-bars">' + ["A", "B"].map(function (k) {
        var g = GROUPS[k];
        var p = g.w ? Math.round((g.got / g.w) * 100) : 0;
        var cls = p >= 70 ? "is-good" : p >= 45 ? "is-mid" : "";
        return '<div class="fc-bar-row ' + cls + '">' +
          '<span class="name">' + esc(g.name) + "</span>" +
          '<span class="val">' + g.got + " / " + g.w + "점</span>" +
          '<span class="fc-bar-track"><i data-p="' + p + '"></i></span>' +
          "</div>";
      }).join("") + "</div></div>";
  }

  function animate(el) {
    var fill = el.querySelector(".fc-score .fill");
    if (fill) {
      var p = parseFloat(fill.getAttribute("data-p")) || 0;
      fill.style.strokeDashoffset = 326.7;
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          fill.style.strokeDashoffset = (326.7 * (1 - p / 100)).toFixed(1);
        });
      });
    }
    Array.prototype.forEach.call(el.querySelectorAll(".fc-bar-track i"), function (b) {
      var v = parseFloat(b.getAttribute("data-p")) || 0;
      b.style.width = "0%";
      window.requestAnimationFrame(function () { b.style.width = v + "%"; });
    });
  }

  function render(res) {
    var grade = gradeOf(res.score);
    var answered = TOTAL - res.missing;
    var fixes = res.items.filter(function (it) { return !it.yes; })
      .sort(function (a, b) { return b.w - a.w || a.id.localeCompare(b.id); })
      .slice(0, 3);
    var wins = res.items.filter(function (it) { return it.yes; });
    var wasEmpty = !resultEl.innerHTML;

    resultEl.innerHTML =
      '<article class="fc-report ' + grade.cls + '">' +
      '<div class="fc-report-hero">' + ring(res.score, grade) +
      '<div class="fc-report-title">' +
      '<span class="fc-grade">' + esc(grade.label) + "</span>" +
      "<h3>우리 가게 홈페이지, " + res.score + "점입니다.</h3>" +
      "<p>" + esc(grade.msg) + "</p>" +
      '<div class="fc-report-meta">' +
      "<span>확인일 <b>" + esc(today()) + "</b></span>" +
      "<span>응답 <b>" + answered + " / " + TOTAL + "</b></span>" +
      "<span>만점 <b>" + res.max + "점</b></span>" +
      "</div></div></div>" +
      '<div class="fc-report-body">' +
      '<div class="fc-block"><div class="fc-block-head"><h4>가장 급한 보완 3가지</h4><p>점수를 가장 많이 잃은 항목부터</p></div>' +
      fixList(fixes) + "</div>" +
      winChips(wins) +
      bars() +
      '<div class="fc-report-cta">' +
      "<p><strong>우리 가게 A4 4장 정밀 진단 리포트, 무료로 받아 보세요.</strong>" +
      "저희가 페이지를 직접 열어 확인하고, 고칠 순서와 그대로 쓰는 문구까지 정리해 PDF로 보내 드립니다.</p>" +
      '<a class="fc-btn fc-btn-primary fc-btn-sm" href="tel:+821024990516">정밀 리포트, 전화로 신청</a>' +
      "</div>" +
      "</div></article>";

    animate(resultEl);

    if (wasEmpty) {
      window.setTimeout(function () {
        resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
  }

  /* ---------- events ---------- */
  function onAnswer() {
    var answered = updateProgress();
    noteEl.textContent = "";
    if (answered === TOTAL) {
      render(read());
      submitEl.textContent = "점수 다시 보기";
    } else {
      resultEl.innerHTML = "";
      submitEl.textContent = "내 점수 보기";
    }
  }

  form.addEventListener("change", function (e) {
    if (e.target && e.target.type === "radio") onAnswer();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var res = read();
    if (res.missing > 0) {
      var firstMissing = rows.filter(function (r) { return !r.querySelector("input:checked"); })[0];
      noteEl.textContent = res.missing + "문항이 남았습니다. 모두 고르면 점수가 나옵니다. 잘 모르겠으면 ‘아니오’를 고르세요.";
      if (firstMissing) {
        firstMissing.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    noteEl.textContent = "";
    render(res);
  });

  resetEl.addEventListener("click", function () {
    form.reset();
    Array.prototype.forEach.call(form.querySelectorAll(".fc-q"), function (r) {
      r.classList.remove("is-done", "is-miss");
    });
    resultEl.innerHTML = "";
    noteEl.textContent = "";
    submitEl.textContent = "내 점수 보기";
    updateProgress();
    document.getElementById("start").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  updateProgress();
})();

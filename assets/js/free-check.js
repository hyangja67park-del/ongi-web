/* ==========================================================================
   온기웍스 — 공개 1분 자가진단 v1 (/free-check/, 2027-01-02 v2로 교체 — 지금은 쓰지 않음)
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

  /* ---------- 가게 주치의 처방 차트 (2×2 사분면) ----------
     가로축: 가게 준비도 (검색 · AI 노출 = A그룹)
     세로축: 문의 전환력 (문의 전환 = B그룹) */
  var QUADS = {
    q1: {
      no: "1사분면",
      name: "든든한 가게",
      title: "찾아오고, 문의까지 이어지는 가게입니다.",
      desc: "손님이 검색과 AI에서 가게를 찾아오고, 문의 버튼까지 자연스럽게 이어지는 구조를 갖췄습니다. 지금 틀은 그대로 두고 새 소식과 후기로 살만 조금씩 붙이면 됩니다.",
      rx: [
        { k: "낭비 채널 걷어내기", t: "잘 되는 채널 하나만 남기고, 새 채널은 두세 번 올려 반응을 본 뒤에 정하세요." },
        { k: "3종 홍보물·시트 연결", t: "새 메뉴·소식·후기를 블로그·네이버 플레이스·당근 글로 한 번에 만들어 꾸준히 올리고, 문의·예약은 구글 시트 한 장에 모아 관리하세요." },
        { k: "AI 검색 AEO·GEO 보완", t: "매달 영업시간·가격·자주 묻는 질문(FAQ)을 최신으로 바꿔 두면 AI가 답할 때 계속 인용됩니다." }
      ]
    },
    q2: {
      no: "2사분면",
      name: "숨은 맛집형 가게",
      title: "오면 문의하는데, 찾아오는 길이 좁은 가게입니다.",
      desc: "한번 오신 손님은 문의·예약까지 잘 이어지는데, 검색과 AI에서는 아직 가게가 잘 보이지 않습니다. 이미 가진 신뢰가 검색에 잡히게만 하면 바로 달라집니다.",
      rx: [
        { k: "낭비 채널 걷어내기", t: "반응 없는 홍보를 늘리기보다, 지금 잘 통하는 소개와 후기가 검색·지도에 보이게 하는 데 먼저 집중하세요." },
        { k: "3종 홍보물·시트 연결", t: "이미 좋은 경력·후기·사진을 블로그·네이버 플레이스·당근 글 3종으로 풀어 쓰고, 문의·예약은 구글 시트 한 장에 차곡차곡 쌓아 두세요." },
        { k: "AI 검색 AEO·GEO 보완", t: "가게 이름·지역·하는 일을 첫 화면과 페이지 제목에 넣고, FAQ와 글자 정보로 정리하면 AI가 답할 때 인용합니다." }
      ]
    },
    q3: {
      no: "3사분면",
      name: "출발 전 가게",
      title: "아직 보이지도, 이어지지도 않는 가게입니다.",
      desc: "검색에도, 문의 동선에도 아직 잘 잡히지 않는 상태입니다. 거창하게 새로 만들기보다, 아래 세 가지를 순서대로 채우는 편이 가장 빠릅니다.",
      rx: [
        { k: "낭비 채널 걷어내기", t: "효과가 불분명한 유료 광고와 안 하는 SNS는 잠시 접고, 한 곳에만 힘을 모으세요." },
        { k: "3종 홍보물·시트 연결", t: "블로그·네이버 플레이스·당근 글을 한 번에 만들어 올리고, 문의·예약은 구글 시트 한 장으로 정리하세요." },
        { k: "AI 검색 AEO·GEO 보완", t: "첫 화면 한 문장 소개, 글자로 된 영업시간·주소·전화, FAQ, 네이버·구글 검색 등록까지 3종 세트로 채우세요." }
      ]
    },
    q4: {
      no: "4사분면",
      name: "문턱 높은 가게",
      title: "찾아오긴 하는데, 문의 전에 나가는 가게입니다.",
      desc: "검색과 AI에서 가게는 찾아오지만, 막상 들어온 손님이 가격·후기·버튼 앞에서 망설이다 나가는 상태입니다. 문턱을 낮추는 것만으로 문의가 달라집니다.",
      rx: [
        { k: "낭비 채널 걷어내기", t: "방문만 늘리는 채널은 줄이고, 문의 버튼 하나로 이어지는 동선에 집중하세요." },
        { k: "3종 홍보물·시트 연결", t: "실제 사진·후기·가격·사례를 블로그·네이버 플레이스·당근 글 3종으로 올려 ‘왜 여기여야 하는지’를 보여 주세요." },
        { k: "AI 검색 AEO·GEO 보완", t: "자주 듣는 걱정(가격·주차·예약·환불)을 FAQ로 먼저 답해 두면 AI 답변에서도 신뢰를 줍니다." }
      ]
    }
  };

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
  function pctOf(k) {
    var g = GROUPS[k];
    return g && g.w ? Math.round((g.got / g.w) * 100) : 0;
  }

  function quadOf(x, y) {
    if (x >= 50 && y >= 50) return "q1";
    if (x < 50 && y >= 50) return "q2";
    if (x < 50 && y < 50) return "q3";
    return "q4";
  }

  function chartSvg(x, y, q) {
    var P0 = 18, P1 = 382, SPAN = P1 - P0;
    var cx = P0 + SPAN * (x / 100);
    var cy = P1 - SPAN * (y / 100);
    /* "우리 가게" 이름표는 점에서 가운데 쪽으로 붙여 사분면 이름과 겹치지 않게 */
    var rightSide = cx >= 200;
    var lx = rightSide ? cx - 26 : cx + 26;
    var ly = cy + 5;
    var anchor = rightSide ? "end" : "start";
    function quadRect(id, rx, ry, fill, active) {
      return '<rect x="' + rx + '" y="' + ry + '" width="182" height="182" fill="' + fill + '"' +
        (active ? ' stroke="var(--terra)" stroke-width="2"' : '') + '/>';
    }
    function quadText(tx, ty, anchor, name, active) {
      return '<g' + (active ? ' class="q-is-active"' : '') + '>' +
        '<text class="q-label" x="' + tx + '" y="' + ty + '" text-anchor="' + anchor + '">' + name + '</text></g>';
    }
    var a11y = "가게 준비도 " + x + "점, 문의 전환력 " + y + "점. " + QUADS[q].no + ", " + QUADS[q].name + ".";
    return '<svg class="fc-chart-svg" viewBox="0 0 400 400" role="img" aria-label="' + esc(a11y) + '">' +
      '<defs><clipPath id="fcChartClip"><rect x="18" y="18" width="364" height="364" rx="16"/></clipPath></defs>' +
      '<g clip-path="url(#fcChartClip)">' +
      quadRect("q2", 18, 18, "var(--gold-soft)", q === "q2") +
      quadRect("q1", 200, 18, "var(--sage-soft)", q === "q1") +
      quadRect("q3", 18, 200, "var(--ivory-2)", q === "q3") +
      quadRect("q4", 200, 200, "var(--terra-soft)", q === "q4") +
      '<line x1="200" y1="18" x2="200" y2="382" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="4 4"/>' +
      '<line x1="18" y1="200" x2="382" y2="200" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="4 4"/>' +
      quadText(30, 48, "start", "숨은 맛집형", q === "q2") +
      quadText(370, 48, "end", "든든한 가게", q === "q1") +
      quadText(30, 352, "start", "출발 전", q === "q3") +
      quadText(370, 352, "end", "문턱 높은 가게", q === "q4") +
      '<line x1="' + cx.toFixed(1) + '" y1="' + cy.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="382" stroke="var(--terra)" stroke-width="1" stroke-dasharray="3 4" opacity=".45"/>' +
      '<line x1="' + cx.toFixed(1) + '" y1="' + cy.toFixed(1) + '" x2="18" y2="' + cy.toFixed(1) + '" stroke="var(--terra)" stroke-width="1" stroke-dasharray="3 4" opacity=".45"/>' +
      '</g>' +
      '<rect x="18" y="18" width="364" height="364" rx="16" fill="none" stroke="var(--line)" stroke-width="1.2"/>' +
      '<circle class="fc-dot-halo" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="16" fill="var(--terra)" opacity=".35"/>' +
      '<g class="fc-dot-pop">' +
      '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="9" fill="var(--terra)" stroke="#fff" stroke-width="3"/>' +
      '<text class="fc-dot-label" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '">우리 가게</text>' +
      '</g></svg>';
  }

  function chartBlock(x, y) {
    var q = quadOf(x, y);
    var Q = QUADS[q];
    return '<div class="fc-block fc-chart-block">' +
      '<div class="fc-block-head"><h4>가게 주치의 처방 차트</h4>' +
      '<p>점수가 찍힌 칸을 보시면, 지금 바로 할 일 3가지가 보입니다</p></div>' +
      '<div class="fc-chart-grid">' +
      '<div class="fc-chart-col">' +
      '<div class="fc-chart-axis is-y"><b>↑ 문의 전환력</b><span>전화 · 예약 · 신뢰 · 반박제거</span></div>' +
      chartSvg(x, y, q) +
      '<div class="fc-chart-axis is-x"><b>가게 준비도 →</b><span>홈페이지 · 후기 · 검색</span></div>' +
      '<div class="fc-chart-pair"><span>가게 준비도 <b>' + x + '</b></span><span>문의 전환력 <b>' + y + '</b></span></div>' +
      '</div>' +
      '<div class="fc-quad-card is-' + q + '">' +
      '<span class="fc-quad-badge">' + esc(Q.no) + ' · ' + esc(Q.name) + '</span>' +
      '<h5 class="fc-quad-name">' + esc(Q.title) + '</h5>' +
      '<p class="fc-quad-desc">' + esc(Q.desc) + '</p>' +
      '<ol class="fc-rx">' + Q.rx.map(function (r) {
        return '<li><strong>' + esc(r.k) + '</strong><p>' + esc(r.t) + '</p></li>';
      }).join("") + '</ol>' +
      '</div></div></div>';
  }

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

  /* ---------- 직접 해 보는 AI 질문 테스트 ----------
     사장님이 ChatGPT이나 네이버 지도 AI에 그대로 물어볼 수 있는 질문을 만들고 복사한다.
     입력값은 서버로 보내지 않고 이 브라우저 안에만 둔다. */
  var aiState = { area: "", what: "" };

  function aiQuestion() {
    var area = String(aiState.area || "").trim() || "남양주 ○○동";
    var what = String(aiState.what || "").trim() || "조용하고 주차 되는 △△";
    return area + "에서 " + what + " 추천해 줘";
  }

  function aiTestBlock() {
    return '<div class="fc-block fc-ai-test" id="fc-ai-test">' +
      '<div class="fc-block-head"><h4>직접 해 보는 AI 질문 테스트</h4>' +
      '<p>ChatGPT나 네이버 지도 AI에 아래 질문을 그대로 물어보세요</p></div>' +
      '<div class="fc-ai-fields">' +
      '<label class="fc-ai-field" for="fc-ai-area"><span>우리 동네</span>' +
      '<input type="text" id="fc-ai-area" autocomplete="off" maxlength="24" placeholder="예) 남양주 화도읍" value="' + esc(aiState.area) + '"></label>' +
      '<label class="fc-ai-field" for="fc-ai-what"><span>우리 가게가 하는 일</span>' +
      '<input type="text" id="fc-ai-what" autocomplete="off" maxlength="40" placeholder="예) 조용하고 주차 되는 딸기체험 농장" value="' + esc(aiState.what) + '"></label>' +
      '</div>' +
      '<div class="fc-ai-qbox">' +
      '<p class="fc-ai-question" id="fc-ai-q">' + esc(aiQuestion()) + '</p>' +
      '<button type="button" class="fc-btn fc-btn-primary fc-btn-sm fc-ai-copy" id="fc-ai-copy">질문 복사</button>' +
      '</div>' +
      '<p class="fc-ai-status" id="fc-ai-status" role="status" aria-live="polite"></p>' +
      '<ul class="fc-ai-steps">' +
      '<li>질문을 붙여 넣고 <strong>우리 가게가 추천되는지</strong> 봅니다.</li>' +
      '<li>추천된 다른 가게가 <strong>어떤 정보를 글자로</strong> 적어 뒀는지 비교해 보세요.</li>' +
      '</ul>' +
      '<p class="fc-ai-note">AI마다 대답은 다르고, 노출을 보장하지는 않습니다. 고칠 점이 보이면 정밀 진단에서 함께 확인해 보세요.</p>' +
      '</div>';
  }

  function copyText(text, cb) {
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-1000px";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        cb(!!ok);
      } catch (err) {
        cb(false);
      }
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, fallback);
    } else {
      fallback();
    }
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
    var xPct = pctOf("A"), yPct = pctOf("B");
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
      chartBlock(xPct, yPct) +
      '<div class="fc-block"><div class="fc-block-head"><h4>가장 급한 보완 3가지</h4><p>점수를 가장 많이 잃은 항목부터</p></div>' +
      fixList(fixes) + "</div>" +
      winChips(wins) +
      bars() +
      aiTestBlock() +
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

  /* AI 질문 테스트: 동네·하는 일을 입력하면 질문이 바로 바뀐다 */
  resultEl.addEventListener("input", function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === "fc-ai-area") aiState.area = t.value;
    else if (t.id === "fc-ai-what") aiState.what = t.value;
    else return;
    var qEl = document.getElementById("fc-ai-q");
    if (qEl) qEl.textContent = aiQuestion();
    var st = document.getElementById("fc-ai-status");
    if (st) st.textContent = "";
  });

  resultEl.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("#fc-ai-copy") : null;
    if (!btn) return;
    copyText(aiQuestion(), function (ok) {
      var st = document.getElementById("fc-ai-status");
      var b = document.getElementById("fc-ai-copy");
      if (ok) {
        if (st) st.textContent = "질문이 복사됐습니다. ChatGPT나 네이버 지도 AI에 붙여 넣어 보세요.";
        if (b) b.textContent = "복사됨 ✓";
        window.setTimeout(function () {
          var bb = document.getElementById("fc-ai-copy");
          if (bb) bb.textContent = "질문 복사";
        }, 2200);
      } else if (st) {
        st.textContent = "복사가 안 되면 질문을 길게 눌러 직접 선택해 복사해 주세요.";
      }
    });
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

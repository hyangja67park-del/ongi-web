/* 의편전한의원 비공개 미리보기 시안 — main.js
   content.js(window.UIPYEONJEON) 데이터를 페이지에 그리고, 위젯·계산기·후기 스크롤을 움직입니다. */
(function () {
  'use strict';

  var D = window.UIPYEONJEON;
  if (!D) return;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  /* ── 헤더 스크롤 ─────────────────────────────────────── */
  var head = $('.site-head');
  function onScroll() { if (head) head.classList.toggle('is-scrolled', window.scrollY > 6); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ── ② 숫자 ─────────────────────────────────────────── */
  var factsGrid = $('#factsGrid');
  if (factsGrid) {
    D.facts.forEach(function (f) {
      factsGrid.appendChild(el('div', { class: 'fact' }, [
        el('div', { class: 'fact__num' }, [f.num, el('small', { text: f.unit })]),
        el('p', { class: 'fact__label', text: f.label }),
        el('p', { class: 'fact__sub', text: f.sub })
      ]));
    });
  }

  /* ── ③ 걱정 카드 ────────────────────────────────────── */
  var worryGrid = $('#worryGrid');
  if (worryGrid) {
    D.worries.forEach(function (w, i) {
      worryGrid.appendChild(el('article', { class: 'worry-card reveal' }, [
        el('div', { class: 'worry-card__top' }, [
          el('span', { class: 'worry-card__no', text: String(i + 1).padStart(2, '0'), 'aria-hidden': 'true' }),
          el('h3', { class: 'worry-card__q', text: w.q })
        ]),
        el('p', { class: 'worry-card__ev' }, [
          w.ev,
          el('span', { class: 'worry-card__src', text: '근거 · ' + w.src })
        ]),
        el('p', { class: 'worry-card__calm' }, [
          el('b', { text: '안심' }),
          w.calm
        ])
      ]));
    });
  }

  /* ── ⑤ 진료 분야 ────────────────────────────────────── */
  var servicesGrid = $('#servicesGrid');
  if (servicesGrid) {
    D.services.forEach(function (s) {
      servicesGrid.appendChild(el('article', { class: 'svc reveal' }, [
        el('div', { class: 'svc__hanja', 'aria-hidden': 'true', text: s.hanja }),
        el('span', { class: 'svc__no', text: '분야 ' + s.no }),
        el('h3', { text: s.name }),
        el('p', { text: s.line }),
        el('span', { class: 'svc__tag', text: s.tag }),
        el('span', { class: 'svc__tbd tbd', text: '상세 진료 안내 — 원장님 확인 후 채움' })
      ]));
    });
  }
  var subjectsList = $('#subjectsList');
  if (subjectsList) D.subjects.forEach(function (s) { subjectsList.appendChild(el('li', { text: s })); });

  /* ── ⑦ 후기 벽 ──────────────────────────────────────── */
  var revStats = $('#revStats');
  if (revStats) {
    D.reviews.summary.forEach(function (s) {
      revStats.appendChild(el('div', { class: 'rev-stat' }, [
        el('b', { text: s.num }),
        el('span', { text: s.label })
      ]));
    });
  }
  var scroller = $('#revScroller');
  if (scroller) {
    D.reviews.items.forEach(function (r) {
      var badges = [];
      if (r.badge) badges.push(el('span', { class: 'rev-badge', text: r.badge }));
      if (r.rating) badges.push(el('span', { class: 'rev-badge', text: '★ ' + r.rating }));
      if (r.wait) badges.push(el('span', { class: 'rev-badge rev-badge--wait', text: r.wait }));
      if (r.visit) badges.push(el('span', { class: 'rev-badge rev-badge--wait', text: r.visit }));

      var metaBits = [el('b', { text: r.who }), ' · ' + r.date + ' · 네이버 플레이스 방문자 리뷰'];
      var card = el('article', { class: 'rev-card' + (r.honest ? ' rev-card--honest' : '') }, [
        el('p', { class: 'rev-card__text', text: r.text }),
        badges.length ? el('div', { class: 'rev-card__badges' }, badges) : null,
        el('p', { class: 'rev-card__meta' }, metaBits),
        r.honest ? el('p', { class: 'rev-card__reply', text: r.replyNote }) : null
      ]);
      scroller.appendChild(card);
    });
  }
  var blogBox = $('#revBlog');
  if (blogBox) {
    var b = D.reviews.blog;
    blogBox.appendChild(el('p', { text: '“' + b.text + '”' }));
    blogBox.appendChild(el('span', { text: b.who + ' · ' + b.date + ' · ' + b.source }));
  }
  var revNote = $('#revNote');
  if (revNote) revNote.textContent = D.reviews.note;

  var prevBtn = $('#revPrev'), nextBtn = $('#revNext');
  if (scroller && prevBtn && nextBtn) {
    var step = function () { return Math.min(scroller.clientWidth * 0.8, 360); };
    prevBtn.addEventListener('click', function () { scroller.scrollBy({ left: -step(), behavior: 'smooth' }); });
    nextBtn.addEventListener('click', function () { scroller.scrollBy({ left: step(), behavior: 'smooth' }); });
  }

  /* ── ⑧ 진행 절차 ────────────────────────────────────── */
  var stepsList = $('#stepsList');
  if (stepsList) {
    D.process.forEach(function (p) {
      stepsList.appendChild(el('li', { class: 'step reveal' }, [
        el('div', { class: 'step__no', text: p.no, 'aria-hidden': 'true' }),
        el('h3', { text: p.title }),
        el('p', { text: p.desc })
      ]));
    });
  }

  /* ── ⑨ 비용 기준 ────────────────────────────────────── */
  var nonCoveredList = $('#nonCoveredList');
  if (nonCoveredList) {
    D.prices.nonCovered.forEach(function (p) {
      nonCoveredList.appendChild(el('li', {}, [
        el('span', { class: 'nm' }, [p.name, p.note ? el('span', { class: 'nt', text: p.note }) : null]),
        el('span', { class: 'pr', text: p.price })
      ]));
    });
  }
  var kakaoList = $('#kakaoList');
  if (kakaoList) {
    D.prices.kakao.forEach(function (p) {
      kakaoList.appendChild(el('li', {}, [
        el('span', { class: 'nm', text: p.name }),
        el('span', { class: 'pr', text: p.price })
      ]));
    });
  }
  var priceNotes = $('#priceNotes');
  if (priceNotes) D.prices.notes.forEach(function (n) { priceNotes.appendChild(el('li', { text: n })); });

  /* 간이 계산기 */
  var calcChips = $('#calcChips'), calcVal = $('#calcVal'), calcSub = $('#calcSub');
  if (calcChips && calcVal && calcSub) {
    var selected = {};
    var won = function (n) { return n.toLocaleString('ko-KR') + '원'; };
    var updateCalc = function () {
      var picked = D.prices.nonCovered.filter(function (p) { return selected[p.id]; });
      if (!picked.length) {
        calcVal.textContent = '0원';
        calcSub.textContent = '항목을 골라 주세요. 예상 금액이며 정확한 금액은 상담에서 확정됩니다.';
        return;
      }
      var min = 0, max = 0;
      picked.forEach(function (p) { min += p.min; max += p.max; });
      calcVal.textContent = min === max ? won(min) : won(min) + ' ~ ' + won(max);
      calcSub.textContent = picked.map(function (p) { return p.name + ' ' + p.price; }).join(' + ') + ' · 예상 금액이며 정확한 금액은 상담에서 확정됩니다.';
    };
    D.prices.nonCovered.forEach(function (p) {
      var btn = el('button', { type: 'button', class: 'chip chip--check', 'aria-pressed': 'false', text: p.name + ' ' + p.price });
      btn.addEventListener('click', function () {
        var on = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (on) selected[p.id] = true; else delete selected[p.id];
        updateCalc();
      });
      calcChips.appendChild(btn);
    });
  }

  /* ── ④ 증상으로 찾아보는 진료 분야 위젯 ───────────────── */
  var w = D.widget;
  var state = { q1: null, q2: null, q3: null };
  var result = $('#finderResult');
  var finderNote = $('#finderNote');
  if (finderNote) finderNote.textContent = w.disclaimer;

  function renderChips(containerId, key, options) {
    var box = $(containerId);
    if (!box) return;
    options.forEach(function (o) {
      var btn = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', text: o.label });
      btn.addEventListener('click', function () {
        state[key] = o.id;
        $$('button', box).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');
        renderResult();
      });
      box.appendChild(btn);
    });
  }

  function priceLine(ref) {
    if (!ref) return '';
    if (ref === 'chuna') {
      var p = D.prices.nonCovered.filter(function (x) { return x.id === 'chuna-simple'; })[0];
      return '공개된 비급여 참고 금액 · 단순추나 ' + p.price + ' (예상 금액, 정확한 금액은 상담에서 확정)';
    }
    if (ref === 'chim') {
      var a = D.prices.nonCovered.filter(function (x) { return x.id === 'acupoint'; })[0];
      return '공개된 비급여 참고 금액 · 약침술 경혈 ' + a.price + ' · 침치료(평일) 초진 ' + D.prices.kakao[0].price.replace('초진 ', '') + '(카카오 표기) (예상 금액, 정확한 금액은 상담에서 확정)';
    }
    return '';
  }

  function renderResult() {
    if (!result) return;
    var o1 = state.q1 && w.q1.options.filter(function (o) { return o.id === state.q1; })[0];
    var o2 = state.q2 && w.q2.options.filter(function (o) { return o.id === state.q2; })[0];
    var o3 = state.q3 && w.q3.options.filter(function (o) { return o.id === state.q3; })[0];

    if (!o1 || !o2 || !o3) {
      var picked = [state.q1 ? '1번 완료' : '1번', state.q2 ? '2번 완료' : '2번', state.q3 ? '3번 완료' : '3번'];
      result.innerHTML = '';
      result.appendChild(el('p', { class: 'placeholder', text: '남은 질문: ' + picked.filter(function (t) { return t.indexOf('완료') === -1; }).join(' · ') + ' — 모두 고르시면 결과가 여기에 나옵니다.' }));
      return;
    }

    result.innerHTML = '';
    result.appendChild(el('p', { class: 'r-label', text: '진료 분야 찾기 결과' }));
    result.appendChild(el('h3', { text: o1.field }));
    var dl = el('dl', { class: 'result-grid' }, [
      el('div', {}, [el('dt', { text: '함께 보는 진료과목' }), el('dd', { text: o1.subjects })]),
      el('div', {}, [el('dt', { text: '불편한 기간 · 방문 경험' }), el('dd', { text: o2.label + ' · ' + o3.label })])
    ]);
    result.appendChild(dl);
    result.appendChild(el('p', { class: 'r-line', text: o1.line }));
    result.appendChild(el('p', { class: 'r-line', text: o2.line }));
    result.appendChild(el('p', { class: 'r-line', text: o3.line }));
    var pl = priceLine(o1.priceRef);
    if (pl) result.appendChild(el('p', { class: 'r-price', text: pl }));
    var cta = el('div', { class: 'r-cta' }, [
      el('a', { class: 'btn btn--gold', href: D.info.tel, text: '전화 상담 ' + D.info.phone }),
      el('a', { class: 'btn btn--ghost', href: '#visit', text: '진료시간 · 길찾기' })
    ]);
    var reset = el('button', { type: 'button', class: 'r-reset', text: '다시 선택' });
    reset.addEventListener('click', function () {
      state = { q1: null, q2: null, q3: null };
      $$('#finder .chip').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      renderResult();
      var first = $('#q1Chips .chip'); if (first) first.focus();
    });
    cta.appendChild(reset);
    result.appendChild(cta);
  }

  renderChips('#q1Chips', 'q1', w.q1.options);
  renderChips('#q2Chips', 'q2', w.q2.options);
  renderChips('#q3Chips', 'q3', w.q3.options);

  /* ── ⑪ 자주 묻는 질문 ───────────────────────────────── */
  var faqList = $('#faqList');
  if (faqList) {
    D.faq.forEach(function (f, i) {
      faqList.appendChild(el('details', { name: 'faq', open: false }, [
        el('summary', { text: f.q }),
        el('p', { text: f.a })
      ]));
    });
  }

  /* ── 스크롤 등장 ────────────────────────────────────── */
  var targets = $$('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(function (t) { t.classList.add('is-in'); });
  }
})();

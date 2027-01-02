/* ==========================================================================
   온기웍스 간편 무료진단 (v2) — /free-check/ 동작
   · 입력 검증(가게 이름·지역·연락처·동의) · 홈페이지 아직 없어요 토글
   · 제출 → 신청 내용 확인 화면
     - LEAD_ENDPOINT 가 비어 있으면 외부 요청 0건. 대신 입력한 4칸 + 동의
       내용을 「문자로 무료진단 신청 보내기(sms:)」와 「신청 내용 복사하기」로
       그대로 보낼 수 있게 합니다. (고객 정보 유실 방지)
     - LEAD_ENDPOINT 에 Google Apps Script /exec 주소를 채우면 제출 시
       JSON POST 로 접수하고 돌려받은 접수 번호를 보여 줍니다.
   ========================================================================== */
(function () {
  'use strict';

  /* 접수 저장소 — Google Apps Script 웹 앱 주소 (예: https://script.google.com/macros/s/AKfy.../exec)
     비워 둔 동안에는 네트워크 요청을 보내지 않습니다. */
  var LEAD_ENDPOINT = '';
  var SMS_NUMBER = '01024990516';
  var SMS_DISPLAY = '010-2499-0516';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  var form = $('#lead-form');
  var viewForm = $('#view-form');
  var viewResult = $('#view-result');
  var urlInput = $('#f-url');
  var urlBlock = $('#url-block');
  var noSiteToggle = $('#noshop-toggle');
  var noSiteNote = $('#noshop-note');
  var submitBtn = $('#submit-btn');
  var submitLabel = $('.cta-label', submitBtn);
  var smsBtn = $('#sms-btn');
  var copyBtn = $('#copy-btn');
  var copyLabel = $('#copy-label');
  var copyStatus = $('#copy-status');

  var KEYS = ['shop', 'region', 'url', 'contact', 'consent'];
  var state = { noSite: false, message: '' };

  /* ---------- 오류 표시 ---------- */

  function errEl(key) { return document.getElementById('err-' + key); }
  function inputEl(key) { return document.getElementById('f-' + key); }

  function clearError(key) {
    var e = errEl(key);
    var i = inputEl(key);
    if (e) { e.hidden = true; e.textContent = ''; }
    if (i) { i.removeAttribute('aria-invalid'); }
  }

  function showError(key, msg) {
    var e = errEl(key);
    var i = inputEl(key);
    if (e) { e.textContent = msg; e.hidden = false; }
    if (i) { i.setAttribute('aria-invalid', 'true'); }
  }

  function clearAllErrors() {
    KEYS.forEach(clearError);
    var f = $('#err-form');
    if (f) { f.hidden = true; f.textContent = ''; }
  }

  /* ---------- 홈페이지 아직 없어요 토글 ---------- */

  function setNoSite(on) {
    state.noSite = !!on;
    noSiteToggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    urlBlock.hidden = state.noSite;
    noSiteNote.hidden = !state.noSite;
    urlInput.disabled = state.noSite;
    if (state.noSite) { clearError('url'); }
  }

  noSiteToggle.addEventListener('click', function () {
    setNoSite(!state.noSite);
  });

  /* ---------- 입력값 검사 ---------- */

  function normalizeUrl(v) {
    v = (v || '').trim();
    if (!v) { return ''; }
    if (!/^https?:\/\//i.test(v)) { v = 'https://' + v; }
    return v;
  }

  function isValidUrl(v) {
    try {
      var u = new URL(v);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') { return false; }
      return /^[^\s.]+\.[^\s]{2,}$/.test(u.hostname) || u.hostname === 'localhost';
    } catch (e) {
      return false;
    }
  }

  function isPhone(v) {
    var d = String(v).replace(/[\s\-().]/g, '');
    if (/^\+?82/.test(d)) { d = '0' + d.replace(/^\+?82/, ''); }
    return /^0\d{8,10}$/.test(d);
  }

  function isEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v);
  }

  function validate() {
    var errors = [];
    var shop = $('#f-shop').value.trim();
    var region = $('#f-region').value.trim();
    var contact = $('#f-contact').value.trim();
    var rawUrl = urlInput.value.trim();
    var url = state.noSite ? '' : normalizeUrl(rawUrl);
    var consent = $('#f-consent').checked;

    if (!shop) {
      errors.push(['shop', '가게 이름을 적어 주세요.']);
    }
    if (!region) {
      errors.push(['region', '지역과 하시는 일을 적어 주세요. 예) 남양주 화도읍 · 빵집']);
    } else if (region.length < 2) {
      errors.push(['region', '지역과 하시는 일을 조금 더 적어 주세요. 예) 남양주 화도읍 · 빵집']);
    }
    if (!state.noSite && rawUrl && !isValidUrl(url)) {
      errors.push(['url', '주소를 다시 확인해 주세요. 예) https://내가게.com']);
    }
    if (!contact) {
      errors.push(['contact', '결과 받으실 휴대폰 번호나 이메일을 적어 주세요.']);
    } else if (!isPhone(contact) && !isEmail(contact)) {
      errors.push(['contact', '연락처를 다시 확인해 주세요. 휴대폰 번호(예: 010-1234-5678) 또는 이메일을 적어 주세요.']);
    }
    if (!consent) {
      errors.push(['consent', '개인정보 수집·이용에 동의해 주셔야 무료 진단서를 보내 드릴 수 있어요.']);
    }

    return {
      errors: errors,
      data: { shop: shop, region: region, url: url, contact: contact },
      noSite: state.noSite || !url
    };
  }

  /* ---------- 신청 내용 문구 (문자·복사에 그대로 담김) ---------- */

  function buildMessage(data) {
    return [
      '[온기웍스 간편 무료진단 신청]',
      '· 가게 이름: ' + data.shop,
      '· 지역 · 하는 일: ' + data.region,
      '· 홈페이지: ' + (data.url || '아직 없음'),
      '· 연락처: ' + data.contact,
      '· 개인정보 수집·이용 동의: 동의'
    ].join('\n');
  }

  function smsHref(text) {
    return 'sms:' + SMS_NUMBER + '?body=' + encodeURIComponent(text);
  }

  /* ---------- 결과 그리기 ---------- */

  function fillBinds(data, receipt) {
    var map = {
      shop: data.shop,
      region: data.region,
      url: data.url || '아직 없음',
      contact: data.contact,
      consent: '동의',
      no: receipt || ''
    };
    $$('[data-bind]').forEach(function (el) {
      var k = el.getAttribute('data-bind');
      if (Object.prototype.hasOwnProperty.call(map, k)) {
        el.textContent = map[k];
      }
    });
  }

  function renderResult(data, noSite, opts) {
    opts = opts || {};
    var sent = opts.mode === 'sent';
    var receipt = opts.receipt || '';

    fillBinds(data, receipt);

    $('#res-lead-site').hidden = !!noSite;
    $('#res-lead-nosite').hidden = !noSite;
    $('#res-nosite-list').hidden = !noSite;

    $('#res-badge-text').textContent = sent ? '접수 완료' : '신청 내용 확인';
    $('#res-title-tail').textContent = sent ? '신청이 접수되었어요.' : '마지막 한 번만 눌러 주세요.';

    $('#send-box').hidden = sent;
    $('#send-actions').hidden = sent;
    $('#done-box').hidden = !sent;
    $('#row-no').hidden = !sent;

    /* 문자 보내기 · 복사하기에 들어갈 문구 */
    state.message = buildMessage(data);
    smsBtn.setAttribute('href', smsHref(state.message));
    copyLabel.textContent = '신청 내용 복사하기';
    copyStatus.textContent = '';

    viewForm.hidden = true;
    viewResult.hidden = false;
    document.body.classList.add('is-result');
    window.scrollTo(0, 0);

    var title = $('#result-title');
    if (title) { title.focus({ preventScroll: true }); }
  }

  function showForm(scrollToForm) {
    viewResult.hidden = true;
    viewForm.hidden = false;
    document.body.classList.remove('is-result');
    if (scrollToForm) {
      var target = $('#write');
      if (target) { target.scrollIntoView({ behavior: 'auto', block: 'start' }); }
    } else {
      window.scrollTo(0, 0);
    }
  }

  /* ---------- 복사하기 ---------- */

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  var copyTimer = null;
  function copied(ok) {
    if (!ok) {
      copyStatus.textContent = '복사가 안 됐어요. 신청 내용을 길게 눌러 직접 복사해 주세요.';
      return;
    }
    copyLabel.textContent = '복사했어요';
    copyStatus.textContent = '복사했어요. ' + SMS_DISPLAY + '으로 문자나 카카오톡으로 보내 주세요.';
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(function () {
      copyLabel.textContent = '신청 내용 복사하기';
      copyStatus.textContent = '';
    }, 4000);
  }

  copyBtn.addEventListener('click', function () {
    var msg = state.message;
    if (!msg) { return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).then(
        function () { copied(true); },
        function () { copied(fallbackCopy(msg)); }
      );
    } else {
      copied(fallbackCopy(msg));
    }
  });

  /* ---------- 접수 전송 (LEAD_ENDPOINT 가 채워졌을 때만) ---------- */

  function submitLead(payload) {
    return fetch(LEAD_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); });
  }

  function setBusy(on) {
    if (on) {
      submitBtn.setAttribute('aria-busy', 'true');
      submitBtn.disabled = true;
      submitLabel.textContent = '접수하고 있어요…';
    } else {
      submitBtn.removeAttribute('aria-busy');
      submitBtn.disabled = false;
      submitLabel.textContent = '무료 진단 받기';
    }
  }

  /* ---------- 제출 ---------- */

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearAllErrors();

    var res = validate();
    if (res.errors.length) {
      res.errors.forEach(function (pair) { showError(pair[0], pair[1]); });
      var first = inputEl(res.errors[0][0]);
      if (first) {
        first.focus();
        if (first.type === 'checkbox') {
          var row = first.closest('.consent');
          if (row) { row.scrollIntoView({ block: 'center' }); }
        }
      }
      return;
    }

    var honeypot = $('#f-website');
    var isBot = honeypot && honeypot.value;

    /* LEAD_ENDPOINT 가 없으면 네트워크 요청 없이 「신청 내용 확인」 화면으로 */
    if (!LEAD_ENDPOINT || isBot) {
      renderResult(res.data, res.noSite, { mode: 'manual' });
      return;
    }

    setBusy(true);
    submitLead({
      shop: res.data.shop,
      region: res.data.region,
      url: res.data.url,
      noSite: res.noSite,
      contact: res.data.contact,
      consent: true,
      source: 'free-check-v2',
      website: ''
    }).then(function (out) {
      if (!out || !out.ok) {
        throw new Error((out && (out.message || out.error)) || '접수에 실패했어요. 잠시 뒤 다시 시도해 주세요.');
      }
      renderResult(res.data, res.noSite, { mode: 'sent', receipt: out.receipt || '' });
    }).catch(function (err) {
      var f = $('#err-form');
      f.textContent = '접수하지 못했어요. 전화(' + SMS_DISPLAY + ')로 알려 주세요. (' + err.message + ')';
      f.hidden = false;
    }).then(function () {
      setBusy(false);
    });
  });

  /* 입력하면 그 칸의 오류는 바로 지웁니다. */
  ['shop', 'region', 'url', 'contact'].forEach(function (key) {
    var el = inputEl(key);
    if (!el) { return; }
    el.addEventListener('input', function () { clearError(key); });
  });
  var consentBox = $('#f-consent');
  if (consentBox) {
    consentBox.addEventListener('change', function () { clearError('consent'); });
  }

  /* ---------- 다시 입력하기 · 다른 가게 진단하기 ---------- */

  $('#back-btn').addEventListener('click', function () {
    showForm(true);
  });

  $('#reset-btn').addEventListener('click', function () {
    form.reset();
    setNoSite(false);
    clearAllErrors();
    hideResultToForm();
    showForm(true);
    var shop = $('#f-shop');
    if (shop) { shop.focus({ preventScroll: true }); }
  });

  function hideResultToForm() {
    copyLabel.textContent = '신청 내용 복사하기';
    copyStatus.textContent = '';
  }

  /* 처음 상태 */
  setNoSite(false);
})();

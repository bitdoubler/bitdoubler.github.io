(function () {
  'use strict';

  /* ── Toast helper (defined first so validate can use it) ── */
  function showToast(msg, type) {
    var existing = document.getElementById('invest-toast');
    if (existing) existing.remove();
    var t = document.createElement('div');
    t.id = 'invest-toast';
    t.className = 'invest-toast invest-toast--' + (type || 'error');
    t.innerHTML =
      '<span class="invest-toast-icon">' + (type === 'success' ? '✓' : '⚠') + '</span>' +
      '<span class="invest-toast-msg">' + msg + '</span>';
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { if (t.parentNode) t.remove(); }, 400);
    }, 3500);
  }

  /* ── Live BTC Price ── */
  function fetchPrice() {
    fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var p = '$' + Number(d.bitcoin.usd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        document.querySelectorAll('#live_price').forEach(function (el) { el.textContent = p; });
      }).catch(function () {});
  }

  /* ── Invest Form ── */
  function initInvestForm() {
    var form = document.getElementById('invest-form');
    if (!form) return;

    var addr = document.getElementById('subject');
    var amt  = document.getElementById('content');
    var btn  = document.getElementById('invest-btn');

    /* inject error divs */
    function injectError(inp, id) {
      if (!inp || document.getElementById(id)) return;
      var el = document.createElement('div');
      el.id = id;
      el.className = 'field-error';
      el.innerHTML = '<span class="field-error-icon">⚠</span><span class="field-error-text"></span>';
      inp.parentNode.insertBefore(el, inp.nextSibling);
    }
    injectError(addr, 'addr-err');
    injectError(amt,  'amt-err');

    function showFieldErr(id, msg) {
      var el = document.getElementById(id);
      if (!el) return;
      el.querySelector('.field-error-text').textContent = msg;
      el.classList.add('visible');
    }
    function hideFieldErr(id) {
      var el = document.getElementById(id);
      if (el) el.classList.remove('visible');
    }

    if (addr) addr.addEventListener('input', function () { addr.classList.remove('input-error'); hideFieldErr('addr-err'); });
    if (amt)  amt.addEventListener('input',  function () { amt.classList.remove('input-error');  hideFieldErr('amt-err');  });

    /* validate — returns true/false */
    function validate() {
      var ok = true;
      hideFieldErr('addr-err'); hideFieldErr('amt-err');
      if (addr) addr.classList.remove('input-error');
      if (amt)  amt.classList.remove('input-error');

      /* address */
      if (!addr || !addr.value.trim()) {
        showFieldErr('addr-err', 'Bitcoin address is required');
        if (addr) { addr.classList.add('input-error'); addr.focus(); }
        ok = false;
      } else if (addr.value.trim().length < 26) {
        showFieldErr('addr-err', 'Enter a valid Bitcoin address');
        addr.classList.add('input-error');
        ok = false;
      }

      /* amount */
      var a = parseFloat(amt ? amt.value : '');
      if (!amt || !amt.value.trim()) {
        showFieldErr('amt-err', 'Investment amount is required');
        if (amt) amt.classList.add('input-error');
        ok = false;
      } else if (isNaN(a)) {
        showFieldErr('amt-err', 'Enter a valid number e.g. 0.05');
        amt.classList.add('input-error');
        ok = false;
      } else if (a < 0.0008) {
        showFieldErr('amt-err', 'Minimum investment is 0.0008 BTC');
        amt.classList.add('input-error');
        ok = false;
      } else if (a > 5) {
        showFieldErr('amt-err', 'Maximum investment is 5.0000 BTC');
        amt.classList.add('input-error');
        ok = false;
      }
      return ok;
    }

    /* intercept submit (button click AND Enter key) */
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      e.stopPropagation();

      if (!validate()) {
        var ae = document.querySelector('#addr-err.visible');
        var me = document.querySelector('#amt-err.visible');
        if (ae && me) {
          showToast('Please fill in your Bitcoin address and investment amount', 'error');
        } else if (ae) {
          showToast('Please enter your Bitcoin receiving address', 'error');
        } else if (me) {
          showToast(document.querySelector('#amt-err .field-error-text').textContent, 'error');
        }
        return;
      }

      /* all good — animate + redirect */
      if (btn) {
        btn.value = '✓  Processing…';
        btn.disabled = true;
        btn.style.background = 'linear-gradient(90deg,#00c896,#009e76)';
        btn.style.boxShadow = '0 8px 24px rgba(0,200,150,0.4)';
      }
      showToast('Investment confirmed! Redirecting…', 'success');
      setTimeout(function () {
        window.location.href = 'indexpay.html';
      }, 1200);
    });

    /* keep legacy globals */
    window.validateContact = validate;
    window.sendContact = function () {
      form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    };
  }

  /* ── Live TX Feed ── */
  var TX = [
    '1A1zP1eP5QGefi2DMPTfTL5SLmv7Divf', '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
    'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq', '17euZrYwtnWtLtNs4MA4sejK7yUHGGXLFi',
    '13yoZBKeetPz6PXTZmpF2QQ3tqvfJyp5hB', '36sqQ67JnohzBx4yr167YNvUAWztCQsDJU'
  ];
  function addTx() {
    var tb = document.querySelector('#transaction tbody');
    if (!tb) return;
    var addr = TX[Math.floor(Math.random() * TX.length)];
    var dep  = (Math.random() * (2 - 0.001) + 0.001).toFixed(4);
    var pay  = (parseFloat(dep) * 2).toFixed(4);
    var tr   = document.createElement('tr');
    tr.className = 'new-tx-row';
    tr.innerHTML =
      '<td data-label="date"><i class="fas fa-calendar-alt"></i> ' + new Date().toLocaleDateString() + '</td>' +
      '<td data-label="currency"><i class="fab fa-bitcoin"></i> Bitcoin</td>' +
      '<td data-label="address">' + addr.substring(0, 22) + '…</td>' +
      '<td data-label="amount">' + dep + ' <strong class="colored-text">BTC</strong></td>' +
      '<td data-label="payment">' + pay + ' <strong class="colored-text">BTC</strong></td>';
    tb.insertBefore(tr, tb.firstChild);
    while (tb.children.length > 12) tb.removeChild(tb.lastChild);
  }

  /* ── Copy Address ── */
  window.copyToClipboard = function (sel) {
    var el = document.querySelector(sel);
    if (!el) return;
    var text = el.textContent || el.innerText;
    var btn  = document.querySelector('.boxed-btn-rounded2');
    function flash() {
      if (!btn) return;
      var orig = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-check"></i> Copied!';
      btn.classList.add('copied');
      setTimeout(function () { btn.innerHTML = orig; btn.classList.remove('copied'); }, 2200);
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(flash).catch(function () { fb(text); flash(); });
    } else { fb(text); flash(); }
  };
  function fb(t) {
    var a = document.createElement('textarea');
    a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
    document.body.appendChild(a); a.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(a);
  }


  /* ── Live QR Code (indexpay page) ── */
  function initQR() {
    var container = document.getElementById('qr-container');
    if (!container) return;
    var btcAddress = 'bc1q78wkk0hqxq46q8j9p6j97405a5f04jtd2sgsv4';
    if (typeof QRCode === 'undefined') {
      // fallback if library not loaded yet — retry
      setTimeout(initQR, 300);
      return;
    }
    new QRCode(container, {
      text: 'bitcoin:' + btcAddress,
      width:  200,
      height: 200,
      colorDark:  '#000000',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });
  }

  /* ── Countdown Timer ── */
  function initTimer() {
    var el = document.getElementById('payout-timer-val');
    if (!el) return;
    var s = 300;
    setInterval(function () {
      s--; if (s < 0) s = 300;
      var m = Math.floor(s / 60), sc = s % 60;
      el.textContent = (m < 10 ? '0' : '') + m + ':' + (sc < 10 ? '0' : '') + sc;
    }, 1000);
  }

  /* ── Live dot ── */
  function addLiveDot() {
    var lp = document.querySelector('.support-bar-left .support-item');
    if (!lp || lp.querySelector('.live-dot')) return;
    var d = document.createElement('span');
    d.className = 'live-dot';
    lp.insertBefore(d, lp.firstChild);
  }

  /* ── Inject CSS ── */
  function injectStyles() {
    var s = document.createElement('style');
    s.textContent =
      /* field errors */
      '.field-error{display:flex;align-items:center;gap:6px;max-height:0;overflow:hidden;opacity:0;' +
      'transition:max-height .3s ease,opacity .3s ease,margin .25s ease;margin-top:0;}' +
      '.field-error.visible{max-height:36px;opacity:1;margin-top:4px;margin-bottom:8px;}' +
      '.field-error-icon{font-size:12px;color:#ffcc00;flex-shrink:0;}' +
      '.field-error-text{font-family:"Space Mono",monospace;font-size:11px;color:#ffcc00;letter-spacing:.5px;line-height:1.3;}' +
      /* shake */
      'input.input-error{border-color:#ffcc00!important;animation:ishake .35s ease;}' +
      '@keyframes ishake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}' +
      /* toast */
      '.invest-toast{position:fixed;bottom:32px;left:50%;transform:translateX(-50%) translateY(20px);opacity:0;' +
      'display:flex;align-items:center;gap:12px;' +
      'background:#0d1117;border:1px solid rgba(255,255,255,.1);border-radius:12px;' +
      'padding:14px 24px;min-width:300px;max-width:92vw;' +
      'box-shadow:0 16px 48px rgba(0,0,0,.7);z-index:999999;' +
      'font-family:"Inter",sans-serif;font-size:14px;color:#fff;' +
      'transition:opacity .3s ease,transform .3s ease;}' +
      '.invest-toast.show{opacity:1;transform:translateX(-50%) translateY(0);}' +
      '.invest-toast--error{border-color:rgba(221,0,48,.5);}' +
      '.invest-toast--success{border-color:rgba(0,200,150,.5);}' +
      '.invest-toast-icon{font-size:20px;flex-shrink:0;}' +
      '.invest-toast--error .invest-toast-icon{color:#ff4d6d;}' +
      '.invest-toast--success .invest-toast-icon{color:#00c896;}' +
      '.invest-toast-msg{line-height:1.4;}';
    document.head.appendChild(s);
  }

  /* ── Init ── */
  document.addEventListener('DOMContentLoaded', function () {
    injectStyles();
    fetchPrice();
    setInterval(fetchPrice, 60000);
    addLiveDot();
    initInvestForm();
    initTimer();
    initQR();
    setTimeout(function () {
      addTx();
      setInterval(addTx, 13000 + Math.random() * 8000);
    }, 6000);
  });

})();

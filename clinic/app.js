/* عيادة سما — واجهة الحجز */
(function () {
  'use strict';

  var header = document.getElementById('siteHeader');
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');

  /* ---------- header ---------- */
  var onScroll = function () {
    header.classList.toggle('is-stuck', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A' && nav.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- booking ---------- */
  var form = document.getElementById('bookingForm');
  var confirmBox = document.getElementById('confirm');
  var bookingCard = document.getElementById('bookingCard');
  var daysEl = document.getElementById('days');
  var slotsEl = document.getElementById('slots');
  var slotsEmpty = document.getElementById('slotsEmpty');
  var summaryEl = document.getElementById('summary');
  var confirmList = document.getElementById('confirmList');
  var waBtn = document.getElementById('waBtn');
  var submitBtn = document.getElementById('submitBtn');

  var state = { step: 1, day: null, time: null };
  var DAYS = 14;

  var fmtDay = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long' });
  var fmtMonth = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long' });
  var fmtFull = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* deterministic "already booked" pattern so the calendar looks real but stable */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) / 4294967295;
  }

  function slotsFor(date) {
    var list = [];
    var isFriday = date.getDay() === 5;
    var startH = isFriday ? 16 : 9;
    var endH = isFriday ? 22 : 21;
    var now = new Date();
    var sameDay = iso(date) === iso(now);
    for (var h = startH; h < endH; h++) {
      [0, 30].forEach(function (m) {
        var label = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
        var taken = hash(iso(date) + '|' + label) < 0.42;
        var past = sameDay && (h < now.getHours() || (h === now.getHours() && m <= now.getMinutes() + 30));
        list.push({ label: label, disabled: taken || past });
      });
    }
    return list;
  }

  function buildDays() {
    daysEl.innerHTML = '';
    var today = new Date();
    for (var i = 0; i < DAYS; i++) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'day';
      b.setAttribute('aria-pressed', 'false');
      b.dataset.iso = iso(d);
      var wd = i === 0 ? 'اليوم' : i === 1 ? 'غداً' : fmtDay.format(d);
      b.innerHTML = '<small>' + wd + '</small><strong>' + d.getDate() + '</strong><em>' + new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { month: 'long' }).format(d) + '</em>';
      b.addEventListener('click', function () { pickDay(this); });
      daysEl.appendChild(b);
    }
  }

  function pickDay(btn) {
    Array.prototype.forEach.call(daysEl.children, function (c) { c.setAttribute('aria-pressed', 'false'); });
    btn.setAttribute('aria-pressed', 'true');
    state.day = btn.dataset.iso;
    state.time = null;
    renderSlots();
  }

  function renderSlots() {
    slotsEl.innerHTML = '';
    if (!state.day) return;
    var parts = state.day.split('-');
    var date = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    var list = slotsFor(date);
    var available = 0;
    list.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot';
      b.textContent = s.label;
      b.setAttribute('aria-pressed', 'false');
      b.disabled = s.disabled;
      if (!s.disabled) {
        available++;
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(slotsEl.children, function (c) { c.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          state.time = s.label;
        });
      }
      slotsEl.appendChild(b);
    });
    slotsEmpty.hidden = available > 0;
  }

  function selectedService() {
    var el = form.querySelector('input[name="service"]:checked');
    return { name: el.value, price: +el.dataset.price, dur: +el.dataset.dur };
  }

  function gotoStep(n) {
    if (n === 2 && !state.day) {
      var first = daysEl.querySelector('.day');
      if (first) pickDay(first);
    }
    if (n === 3) {
      if (!state.time) {
        var free = slotsEl.querySelector('.slot:not([disabled])');
        if (free) { free.click(); }
      }
      buildSummary();
    }
    state.step = n;
    Array.prototype.forEach.call(form.querySelectorAll('.bpanel'), function (p) {
      p.classList.toggle('is-active', +p.dataset.panel === n);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.bstep'), function (b) {
      var s = +b.dataset.step;
      b.classList.toggle('is-active', s === n);
      b.classList.toggle('is-done', s < n);
      b.setAttribute('aria-selected', s === n ? 'true' : 'false');
    });
    var panel = form.querySelector('.bpanel[data-panel="' + n + '"]');
    if (panel) {
      var focusable = panel.querySelector('input, button');
      if (focusable && n === 3) document.getElementById('fname').focus({ preventScroll: true });
    }
  }

  function buildSummary() {
    var svc = selectedService();
    var d = state.day ? fmtFull.format(new Date(state.day + 'T12:00:00')) : '—';
    summaryEl.innerHTML =
      '<div><span>الخدمة</span><span>' + svc.name + '</span></div>' +
      '<div><span>المدة</span><span>' + svc.dur + ' دقيقة</span></div>' +
      '<div><span>الموعد</span><span>' + d + ' — ' + (state.time || '—') + '</span></div>' +
      '<div><span>التكلفة التقديرية</span><span>' + (svc.price ? svc.price.toLocaleString('en-US') + ' ر.س' : 'مجاناً') + '</span></div>';
  }

  document.querySelectorAll('[data-next]').forEach(function (b) {
    b.addEventListener('click', function () { gotoStep(+b.dataset.next); });
  });
  document.querySelectorAll('[data-prev]').forEach(function (b) {
    b.addEventListener('click', function () { gotoStep(+b.dataset.prev); });
  });
  document.querySelectorAll('.bstep').forEach(function (b) {
    b.addEventListener('click', function () { gotoStep(+b.dataset.step); });
  });
  form.querySelectorAll('input[name="service"]').forEach(function (r) {
    r.addEventListener('change', function () { if (state.step === 3) buildSummary(); });
  });

  /* ---------- validation + submit ---------- */
  function setError(field, on) {
    var wrap = field.closest('.field');
    wrap.classList.toggle('has-error', on);
    field.setAttribute('aria-invalid', on ? 'true' : 'false');
    var err = wrap.querySelector('.err');
    if (err) err.hidden = !on;
  }

  function validPhone(v) {
    var digits = v.replace(/[^\d+]/g, '');
    return /^(?:\+966|00966|0)?5\d{8}$/.test(digits) || /^(?:\+966|00966|0)?(1[1-7])\d{7}$/.test(digits);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('fname');
    var phone = document.getElementById('fphone');
    var ok = true;

    if (name.value.trim().length < 3) { setError(name, true); ok = false; } else { setError(name, false); }
    if (!validPhone(phone.value.trim())) { setError(phone, true); ok = false; } else { setError(phone, false); }
    if (!ok) { (document.querySelector('.field.has-error input') || name).focus(); return; }

    submitBtn.disabled = true;
    submitBtn.textContent = 'جارٍ التأكيد…';

    setTimeout(function () {
      var svc = selectedService();
      var ref = 'SMA-' + Math.floor(1000 + Math.random() * 8999);
      var d = fmtFull.format(new Date(state.day + 'T12:00:00'));
      var rows = [
        ['رقم الحجز', ref],
        ['الاسم', name.value.trim()],
        ['الجوال', phone.value.trim()],
        ['الخدمة', svc.name],
        ['الموعد', d + ' — ' + state.time],
        ['الفرع', 'الملقا — طريق الأمير محمد بن سلمان']
      ];
      confirmList.innerHTML = rows.map(function (r) {
        return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
      }).join('');

      var msg = 'تأكيد حجز — عيادة سما%0A' +
        'رقم الحجز: ' + ref + '%0A' +
        'الاسم: ' + encodeURIComponent(name.value.trim()) + '%0A' +
        'الخدمة: ' + encodeURIComponent(svc.name) + '%0A' +
        'الموعد: ' + encodeURIComponent(d + ' — ' + state.time);
      waBtn.href = 'https://wa.me/966500000000?text=' + msg;

      form.hidden = true;
      document.querySelector('.booking-steps').hidden = true;
      confirmBox.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'تأكيد الحجز';
      bookingCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 650);
  });

  document.getElementById('newBooking').addEventListener('click', function () {
    confirmBox.hidden = true;
    form.hidden = false;
    document.querySelector('.booking-steps').hidden = false;
    state.time = null;
    form.reset();
    gotoStep(1);
  });

  /* ---------- init ---------- */
  buildDays();
  var todayBtn = daysEl.querySelector('.day');
  if (todayBtn) pickDay(todayBtn);
})();

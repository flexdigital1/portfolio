(function () {
  'use strict';

  var header = document.getElementById('siteHeader');
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');

  var onScroll = function () { header.classList.toggle('is-stuck', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      nav.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.menu-list'));
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('is-active');
      tab.setAttribute('aria-selected', 'true');
      panels.forEach(function (p) { p.classList.toggle('is-active', p.dataset.panel === tab.dataset.cat); });
    });
  });

  var form = document.getElementById('reserveForm');
  var done = document.getElementById('reserveDone');
  var doneList = document.getElementById('doneList');
  var waLink = document.getElementById('waReserve');
  var btn = document.getElementById('reserveBtn');
  var dateInput = document.getElementById('rdate');

  var fmt = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });

  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  var today = new Date();
  var max = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30);
  dateInput.min = iso(today);
  dateInput.max = iso(max);
  dateInput.value = iso(today);

  function setError(field, on) {
    var wrap = field.closest('.field');
    wrap.classList.toggle('has-error', on);
    field.setAttribute('aria-invalid', on ? 'true' : 'false');
    var err = wrap.querySelector('.err');
    if (err) err.hidden = !on;
  }

  function validPhone(v) {
    var d = v.replace(/[^\d+]/g, '');
    return /^(?:\+966|00966|0)?5\d{8}$/.test(d);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var date = dateInput;
    var time = document.getElementById('rtime');
    var party = document.getElementById('rparty');
    var name = document.getElementById('rname');
    var phone = document.getElementById('rphone');
    var ok = true;

    if (!date.value || date.value < iso(today)) { setError(date, true); ok = false; } else setError(date, false);
    if (!time.value) { setError(time, true); ok = false; } else setError(time, false);
    if (!party.value) { setError(party, true); ok = false; } else setError(party, false);
    if (name.value.trim().length < 3) { setError(name, true); ok = false; } else setError(name, false);
    if (!validPhone(phone.value.trim())) { setError(phone, true); ok = false; } else setError(phone, false);
    if (!ok) { (document.querySelector('.field.has-error input, .field.has-error select') || name).focus(); return; }

    btn.disabled = true;
    btn.textContent = 'جارٍ الإرسال…';

    setTimeout(function () {
      var ref = 'HTB-' + Math.floor(1000 + Math.random() * 8999);
      var dayText = fmt.format(new Date(date.value + 'T12:00:00'));
      var note = document.getElementById('rnote').value.trim();
      var rows = [
        ['رقم الطلب', ref],
        ['التاريخ', dayText],
        ['الوقت', time.value],
        ['عدد الأشخاص', party.value],
        ['الاسم', name.value.trim()]
      ];
      if (note) rows.push(['طلب خاص', note]);
      doneList.innerHTML = rows.map(function (r) {
        return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
      }).join('');

      waLink.href = 'https://wa.me/966500000000?text=' + encodeURIComponent(
        'حجز طاولة — دار الحطب\nرقم الطلب: ' + ref + '\nالاسم: ' + name.value.trim() +
        '\nالتاريخ: ' + dayText + '\nالوقت: ' + time.value + '\nعدد الأشخاص: ' + party.value +
        (note ? '\nملاحظة: ' + note : '')
      );

      form.hidden = true;
      done.hidden = false;
      btn.disabled = false;
      btn.textContent = 'تأكيد طلب الحجز';
      document.getElementById('reserveCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 700);
  });

  document.getElementById('newReserve').addEventListener('click', function () {
    done.hidden = true;
    form.hidden = false;
    form.reset();
    dateInput.value = iso(today);
  });
})();

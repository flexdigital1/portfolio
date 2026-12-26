/* ديو أكسسوارز — سكربت الصفحة */

/* رقم واتساب المحل: يُكتب هنا بالصيغة الدولية بلا علامة زائد، مثال 201234567890.
   اتركه فارغًا وستفتح الرسالة على واتساب ليختار المستخدم محادثة المحل بنفسه. */
const WHATSAPP_NUMBER = "";

(function () {
  // ظهور تدريجي للعناصر عند التمرير
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }
  // شبكة أمان: لا يبقى أي عنصر مخفيًا إذا لم يعمل المراقب
  setTimeout(function () {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }, 2500);

  // نموذج الطلب
  var form = document.getElementById('order-form');
  if (!form) return;

  var chips = form.querySelectorAll('.chip');
  var note = document.getElementById('order-note');
  var chosen = '';

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var already = chip.getAttribute('aria-pressed') === 'true';
      chips.forEach(function (other) { other.setAttribute('aria-pressed', 'false'); });
      chip.setAttribute('aria-pressed', already ? 'false' : 'true');
      chosen = already ? '' : chip.getAttribute('data-cat');
    });
  });

  function buildText() {
    var detail = (note && note.value ? note.value : '').trim();
    var lines = ['السلام عليكم،'];
    if (detail) lines.push(detail);
    if (chosen) lines.push('القسم: ' + chosen);
    if (!detail && !chosen) lines.push('أرغب في الاستفسار عن المتوفر عندكم.');
    return lines.join('\n');
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var text = encodeURIComponent(buildText());
    var url = WHATSAPP_NUMBER
      ? 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + text
      : 'https://api.whatsapp.com/send?text=' + text;
    window.open(url, '_blank', 'noopener');
  });
})();

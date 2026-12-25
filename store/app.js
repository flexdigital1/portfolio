(function () {
  'use strict';

  var FREE_SHIP = 300;
  var STORE_KEY = 'rawaa_cart_v1';

  var products = {};
  Array.prototype.forEach.call(document.querySelectorAll('.product'), function (el) {
    products[el.dataset.id] = {
      id: el.dataset.id,
      name: el.dataset.name,
      price: +el.dataset.price,
      img: el.dataset.img,
      sizes: el.dataset.sizes.split(','),
      desc: el.dataset.desc,
      cat: el.dataset.cat
    };
  });

  /* ---------- cart state ---------- */
  var cart = [];
  try {
    var saved = localStorage.getItem(STORE_KEY);
    if (saved) cart = JSON.parse(saved) || [];
  } catch (e) { cart = []; }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  var cartBody = document.getElementById('cartBody');
  var cartFoot = document.getElementById('cartFoot');
  var cartCount = document.getElementById('cartCount');
  var cartTotal = document.getElementById('cartTotal');
  var shipFill = document.getElementById('shipFill');
  var shipMsg = document.getElementById('shipMsg');
  var checkoutBtn = document.getElementById('checkoutBtn');
  var mobileBar = document.getElementById('mobileBar');
  var mobileTotal = document.getElementById('mobileTotal');

  function money(n) { return n.toLocaleString('en-US'); }

  function total() { return cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0); }
  function count() { return cart.reduce(function (s, i) { return s + i.qty; }, 0); }

  function render() {
    var t = total(), c = count();
    cartCount.textContent = c;
    cartCount.hidden = c === 0;
    cartTotal.textContent = money(t) + ' ر.س';
    mobileTotal.textContent = money(t) + ' ر.س';
    mobileBar.hidden = c === 0;
    document.body.classList.toggle('has-cart', c > 0);

    if (!cart.length) {
      cartFoot.hidden = true;
      cartBody.innerHTML = '<div class="cart-empty"><p>سلتك فاضية.</p>' +
        '<a class="btn btn-ghost" href="#new" id="emptyBrowse">تسوّقي المجموعة</a></div>';
      var b = document.getElementById('emptyBrowse');
      if (b) b.addEventListener('click', function (e) { e.preventDefault(); closeCart(); document.getElementById('new').scrollIntoView({ behavior: 'smooth' }); });
      return;
    }

    cartFoot.hidden = false;
    cartBody.innerHTML = cart.map(function (item, i) {
      return '<div class="cart-item">' +
        '<img src="' + item.img + '" alt="' + item.name + '" width="64" height="80">' +
        '<div><h3>' + item.name + '</h3>' +
        '<p class="ci-meta">المقاس: ' + item.size + '</p>' +
        '<div class="qty"><button data-q="-1" data-i="' + i + '" aria-label="تقليل الكمية">−</button>' +
        '<span>' + item.qty + '</span>' +
        '<button data-q="1" data-i="' + i + '" aria-label="زيادة الكمية">+</button></div></div>' +
        '<div class="ci-right"><span class="ci-price">' + money(item.price * item.qty) + ' ر.س</span>' +
        '<button class="ci-remove" data-rm="' + i + '">إزالة</button></div>' +
        '</div>';
    }).join('');

    var remain = Math.max(0, FREE_SHIP - t);
    shipFill.style.width = Math.min(100, (t / FREE_SHIP) * 100) + '%';
    shipMsg.textContent = remain > 0
      ? 'باقي ' + money(remain) + ' ر.س على الشحن المجاني'
      : 'شحن مجاني مؤكد لطلبك';

    var lines = cart.map(function (i) {
      return '• ' + i.name + ' — مقاس ' + i.size + ' × ' + i.qty + ' = ' + money(i.price * i.qty) + ' ر.س';
    }).join('\n');
    checkoutBtn.href = 'https://wa.me/966551234567?text=' + encodeURIComponent(
      'طلب جديد — رَواء\n' + lines + '\n\nالمجموع: ' + money(t) + ' ر.س\n\n' +
      'الاسم:\nالمدينة:\nالعنوان:'
    );
  }

  function addToCart(id, size) {
    var p = products[id];
    if (!p) return;
    var existing = cart.filter(function (i) { return i.id === id && i.size === size; })[0];
    if (existing) existing.qty += 1;
    else cart.push({ id: id, name: p.name, price: p.price, img: p.img, size: size, qty: 1 });
    save(); render();
  }

  cartBody.addEventListener('click', function (e) {
    var q = e.target.closest('[data-q]');
    var rm = e.target.closest('[data-rm]');
    if (q) {
      var i = +q.dataset.i;
      cart[i].qty += +q.dataset.q;
      if (cart[i].qty <= 0) cart.splice(i, 1);
      save(); render();
    } else if (rm) {
      cart.splice(+rm.dataset.rm, 1);
      save(); render();
    }
  });

  /* ---------- drawer ---------- */
  var drawer = document.getElementById('cartDrawer');
  var scrim = document.getElementById('scrim');

  function openCart() {
    drawer.hidden = false; scrim.hidden = false; document.body.classList.add('no-scroll');
    document.getElementById('cartClose').focus();
  }
  function closeCart() {
    drawer.hidden = true; scrim.hidden = true; document.body.classList.remove('no-scroll');
  }
  document.getElementById('cartBtn').addEventListener('click', openCart);
  document.getElementById('cartClose').addEventListener('click', closeCart);
  scrim.addEventListener('click', closeCart);
  document.getElementById('mobileCart').addEventListener('click', openCart);

  /* ---------- product sheet ---------- */
  var sheet = document.getElementById('productSheet');
  var sheetScrim = document.getElementById('sheetScrim');
  var current = null, currentSize = null;

  function openSheet(id) {
    var p = products[id];
    if (!p) return;
    current = p;
    currentSize = p.sizes[0];
    document.getElementById('sheetImg').src = p.img;
    document.getElementById('sheetImg').alt = p.name;
    document.getElementById('sheetName').textContent = p.name;
    document.getElementById('sheetPrice').innerHTML = money(p.price) + ' <span style="font-size:.8rem;color:#7C8B84">ر.س</span>';
    document.getElementById('sheetDesc').textContent = p.desc;
    document.getElementById('sheetSizes').innerHTML = p.sizes.map(function (s, idx) {
      return '<button class="size" data-size="' + s + '" aria-pressed="' + (idx === 0 ? 'true' : 'false') + '">' + s + '</button>';
    }).join('');
    sheet.hidden = false; sheetScrim.hidden = false; document.body.classList.add('no-scroll');
    document.getElementById('sheetClose').focus();
  }
  function closeSheet() {
    sheet.hidden = true; sheetScrim.hidden = true; document.body.classList.remove('no-scroll');
  }

  document.getElementById('productGrid').addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      e.stopPropagation();
      var p = products[add.dataset.add];
      addToCart(p.id, p.sizes[0]);
      add.textContent = '✓';
      setTimeout(function () { add.textContent = '+'; }, 900);
      return;
    }
    var media = e.target.closest('.product-media');
    if (media) {
      var art = media.closest('.product');
      openSheet(art.dataset.id);
    }
  });

  document.getElementById('sheetSizes').addEventListener('click', function (e) {
    var b = e.target.closest('.size');
    if (!b) return;
    Array.prototype.forEach.call(this.children, function (c) { c.setAttribute('aria-pressed', 'false'); });
    b.setAttribute('aria-pressed', 'true');
    currentSize = b.dataset.size;
  });

  document.getElementById('sheetAdd').addEventListener('click', function () {
    if (!current) return;
    addToCart(current.id, currentSize);
    closeSheet();
    openCart();
  });
  document.getElementById('sheetClose').addEventListener('click', closeSheet);
  sheetScrim.addEventListener('click', closeSheet);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!sheet.hidden) closeSheet(); else if (!drawer.hidden) closeCart(); }
  });

  /* ---------- filters ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  function filter(cat) {
    chips.forEach(function (c) { c.classList.toggle('is-active', c.dataset.filter === cat); });
    Array.prototype.forEach.call(document.querySelectorAll('.product'), function (p) {
      p.classList.toggle('is-hidden', cat !== 'all' && p.dataset.cat !== cat);
    });
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { filter(c.dataset.filter); }); });

  document.querySelectorAll('[data-jump]').forEach(function (a) {
    a.addEventListener('click', function () { filter(a.dataset.jump); });
  });

  /* ---------- header + mobile nav ---------- */
  var header = document.getElementById('siteHeader');
  var menuBtn = document.getElementById('menuBtn');
  var nav = document.getElementById('nav');
  var onScroll = function () { header.classList.toggle('is-stuck', window.scrollY > 6); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      nav.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  render();
})();

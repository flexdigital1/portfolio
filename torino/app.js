(function () {
  'use strict';

  var STORE_KEY = 'torino_cart_v1';
  var WA = '201000000000';

  var products = {};
  Array.prototype.forEach.call(document.querySelectorAll('.product'), function (el) {
    products[el.dataset.id] = {
      id: el.dataset.id,
      name: el.dataset.name,
      price: +el.dataset.price,
      img: el.dataset.img,
      sizes: el.dataset.sizes.split(',')
    };
  });

  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch (e) { cart = []; }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) {} }

  var cartBody = document.getElementById('cartBody');
  var cartFoot = document.getElementById('cartFoot');
  var cartCount = document.getElementById('cartCount');
  var cartTotal = document.getElementById('cartTotal');
  var checkoutBtn = document.getElementById('checkoutBtn');
  var mobileBar = document.getElementById('mobileBar');
  var mobileTotal = document.getElementById('mobileTotal');
  var drawer = document.getElementById('cartDrawer');
  var scrim = document.getElementById('scrim');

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

    if (!cart.length) {
      cartFoot.hidden = true;
      cartBody.innerHTML = '<div class="cart-empty"><p>سلتك فاضية.</p>' +
        '<a class="btn btn-ghost" href="index.html#kits">تسوّق المجموعة</a></div>';
      return;
    }

    cartFoot.hidden = false;
    cartBody.innerHTML = cart.map(function (item, i) {
      return '<div class="cart-item">' +
        '<img src="' + item.img + '" alt="' + item.name + '" width="58" height="72">' +
        '<div><h3>' + item.name + '</h3><p class="ci-meta">المقاس: ' + item.size + '</p>' +
        '<div class="qty"><button data-q="-1" data-i="' + i + '" aria-label="تقليل الكمية">−</button>' +
        '<span>' + item.qty + '</span>' +
        '<button data-q="1" data-i="' + i + '" aria-label="زيادة الكمية">+</button></div></div>' +
        '<div class="ci-right"><span class="ci-price">' + money(item.price * item.qty) + ' ر.س</span>' +
        '<button class="ci-remove" data-rm="' + i + '">إزالة</button></div></div>';
    }).join('');

    var lines = cart.map(function (i) {
      return '• ' + i.name + ' — مقاس ' + i.size + ' × ' + i.qty + ' = ' + money(i.price * i.qty) + ' ر.س';
    }).join('\n');
    checkoutBtn.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(
      'طلب جديد — تورينو ستور\n' + lines + '\n\nالمجموع: ' + money(t) + ' ر.س\n\nالاسم:\nالمدينة:\nالعنوان:'
    );
  }

  function addToCart(id, size) {
    var p = products[id];
    if (!p) return false;
    var existing = cart.filter(function (i) { return i.id === id && i.size === size; })[0];
    if (existing) existing.qty += 1;
    else cart.push({ id: id, name: p.name, price: p.price, img: p.img, size: size, qty: 1 });
    save(); render();
    return true;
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
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) closeCart(); });

  /* add buttons on grid + related products */
  var grid = document.getElementById('productGrid') || document.body;
  grid.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (!add) return;
    e.preventDefault();
    var p = products[add.dataset.add];
    if (!p) return;
    addToCart(p.id, p.sizes[0]);
    add.textContent = '✓';
    setTimeout(function () { add.textContent = '+'; }, 900);
  });

  /* filters (home only) */
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  function filter(cat) {
    chips.forEach(function (c) { c.classList.toggle('is-active', c.dataset.filter === cat); });
    Array.prototype.forEach.call(document.querySelectorAll('#productGrid .product'), function (p) {
      p.classList.toggle('is-hidden', cat !== 'all' && p.dataset.cat !== cat);
    });
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { filter(c.dataset.filter); }); });
  document.querySelectorAll('[data-jump]').forEach(function (a) {
    a.addEventListener('click', function () { filter(a.dataset.jump); });
  });

  /* product page: size + add + whatsapp */
  var pdpSizes = document.getElementById('pdpSizes');
  var pdpAdd = document.getElementById('pdpAdd');
  var pdpWa = document.getElementById('pdpWa');
  var pdpStock = document.getElementById('pdpStock');
  if (pdpSizes) {
    var chosen = 'M';
    var stock = { S: 4, M: 9, L: 7, XL: 3, XXL: 2 };
    function refreshStock() {
      var n = stock[chosen] || 0;
      pdpStock.innerHTML = n > 2
        ? 'متوفر — يُشحن خلال <span class="num">24</span> ساعة'
        : 'باقي <span class="num">' + n + '</span> قطع في هذا المقاس';
      pdpWa.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(
        'أرغب بطلب: تيشيرت باريس سان جيرمان — مقاس ' + chosen + ' — 249 ر.س'
      );
    }
    pdpSizes.addEventListener('click', function (e) {
      var b = e.target.closest('.size');
      if (!b) return;
      Array.prototype.forEach.call(pdpSizes.children, function (c) { c.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      chosen = b.dataset.size;
      refreshStock();
    });
    refreshStock();

    pdpAdd.addEventListener('click', function () {
      var id = 'psg';
      if (!products[id]) {
        products[id] = { id: id, name: 'تيشيرت باريس سان جيرمان', price: 249, img: 't1.webp', sizes: ['S', 'M', 'L', 'XL', 'XXL'] };
      }
      addToCart(id, chosen);
      openCart();
    });
  }

  /* header + mobile nav */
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

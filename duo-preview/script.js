(function () {
  var cfg = window.DUO_CONFIG || {};

  /* ---------- links from config ---------- */
  function waLink(text) {
    var num = (cfg.whatsapp || "").replace(/[^0-9]/g, "");
    var msg = encodeURIComponent(text || cfg.whatsappMessage || "");
    return num ? "https://wa.me/" + num + "?text=" + msg : "https://wa.me/?text=" + msg;
  }
  var waMain = document.getElementById("wa-main");
  var waFoot = document.getElementById("wa-foot");
  var waBar = document.getElementById("wa-bar");
  if (waMain) waMain.href = waLink();
  if (waFoot) waFoot.href = waLink();
  if (waBar) waBar.href = waLink();

  var mapLink = document.getElementById("map-link");
  if (mapLink) {
    mapLink.href = cfg.mapsUrl
      ? cfg.mapsUrl
      : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(cfg.mapsQuery || "ديو اكسسوارز المحلة الكبرى");
  }
  var call = document.getElementById("call-link");
  if (call) {
    var tel = (cfg.whatsapp || "").replace(/[^0-9]/g, "");
    if (tel) call.href = "tel:+" + tel;
    else call.hidden = true;
  }
  var addr = document.getElementById("addr-line");
  if (addr && cfg.address) addr.textContent = cfg.address;

  /* ---------- image slots: a missing photo shows a quiet placeholder ---------- */
  function watchSlot(slot) {
    var img = slot.querySelector("img");
    if (!img) return;
    function fail() { slot.classList.add("ph"); }
    img.addEventListener("error", fail);
    if (img.complete && img.naturalWidth === 0) fail();
  }
  Array.prototype.forEach.call(document.querySelectorAll(".slot"), watchSlot);

  /* ---------- gallery ---------- */
  var grid = document.getElementById("grid");
  var cards = [];
  if (grid && window.DUO_CATALOG) {
    DUO_CATALOG.forEach(function (item) {
      var card = document.createElement("article");
      card.className = "card" + (item.cat === "makeup" ? " card-wide" : "");
      card.dataset.cat = item.cat;

      var imgWrap = document.createElement("div");
      imgWrap.className = "card-img slot";
      imgWrap.setAttribute("data-ph", item.phLabel || "صورة");

      var fav = document.createElement("button");
      fav.className = "fav";
      fav.setAttribute("aria-label", "أضف للمفضلة");
      fav.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.2-4.4-7.2-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7.2 2.8C19.2 15.6 12 20 12 20Z"/></svg>';

      var img = document.createElement("img");
      img.src = item.img;
      img.alt = item.name;
      img.loading = "lazy";

      imgWrap.appendChild(fav);
      imgWrap.appendChild(img);

      var body = document.createElement("div");
      body.className = "card-body";
      var nm = document.createElement("p");
      nm.className = "card-name";
      nm.textContent = item.name;
      var btn = document.createElement("a");
      btn.className = "btn btn-soft";
      btn.href = waLink(cfg.whatsappMessage);
      btn.textContent = "اطلب على واتساب";
      body.appendChild(nm);
      if (item.price) {
        var pr = document.createElement("p");
        pr.className = "card-price";
        var now = document.createElement("span");
        now.className = "now";
        now.textContent = item.price + " ج.م";
        pr.appendChild(now);
        if (item.was) {
          var was = document.createElement("s");
          was.className = "was";
          was.textContent = item.was + " ج.م";
          pr.appendChild(was);
        }
        body.appendChild(pr);
      }
      body.appendChild(btn);

      card.appendChild(imgWrap);
      card.appendChild(body);
      grid.appendChild(card);
      cards.push(card);
      watchSlot(imgWrap);
    });
  }

  /* ---------- category tiles filter the grid ---------- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-filter-link]"), function (a) {
    a.addEventListener("click", function () {
      var want = a.dataset.filterLink;
      var tab = document.querySelector('.tab[data-filter="' + want + '"]');
      if (tab) tab.click();
    });
  });

  /* ---------- tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var want = tab.dataset.filter;
      tabs.forEach(function (t) { t.classList.toggle("is-on", t === tab); });
      cards.forEach(function (card) {
        card.classList.toggle("is-hidden", !(want === "all" || card.dataset.cat === want));
      });
    });
  });

  /* ---------- favourites ---------- */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".fav");
    if (!btn) return;
    btn.classList.toggle("is-on");
    btn.setAttribute("aria-pressed", btn.classList.contains("is-on"));
  });

  /* ---------- bottom bar state ---------- */
  var bar = Array.prototype.slice.call(document.querySelectorAll(".bb"));
  bar.forEach(function (a) {
    a.addEventListener("click", function () {
      bar.forEach(function (b) { b.classList.toggle("is-on", b === a); });
    });
  });

  /* ---------- reveal ---------- */
  var items = document.querySelectorAll(".card, .cat, .story-inner, .order, .place");
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  Array.prototype.forEach.call(items, function (el, i) {
    el.classList.add("reveal");
    el.style.transitionDelay = (i % 4) * 60 + "ms";
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
  Array.prototype.forEach.call(items, function (el) { io.observe(el); });
})();

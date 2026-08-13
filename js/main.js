/* De Vera's Coffee - site behavior
   Progressive enhancement for nav/reveal; a working order-builder mockup. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Mobile nav ---------- */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("siteNav");
  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    nav.addEventListener("click", function (e) { if (e.target.tagName === "A") closeNav(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeNav(); });
    window.addEventListener("resize", function () { if (window.innerWidth > 960) closeNav(); });
  }

  /* ---------- Scroll reveal (staggered, safety net) ---------- */
  var reveals = document.querySelectorAll(".rv, .uline-anim");
  if (!reduce) {
    document.querySelectorAll(".rv").forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 80 + "ms"; });
  }
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
    setTimeout(function () { reveals.forEach(function (el) { el.classList.add("in"); }); }, 2800);
  }

  /* ================= Order builder ================= */
  var DRINKS = [
    { key: "tres",    name: "Tres Leches Latte", price: 7 },
    { key: "banana",  name: "Banana Bread Latte", price: 7 },
    { key: "sunrise", name: "Riverside Sunrise", price: 7 },
    { key: "olla",    name: "Café de Olla", price: 7 },
    { key: "cold",    name: "Cold Brew", price: 6 }
  ];
  var FOAMS = ["Strawberry", "Coconut", "Banana", "Honey cinnamon", "Extra shot"];
  var MILKS = ["Whole", "Oat"];
  var SLOTS = ["Sat 9 to 10 AM", "Sat 10 to 11 AM", "Sat 11 to 12 PM", "Sat 12 to 2 PM"];

  var state = { qty: {}, milk: "Whole", foams: [], slot: SLOTS[0], status: "building" };
  DRINKS.forEach(function (d) { state.qty[d.key] = 0; });

  var drinkList = document.getElementById("drinkList");
  if (!drinkList) return; // order section not present

  var milkRow = document.getElementById("milkRow");
  var foamRow = document.getElementById("foamRow");
  var slotRow = document.getElementById("slotRow");
  var cartLines = document.getElementById("cartLines");
  var cartMeta = document.getElementById("cartMeta");
  var cartTotal = document.getElementById("cartTotal");
  var placeBtn = document.getElementById("placeBtn");
  var placeArea = document.getElementById("placeArea");
  var placedNote = document.getElementById("placedNote");
  var demoTag = document.getElementById("demoTag");
  var resetBtn = document.getElementById("resetBtn");

  // Build drink rows
  DRINKS.forEach(function (d) {
    var row = document.createElement("div");
    row.className = "drink-row";
    row.innerHTML =
      '<div class="info"><div class="dname"></div><div class="dprice">$' + d.price + '</div></div>' +
      '<div class="stepper">' +
        '<button type="button" aria-label="Remove one ' + d.name + '" data-k="' + d.key + '" data-step="-1">\u2212</button>' +
        '<span class="qty" id="q-' + d.key + '">0</span>' +
        '<button type="button" aria-label="Add one ' + d.name + '" data-k="' + d.key + '" data-step="1">+</button>' +
      '</div>';
    row.querySelector(".dname").textContent = d.name;
    drinkList.appendChild(row);
  });

  // Build option chips
  function chip(label, pressed) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "opt"; b.textContent = label;
    b.setAttribute("aria-pressed", pressed ? "true" : "false");
    return b;
  }
  MILKS.forEach(function (m) {
    var b = chip(m + " milk", state.milk === m);
    b.addEventListener("click", function () { state.milk = m; render(); });
    b.dataset.milk = m; milkRow.appendChild(b);
  });
  FOAMS.forEach(function (f) {
    var b = chip("+ " + f, false);
    b.addEventListener("click", function () {
      var i = state.foams.indexOf(f);
      if (i >= 0) state.foams.splice(i, 1); else state.foams.push(f);
      render();
    });
    b.dataset.foam = f; foamRow.appendChild(b);
  });
  SLOTS.forEach(function (sl) {
    var b = chip(sl, state.slot === sl);
    b.addEventListener("click", function () { state.slot = sl; render(); });
    b.dataset.slot = sl; slotRow.appendChild(b);
  });

  // Stepper clicks
  drinkList.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-k]");
    if (!btn) return;
    var k = btn.dataset.k, step = parseInt(btn.dataset.step, 10);
    state.qty[k] = Math.max(0, (state.qty[k] || 0) + step);
    render();
  });

  function render() {
    // qty labels
    var count = 0, drinkTotal = 0;
    DRINKS.forEach(function (d) {
      var q = state.qty[d.key] || 0;
      document.getElementById("q-" + d.key).textContent = q;
      count += q; drinkTotal += q * d.price;
    });
    // option pressed states
    milkRow.querySelectorAll(".opt").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.milk === state.milk ? "true" : "false"); });
    foamRow.querySelectorAll(".opt").forEach(function (b) { b.setAttribute("aria-pressed", state.foams.indexOf(b.dataset.foam) >= 0 ? "true" : "false"); });
    slotRow.querySelectorAll(".opt").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.slot === state.slot ? "true" : "false"); });

    // cart
    var lines = [];
    DRINKS.forEach(function (d) {
      var q = state.qty[d.key] || 0;
      if (q) lines.push({ l: q + " \u00d7 " + d.name, r: "$" + (q * d.price) });
    });
    var foamTotal = state.foams.length * count;
    if (foamTotal) lines.push({ l: state.foams.length + " add on" + (state.foams.length > 1 ? "s" : "") + " \u00d7 " + count + " drink" + (count > 1 ? "s" : ""), r: "$" + foamTotal });
    var total = drinkTotal + foamTotal;

    cartLines.innerHTML = "";
    if (lines.length === 0) {
      cartLines.innerHTML = '<div class="cart-empty">No drinks yet. Add something from the left.</div>';
    } else {
      lines.forEach(function (ln) {
        var row = document.createElement("div");
        row.className = "cart-line";
        row.innerHTML = '<span class="l"></span><span class="r"></span>';
        row.querySelector(".l").textContent = ln.l;
        row.querySelector(".r").textContent = ln.r;
        cartLines.appendChild(row);
      });
    }
    cartMeta.innerHTML = "Milk: <strong>" + state.milk + "</strong><br>Add ons: <strong>" +
      (state.foams.length ? state.foams.join(", ") : "None") + "</strong><br>Pickup: <strong>" + state.slot + "</strong>";
    cartTotal.textContent = "$" + total;
    placeBtn.disabled = count === 0 || state.status === "placing";
  }

  placeBtn.addEventListener("click", function () {
    if (placeBtn.disabled) return;
    state.status = "placing";
    placeBtn.querySelector(".pb-idle").classList.add("hidden");
    placeBtn.querySelector(".pb-load").classList.remove("hidden");
    placeBtn.disabled = true;
    setTimeout(function () {
      state.status = "placed";
      placeArea.classList.add("hidden");
      demoTag.classList.add("hidden");
      placedNote.classList.remove("hidden");
    }, 1300);
  });

  resetBtn.addEventListener("click", function () {
    state.status = "building"; state.foams = []; state.slot = SLOTS[0]; state.milk = "Whole";
    DRINKS.forEach(function (d) { state.qty[d.key] = 0; });
    placeBtn.querySelector(".pb-idle").classList.remove("hidden");
    placeBtn.querySelector(".pb-load").classList.add("hidden");
    placeArea.classList.remove("hidden");
    demoTag.classList.remove("hidden");
    placedNote.classList.add("hidden");
    render();
  });

  render();
})();

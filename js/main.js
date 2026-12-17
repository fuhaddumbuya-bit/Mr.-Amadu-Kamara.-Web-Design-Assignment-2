/* CampusNest: small enhancements. The site works without JavaScript;
   this file adds the mobile menu, filtering, the gallery and form messages. */
(function () {
  "use strict";

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("primary-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  var year = document.getElementById("year");
  if (year) { year.textContent = new Date().getFullYear(); }

  /* ---------- Filters: open on desktop, collapsed on mobile ---------- */
  var filters = document.querySelector("details.filters");
  if (filters) {
    var mq = window.matchMedia("(min-width: 1024px)");
    var sync = function () { filters.open = mq.matches; };
    sync();
    if (mq.addEventListener) { mq.addEventListener("change", sync); }
  }

  /* ---------- Find a room: filter and sort ---------- */
  var form = document.getElementById("filter-form");
  var list = document.getElementById("listing-grid");
  if (form && list) {
    var cards = Array.prototype.slice.call(list.querySelectorAll(".card"));
    var count = document.getElementById("result-count");
    var empty = document.getElementById("empty-state");
    var sortSel = document.getElementById("sort");

    var params = new URLSearchParams(window.location.search);
    if (params.get("area")) { form.elements.area.value = params.get("area"); }
    if (params.get("maxPrice")) { form.elements.maxPrice.value = params.get("maxPrice"); }
    if (params.get("type")) {
      Array.prototype.forEach.call(form.elements.type, function (c) { c.checked = (c.value === params.get("type")); });
    }

    var apply = function () {
      var area = form.elements.area.value;
      var maxPrice = Number(form.elements.maxPrice.value) || Infinity;
      var maxKm = Number(form.elements.maxKm.value) || Infinity;
      var types = Array.prototype.filter.call(form.elements.type, function (c) { return c.checked; }).map(function (c) { return c.value; });
      var facs = Array.prototype.filter.call(form.elements.fac, function (c) { return c.checked; }).map(function (c) { return c.value; });
      var onlyVerified = form.elements.verified.checked;
      var shown = 0;
      cards.forEach(function (card) {
        var d = card.dataset;
        var have = d.fac.split(" ");
        var ok = (!area || d.area === area) &&
          Number(d.price) <= maxPrice && Number(d.km) <= maxKm &&
          (!types.length || types.indexOf(d.type) > -1) &&
          facs.every(function (f) { return have.indexOf(f) > -1; }) &&
          (!onlyVerified || d.verified === "true");
        card.hidden = !ok;
        if (ok) { shown++; }
      });
      var mode = sortSel.value;
      var sorted = cards.slice().sort(function (a, b) {
        if (mode === "price-asc") { return a.dataset.price - b.dataset.price; }
        if (mode === "price-desc") { return b.dataset.price - a.dataset.price; }
        if (mode === "distance") { return a.dataset.km - b.dataset.km; }
        return a.dataset.order - b.dataset.order;
      });
      sorted.forEach(function (c) { list.appendChild(c); });
      count.textContent = shown + (shown === 1 ? " room found" : " rooms found");
      empty.hidden = shown !== 0;
    };
    form.addEventListener("input", apply);
    form.addEventListener("change", apply);
    sortSel.addEventListener("change", apply);
    form.addEventListener("submit", function (e) { e.preventDefault(); apply(); });
    form.addEventListener("reset", function () { window.setTimeout(apply, 0); });
    apply();
  }

  /* ---------- Save buttons (remembered in this browser only) ---------- */
  var saved = [];
  try { saved = JSON.parse(localStorage.getItem("campusnest-saved") || "[]"); } catch (err) { saved = []; }
  Array.prototype.forEach.call(document.querySelectorAll("[data-save]"), function (btn) {
    var id = btn.getAttribute("data-save");
    var paint = function () {
      var on = saved.indexOf(id) > -1;
      btn.setAttribute("aria-pressed", String(on));
      btn.textContent = on ? "Saved" : "Save";
    };
    paint();
    btn.addEventListener("click", function () {
      var i = saved.indexOf(id);
      if (i > -1) { saved.splice(i, 1); } else { saved.push(id); }
      try { localStorage.setItem("campusnest-saved", JSON.stringify(saved)); } catch (err) { /* storage unavailable */ }
      paint();
    });
  });

  /* ---------- Listing details: fill from the id in the address ---------- */
  var title = document.getElementById("listing-title");
  if (title && window.LISTINGS) {
    var id = Number(new URLSearchParams(window.location.search).get("id")) || 1;
    var item = window.LISTINGS.filter(function (l) { return l.id === id; })[0] || window.LISTINGS[0];
    var set = function (sel, text) { var el = document.getElementById(sel); if (el) { el.textContent = text; } };
    document.title = item.title + ", " + item.area + " | CampusNest";
    title.textContent = item.title + ", " + item.area;
    set("crumb-title", item.title);
    set("listing-price", "SLE " + item.price.toLocaleString("en-US"));
    set("listing-type", item.typeLabel);
    set("listing-km", item.km + " km");
    set("listing-area", item.area);
    set("listing-desc", item.desc);
    set("landlord-name", item.landlord);
    set("landlord-initial", item.landlord.replace(/^(Mr\.|Mrs\.) /, "").charAt(0));
    var badge = document.getElementById("listing-badge");
    badge.className = "badge " + (item.verified ? "badge--ok" : "badge--pending");
    badge.textContent = item.verified ? "Verified" : "Verification in progress";
    var facs = document.getElementById("listing-fac");
    facs.innerHTML = "";
    item.facLabels.forEach(function (f) { var li = document.createElement("li"); li.className = "chip"; li.textContent = f; facs.appendChild(li); });
    var main = document.getElementById("gallery-main");
    var suffix = ["", "-b", "-c"];
    var thumbs = document.querySelectorAll(".thumbs button");
    Array.prototype.forEach.call(thumbs, function (b, i) {
      var src = "images/room-" + item.id + suffix[i] + ".svg";
      b.querySelector("img").src = src;
      b.addEventListener("click", function () {
        main.src = src;
        Array.prototype.forEach.call(thumbs, function (o) { o.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
      });
    });
    main.src = "images/room-" + item.id + ".svg";
    var save = document.getElementById("save-btn");
    if (save) { save.setAttribute("data-save", String(item.id)); }
  }

  /* ---------- Forms: friendly validation and a demo confirmation ---------- */
  Array.prototype.forEach.call(document.querySelectorAll("form[data-demo]"), function (f) {
    var status = f.querySelector(".form-status");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      if (status) { status.hidden = false; status.focus(); }
      f.reset();
    });
  });
})();

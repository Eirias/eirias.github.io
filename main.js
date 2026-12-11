/* ============================================================
   Portfolio interactions: language, nav scrollspy, folders and the
   project sheet (native <dialog>). State persists in localStorage.
   No dependencies. Without this file every icon is a plain link to
   the project's entry in the "Project details" list.
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var STORE_LANG = "sv-lang";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function isDe() { return root.getAttribute("lang") === "de"; }

  /* ---------- language ---------- */
  function applyLang(lang) {
    root.setAttribute("lang", lang);
    var nodes = document.querySelectorAll("[data-en]");
    for (var i = 0; i < nodes.length; i++) {
      var val = nodes[i].getAttribute("data-" + lang);
      if (val != null) nodes[i].innerHTML = val;
    }
    var labelled = document.querySelectorAll("[data-en-label]");
    for (var k = 0; k < labelled.length; k++) {
      var l = labelled[k].getAttribute("data-" + lang + "-label");
      if (l != null) labelled[k].setAttribute("aria-label", l);
    }
    // the language button names the language it switches to
    var label = document.getElementById("lang-label");
    var btn = document.getElementById("lang-toggle");
    var target = lang === "de" ? "en" : "de";
    if (label) {
      label.textContent = target === "de" ? "Deutsch" : "English";
      label.setAttribute("lang", target);
    }
    if (btn) {
      var txt = lang === "de" ? "Zu Englisch wechseln" : "Switch to German";
      btn.setAttribute("aria-label", txt);
      btn.setAttribute("title", txt);
    }

    // description of the page in the chosen language
    var desc = document.querySelector('meta[name="description"]');
    if (desc) {
      if (!desc.hasAttribute("data-en")) desc.setAttribute("data-en", desc.getAttribute("content"));
      var d = desc.getAttribute("data-" + lang);
      if (d != null) desc.setAttribute("content", d);
    }

    // screenshot alt text: "Name screenshot N" or "Screenshot N von Name"
    var imgs = document.querySelectorAll(".proj .shots img");
    for (var j = 0; j < imgs.length; j++) {
      var im = imgs[j];
      if (!im.hasAttribute("data-alt-en")) im.setAttribute("data-alt-en", im.getAttribute("alt") || "");
      var en = im.getAttribute("data-alt-en");
      var m = /^(.*) screenshot (\d+)$/.exec(en);
      im.setAttribute("alt", lang === "de" && m ? "Screenshot " + m[2] + " von " + m[1] : en);
    }

    // point CV downloads at the matching-language PDF
    var cv = lang === "de" ? "assets/cv/CV-DE.pdf" : "assets/cv/CV-EN.pdf";
    ["resume-link", "resume-link-2"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.setAttribute("href", cv);
    });

    document.dispatchEvent(new Event("langchange"));
  }

  // default to EN for first-time visitors; saved choice still wins
  var savedLang = localStorage.getItem(STORE_LANG) || "en";
  applyLang(savedLang);

  var langBtn = document.getElementById("lang-toggle");
  if (langBtn) {
    langBtn.addEventListener("click", function () {
      var next = isDe() ? "en" : "de";
      applyLang(next);
      localStorage.setItem(STORE_LANG, next);
    });
  }

  /* ---------- top bar: the name appears once the big name has scrolled away ---------- */
  var topBar = document.querySelector(".top");
  var bigName = document.querySelector(".intro h1");
  if (topBar && bigName && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      topBar.classList.toggle("scrolled", !entries[0].isIntersecting);
    }, { rootMargin: "-56px 0px 0px 0px", threshold: 0 }).observe(bigName);
  } else if (topBar) {
    topBar.classList.add("scrolled");
  }

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- projects: folders and the project sheet ---------- */
  var details = document.getElementById("projekt-details");
  if (!details || typeof HTMLDialogElement !== "function") return;

  var projects = {};
  Array.prototype.forEach.call(details.querySelectorAll(".proj"), function (p) { projects[p.id] = p; });

  function slugOf(link) {
    var href = link.getAttribute("href") || "";
    if (href.charAt(0) !== "#") return null;
    var id = decodeURIComponent(href.slice(1));
    return projects[id] ? id : null;
  }

  /* --- the sheet --- */
  var dlg = document.createElement("dialog");
  dlg.className = "sheet";
  dlg.setAttribute("aria-labelledby", "sheet-title");
  dlg.innerHTML = '<button class="btn close" type="button"></button><div class="sheet__panel"></div>';
  document.body.appendChild(dlg);
  var closeBtn = dlg.querySelector(".close");
  var panel = dlg.querySelector(".sheet__panel");
  var current = null;      // slug shown now
  var trigger = null;      // element that opened the sheet
  var fromHistory = false; // closed by back/forward, do not touch history again
  var deviceMq = window.matchMedia("(min-width: 1260px)");

  function place() {
    var screenEl = document.getElementById("screen");
    if (deviceMq.matches && screenEl) {
      var r = screenEl.getBoundingClientRect();
      dlg.classList.add("on-device");
      dlg.style.cssText = "top:" + r.top + "px;left:" + r.left + "px;width:" + r.width + "px;height:" + r.height + "px;";
    } else {
      dlg.classList.remove("on-device");
      dlg.style.cssText = "";
    }
  }

  function buildShots(article, media) {
    var shots = article.querySelector(".shots");
    if (!shots) return false;
    var imgs = Array.prototype.slice.call(shots.querySelectorAll("img")).map(function (i) { return i.cloneNode(true); });
    if (!imgs.length) return false;
    var per = Math.min(Number(article.getAttribute("data-per")) || 2, imgs.length);
    var box = document.createElement("div");
    box.className = "shots";
    box.style.setProperty("--per", String(per));
    imgs.forEach(function (i) { box.appendChild(i); });
    media.appendChild(box);

    var page = 0;
    var pages = Math.ceil(imgs.length / per);
    var count = document.createElement("span");
    count.className = "mono";
    count.setAttribute("aria-live", "polite");
    var more = null;
    function render() {
      var first = page * per;
      var last = Math.min(imgs.length, first + per);
      imgs.forEach(function (im, i) { im.hidden = !(i >= first && i < last); });
      if (pages > 1) {
        var de = isDe();
        var range = last - first > 1 ? (first + 1) + (de ? " und " : " and ") + last : String(last);
        count.textContent = range + (de ? " von " : " of ") + imgs.length;
        more.textContent = de ? "Weitere Screenshots zeigen" : "Show more screenshots";
      }
    }
    if (pages > 1) {
      var row = document.createElement("p");
      row.className = "sheet__more";
      more = document.createElement("button");
      more.type = "button";
      more.className = "btn";
      more.addEventListener("click", function () { page = (page + 1) % pages; render(); });
      row.appendChild(count);
      row.appendChild(more);
      media.appendChild(row);
    }
    render();
    return true;
  }

  function build(slug) {
    var a = projects[slug];
    panel.textContent = "";
    var text = document.createElement("div");
    text.className = "sheet__text";
    ["proj__head", "desc", "tech", "links"].forEach(function (cls) {
      var src = a.querySelector("." + cls);
      if (src) text.appendChild(src.cloneNode(true));
    });
    var h = text.querySelector("h3");
    if (h) h.id = "sheet-title";
    panel.appendChild(text);
    var media = document.createElement("div");
    media.className = "sheet__media";
    var has = buildShots(a, media);
    if (has) panel.appendChild(media);
    panel.classList.toggle("no-media", !has);
    var first = a.querySelector(".shots img");
    panel.classList.toggle("wide", !!first && Number(first.getAttribute("width")) > Number(first.getAttribute("height")));
    closeBtn.textContent = isDe() ? "Schließen" : "Close";
    panel.scrollTop = 0;
  }

  function lockScroll(on) { root.classList.toggle("sheet-open", on); }

  function openSheet(slug, from, animate) {
    if (!projects[slug]) return;
    build(slug);
    current = slug;
    if (dlg.open) { place(); return; } // another project while the sheet is open: swap the content
    trigger = from || null;
    lockScroll(true);
    place();
    dlg.showModal();
    if (animate && trigger && !reduceMotion.matches && dlg.animate) {
      var a = trigger.getBoundingClientRect();
      var b = dlg.getBoundingClientRect();
      var s = Math.max(a.width / b.width, 0.06);
      dlg.animate([
        { transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + s + ")", opacity: 0 },
        { transform: "none", opacity: 1 }
      ], { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
  }

  dlg.addEventListener("close", function () {
    lockScroll(false);
    var was = trigger;
    current = null;
    trigger = null;
    if (!fromHistory && /^#./.test(location.hash) && projects[decodeURIComponent(location.hash.slice(1))]) {
      if (history.state && history.state.sheet) history.back();
      else history.replaceState(null, "", location.pathname + location.search);
    }
    if (was && document.contains(was)) was.focus();
  });
  closeBtn.addEventListener("click", function () { dlg.close(); });
  // a click on the backdrop (outside the sheet's box) closes it
  dlg.addEventListener("click", function (e) {
    if (e.target !== dlg) return;
    var r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
  });
  window.addEventListener("resize", function () { if (dlg.open) place(); });

  function slugFromHash() {
    var id = location.hash.length > 1 ? decodeURIComponent(location.hash.slice(1)) : "";
    return projects[id] ? id : null;
  }
  function syncFromHash() {
    var slug = slugFromHash();
    if (slug) {
      if (!dlg.open || current !== slug) openSheet(slug, null, false);
    } else if (dlg.open) {
      fromHistory = true;
      dlg.close();
      fromHistory = false;
    }
  }
  window.addEventListener("popstate", syncFromHash);
  window.addEventListener("hashchange", syncFromHash);

  // every link to a project opens the sheet and writes the project into the URL
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest && e.target.closest("a[href^='#']");
    if (!link || link.closest("#projekt-details")) return;
    if (link.hasAttribute("data-sub") && folderPanel && folderPanel.contains(link)) {
      e.preventDefault();
      openSub(link);
      return;
    }
    var slug = slugOf(link);
    if (!slug) return;
    e.preventDefault();
    history.pushState({ sheet: 1 }, "", "#" + slug);
    // keyboard activation reports detail 0: no zoom animation for it
    openSheet(slug, link, e.detail > 0);
  });

  /* --- folders (employers and clients) --- */
  var screenEl = document.getElementById("screen");
  var folderPanel = null;
  var folderTrigger = null;

  function closeFolder() {
    if (!folderPanel || folderPanel.hidden) return;
    folderPanel.hidden = true;
    Array.prototype.forEach.call(screenEl.children, function (c) { c.inert = false; });
    if (folderTrigger) {
      folderTrigger.setAttribute("aria-expanded", "false");
      folderTrigger.focus();
    }
    folderTrigger = null;
  }

  // the same zoom as the app sheet: grow from the tapped icon into the folder view
  function zoomFrom(from, el) {
    if (!from || reduceMotion.matches || !el.animate) return;
    var icon = from.querySelector(".fold, .ico") || from;
    var a = icon.getBoundingClientRect();
    var b = el.getBoundingClientRect();
    if (!b.width || !b.height) return;
    var s = Math.max(a.width / b.width, 0.06);
    el.animate([
      { transformOrigin: "0 0", transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + s + ")", opacity: 0 },
      { transformOrigin: "0 0", transform: "none", opacity: 1 }
    ], { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }

  function openFolder(btn) {
    var job = document.getElementById(btn.getAttribute("data-job"));
    if (!job) return;
    if (!folderPanel) {
      folderPanel = document.createElement("div");
      folderPanel.className = "fopen";
      folderPanel.id = "folder-panel";
      folderPanel.hidden = true;
      folderPanel.setAttribute("role", "group");
      screenEl.appendChild(folderPanel);
      folderPanel.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); closeFolder(); } });
    }
    folderPanel.textContent = "";
    var h = document.createElement("h3");
    h.id = "folder-title";
    h.innerHTML = job.querySelector("h3").innerHTML;
    var meta = document.createElement("p");
    meta.className = "mono";
    meta.textContent = job.querySelector(".job__date").textContent + " · " + job.querySelector(".job__role").textContent;
    var text = document.createElement("p");
    text.className = "job__text";
    text.textContent = job.querySelector(".job__text").textContent;
    var box = document.createElement("div");
    box.className = "box";
    Array.prototype.forEach.call(job.querySelectorAll(".apps a"), function (a) { box.appendChild(a.cloneNode(true)); });
    var close = document.createElement("button");
    close.type = "button";
    close.className = "btn";
    close.textContent = isDe() ? "Ordner schließen" : "Close folder";
    close.addEventListener("click", closeFolder);
    folderPanel.setAttribute("aria-labelledby", "folder-title");
    [h, meta, text, box, close].forEach(function (n) { folderPanel.appendChild(n); });

    Array.prototype.forEach.call(screenEl.children, function (c) { if (c !== folderPanel) c.inert = true; });
    var wasHidden = folderPanel.hidden;
    folderPanel.hidden = false;
    if (wasHidden) zoomFrom(btn, folderPanel);
    folderTrigger = btn;
    btn.setAttribute("aria-expanded", "true");
    close.focus();
  }

  // a group inside a folder (for example Hermes: Android app and web tool) opens in place, "Back" returns to the folder
  function makeApp(slug) {
    var art = projects[slug];
    var a = document.createElement("a");
    a.className = "app";
    a.href = "#" + slug;
    var ico = art.querySelector(".proj__head .ico").cloneNode(true);
    ico.removeAttribute("loading");
    ico.setAttribute("width", "76");
    ico.setAttribute("height", "76");
    var n = document.createElement("span");
    n.className = "n";
    n.textContent = art.querySelector("h3").textContent;
    var m = document.createElement("span");
    m.className = "mono";
    m.textContent = art.querySelector(".meta").textContent.split(" · ")[0];
    [ico, n, m].forEach(function (x) { a.appendChild(x); });
    return a;
  }

  function openSub(link) {
    var parent = folderTrigger;
    folderPanel.textContent = "";
    var h = document.createElement("h3");
    h.id = "folder-title";
    h.textContent = link.querySelector(".n").textContent;
    var box = document.createElement("div");
    box.className = "box";
    link.getAttribute("data-sub").split(/\s+/).forEach(function (slug) { if (projects[slug]) box.appendChild(makeApp(slug)); });
    var back = document.createElement("button");
    back.type = "button";
    back.className = "btn";
    back.textContent = isDe() ? "Zurück" : "Back";
    back.addEventListener("click", function () { if (parent) openFolder(parent); });
    [h, box, back].forEach(function (x) { folderPanel.appendChild(x); });
    zoomFrom(link, folderPanel);
    back.focus();
  }

  // folders are links to their job row without script; with script they are buttons
  Array.prototype.forEach.call(document.querySelectorAll("a.folder"), function (a) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = a.className;
    b.setAttribute("data-job", a.getAttribute("data-job"));
    b.setAttribute("aria-expanded", "false");
    b.setAttribute("aria-controls", "folder-panel");
    while (a.firstChild) b.appendChild(a.firstChild);
    a.parentNode.replaceChild(b, a);
    b.addEventListener("click", function () { openFolder(b); });
  });

  // hero links to an employer (#job-*) open that employer's folder; the experience section is hidden with JS
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest('.intro a[href^="#job-"]');
    if (!link) return;
    var btn = document.querySelector('button.folder[data-job="' + link.getAttribute("href").slice(1) + '"]');
    if (!btn) return;
    e.preventDefault();
    btn.scrollIntoView({ block: "center", behavior: reduceMotion.matches ? "auto" : "smooth" });
    openFolder(btn);
  });

  syncFromHash();
})();

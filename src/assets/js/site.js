// Adminate website behaviour: menus, tabs, stage tracker, counters, logo carousel, contact form.
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var onReduceChange = function (fn) {
    if (reduce.addEventListener) reduce.addEventListener("change", fn);
    else if (reduce.addListener) reduce.addListener(fn);
  };

  // Header dropdowns
  var dropButtons = Array.prototype.slice.call(document.querySelectorAll("[data-dropdown]"));
  function closeDropdowns(except) {
    dropButtons.forEach(function (b) {
      if (b === except) return;
      b.setAttribute("aria-expanded", "false");
      var menu = document.getElementById(b.getAttribute("aria-controls"));
      if (menu) menu.hidden = true;
    });
  }
  dropButtons.forEach(function (b) {
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = b.getAttribute("aria-expanded") === "true";
      closeDropdowns(b);
      b.setAttribute("aria-expanded", String(!open));
      var menu = document.getElementById(b.getAttribute("aria-controls"));
      if (menu) menu.hidden = open;
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".has-sub")) closeDropdowns();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openBtn = dropButtons.filter(function (b) { return b.getAttribute("aria-expanded") === "true"; })[0];
    closeDropdowns();
    if (openBtn) openBtn.focus();
  });

  // Phone menu
  var menuBtn = document.querySelector(".menu-btn");
  var mobileNav = document.getElementById("mobile-nav");
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener("click", function () {
      var open = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!open));
      mobileNav.hidden = open;
      menuBtn.textContent = open ? "Menu" : "Close";
    });
  }

  // Accessible tabs (stage tracker and services)
  function setupTabs(root, onUser) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i, false); if (onUser) onUser(); });
      t.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % tabs.length;
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") n = 0;
        if (e.key === "End") n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); select(n, true); if (onUser) onUser(); }
      });
    });
    return {
      count: tabs.length,
      select: select,
      current: function () {
        for (var i = 0; i < tabs.length; i++) if (tabs[i].getAttribute("aria-selected") === "true") return i;
        return 0;
      },
    };
  }

  // Stage tracker: moves to the next stage every 5.2 s until a visitor picks one
  var stagesEl = document.querySelector("[data-stages]");
  if (stagesEl) {
    var timer = null;
    var stopAuto = function () {
      clearInterval(timer);
      timer = null;
      stagesEl.classList.remove("is-auto");
    };
    var stageTabs = setupTabs(stagesEl, stopAuto);
    var startAuto = function () {
      if (reduce.matches || timer) return;
      stagesEl.classList.add("is-auto");
      timer = setInterval(function () {
        stageTabs.select((stageTabs.current() + 1) % stageTabs.count, false);
      }, 5200);
    };
    onReduceChange(function () { if (reduce.matches) stopAuto(); });
    startAuto();
  }

  Array.prototype.slice.call(document.querySelectorAll("[data-tabs]")).forEach(function (el) { setupTabs(el); });

  // Number counters: count up over 1.5 s when the cards scroll into view
  var stats = document.querySelector("[data-stats]");
  if (stats && !reduce.matches && "IntersectionObserver" in window) {
    var nums = Array.prototype.slice.call(stats.querySelectorAll("[data-count]"));
    nums.forEach(function (n) { n.textContent = "0"; });
    var run = function () {
      var t0 = performance.now();
      var step = function (now) {
        var p = Math.min(1, Math.max(0, (now - t0) / 1500));
        var eased = 1 - Math.pow(1 - p, 3);
        nums.forEach(function (n) { n.textContent = String(Math.round(Number(n.getAttribute("data-count")) * eased)); });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); run(); }
    }, { threshold: 0.35 });
    io.observe(stats);
    onReduceChange(function () {
      if (reduce.matches) { io.disconnect(); nums.forEach(function (n) { n.textContent = n.getAttribute("data-count"); }); }
    });
  }

  // Logo carousel: scrolls steadily, pauses on hover or keyboard focus
  var track = document.querySelector(".marquee-track");
  if (track) {
    var box = track.parentElement;
    var offset = 0, last = 0, raf = null, paused = false;
    box.addEventListener("mouseenter", function () { paused = true; });
    box.addEventListener("mouseleave", function () { paused = false; });
    box.addEventListener("focusin", function () { paused = true; });
    box.addEventListener("focusout", function () { paused = false; });
    var tick = function (now) {
      var dt = last ? Math.min(64, now - last) : 0;
      last = now;
      if (!paused) {
        var half = track.scrollWidth / 2;
        if (half > 0) {
          offset = (offset + dt * 0.05) % half;
          track.style.transform = "translateX(" + (-offset) + "px)";
        }
      }
      raf = requestAnimationFrame(tick);
    };
    var startMarquee = function () { if (!reduce.matches && !raf) { last = 0; raf = requestAnimationFrame(tick); } };
    var stopMarquee = function () { cancelAnimationFrame(raf); raf = null; track.style.transform = ""; };
    onReduceChange(function () { if (reduce.matches) stopMarquee(); else startMarquee(); });
    startMarquee();
  }

  // Contact form
  var form = document.querySelector("[data-contact-form]");
  if (form) {
    var status = form.querySelector(".form-status");
    var done = document.querySelector(".form-done");
    var button = form.querySelector('button[type="submit"]');
    var endpoint = form.getAttribute("data-endpoint");
    var to = form.getAttribute("data-email");
    var show = function (msg) { status.textContent = msg; status.hidden = false; };
    var val = function (d, k) { return String(d.get(k) || "").trim(); };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = new FormData(form);
      if (val(d, "_gotcha")) return;
      var checks = [
        ["name", !val(d, "name"), "your name"],
        ["email", !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val(d, "email")), "a valid work email"],
        ["company", !val(d, "company"), "your company"],
        ["help", !val(d, "help"), "what you need help with"],
      ];
      var missing = [], firstBad = null;
      checks.forEach(function (c) {
        var el = form.elements[c[0]];
        if (c[1]) { missing.push(c[2]); el.setAttribute("aria-invalid", "true"); firstBad = firstBad || el; }
        else el.removeAttribute("aria-invalid");
      });
      var consent = form.elements.consent;
      if (!consent.checked) { consent.setAttribute("aria-invalid", "true"); firstBad = firstBad || consent; }
      else consent.removeAttribute("aria-invalid");
      if (firstBad) {
        var msg = missing.length ? "Please add " + (missing.length > 1 ? missing.slice(0, -1).join(", ") + " and " + missing[missing.length - 1] : missing[0]) : "";
        if (!consent.checked) msg += (msg ? ", then tick" : "Please tick") + " the consent box";
        show(msg + ".");
        firstBad.focus();
        return;
      }
      status.hidden = true;

      var finish = function () {
        form.hidden = true;
        if (done) {
          done.querySelector("[data-name]").textContent = val(d, "name");
          done.querySelector("[data-email]").textContent = val(d, "email");
          done.hidden = false;
          done.focus();
        }
      };

      if (endpoint) {
        button.disabled = true;
        button.textContent = "Sending…";
        fetch(endpoint, { method: "POST", body: d, headers: { Accept: "application/json" } })
          .then(function (r) { if (!r.ok) throw new Error("Send failed"); finish(); })
          .catch(function () { show("The message couldn't be sent. Please email " + to + " directly."); })
          .then(function () { button.disabled = false; button.textContent = "Send message"; });
      } else {
        var lines = [
          "Name: " + val(d, "name"),
          "Work email: " + val(d, "email"),
          "Company: " + val(d, "company"),
          "Role: " + val(d, "role"),
          "Needs help with: " + val(d, "help"),
          "Deadline: " + val(d, "deadline"),
          "",
          val(d, "message"),
        ];
        window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent("Discovery call request from " + val(d, "company")) +
          "&body=" + encodeURIComponent(lines.join("\n"));
        show("Your email app should open with your message ready to send. If nothing opens, email " + to + " directly.");
      }
    });

    var again = document.querySelector("[data-send-another]");
    if (again) again.addEventListener("click", function () { form.reset(); form.hidden = false; done.hidden = true; });
  }
})();
// Client stories: category filter (choose one or more) and impact numbers that count up.
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Filter on the stories page. Choices are kept in the address (?category=a,b) so a filtered view can be shared.
  var filter = document.querySelector("[data-story-filter]");
  if (filter) {
    var cards = Array.prototype.slice.call(document.querySelectorAll("[data-story-card]"));
    var allBtn = filter.querySelector("[data-cat-all]");
    var catBtns = Array.prototype.slice.call(filter.querySelectorAll("[data-cat]"));
    var status = filter.querySelector("[data-story-count]");
    var keys = catBtns.map(function (b) { return b.getAttribute("data-cat"); });
    var chosen = [];
    try {
      var fromUrl = new URLSearchParams(window.location.search).get("category");
      if (fromUrl) chosen = fromUrl.split(",").filter(function (k) { return keys.indexOf(k) !== -1; });
    } catch (e) { chosen = []; }

    var apply = function () {
      if (chosen.length === keys.length) chosen = [];
      allBtn.setAttribute("aria-pressed", String(chosen.length === 0));
      catBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(chosen.indexOf(b.getAttribute("data-cat")) !== -1)); });
      var shown = 0;
      cards.forEach(function (c) {
        var on = chosen.length === 0 || chosen.indexOf(c.getAttribute("data-cat")) !== -1;
        c.hidden = !on;
        if (on) shown += 1;
      });
      status.textContent = chosen.length === 0
        ? "Showing all " + cards.length + " stories"
        : "Showing " + shown + " of " + cards.length + (cards.length === 1 ? " story" : " stories");
      try {
        var url = new URL(window.location.href);
        if (chosen.length) url.searchParams.set("category", chosen.join(",")); else url.searchParams.delete("category");
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch (e) { /* the filter still works without updating the address */ }
    };

    allBtn.addEventListener("click", function () { chosen = []; apply(); });
    catBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-cat");
        var i = chosen.indexOf(k);
        if (i === -1) chosen.push(k); else chosen.splice(i, 1);
        apply();
      });
    });
    filter.hidden = false;
    apply();
  }

  // Impact numbers on a story page: each one counts up, and its before/after bars grow, as it scrolls into view.
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-impact] .impact-item"));
  if (items.length && !reduce.matches && "IntersectionObserver" in window && window.requestAnimationFrame) {
    var show = function (n, v) { n.textContent = v.toFixed(Number(n.getAttribute("data-decimals")) || 0); };
    var run = function (item) {
      var nums = Array.prototype.slice.call(item.querySelectorAll("[data-to]"));
      item.classList.remove("is-waiting");
      var t0 = performance.now();
      var step = function (now) {
        var p = Math.min(1, Math.max(0, (now - t0) / 1600));
        var eased = 1 - Math.pow(1 - p, 3);
        nums.forEach(function (n) { show(n, Number(n.getAttribute("data-to")) * eased); });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); run(e.target); }
      });
    }, { threshold: 0.6 });
    items.forEach(function (item) {
      Array.prototype.slice.call(item.querySelectorAll("[data-to]")).forEach(function (n) { show(n, 0); });
      item.classList.add("is-waiting");
      io.observe(item);
    });
  }
})();
// Blog posts: the "Copy link" button.
(function () {
  "use strict";
  Array.prototype.slice.call(document.querySelectorAll("[data-copy-link]")).forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener("click", function () {
      var url = btn.getAttribute("data-copy-link") || "";
      if (!/^https?:\/\//i.test(url)) url = window.location.origin + window.location.pathname;
      var done = function () {
        btn.textContent = "Link copied";
        setTimeout(function () { btn.textContent = label; }, 2000);
      };
      var fallback = function () {
        var field = document.createElement("textarea");
        field.value = url;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        try { document.execCommand("copy"); done(); } catch (e) { /* nothing more to try */ }
        document.body.removeChild(field);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
      else fallback();
    });
  });
})();

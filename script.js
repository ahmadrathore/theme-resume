document.getElementById("year").textContent = String(new Date().getFullYear());

// TODO: paste Cloudflare Web Analytics token
var CLOUDFLARE_WEB_ANALYTICS_TOKEN = "";
(function () {
  if (!CLOUDFLARE_WEB_ANALYTICS_TOKEN) return;
  var s = document.createElement("script");
  s.defer = true;
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.setAttribute("data-cf-beacon", JSON.stringify({ token: CLOUDFLARE_WEB_ANALYTICS_TOKEN }));
  document.head.appendChild(s);
})();

const toggle = document.querySelector(".nav-toggle");
const nav = document.querySelector(".site-nav");
if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

/*
  === DYNAMIC / MOTION LAYER — JS ===
  Append this entire block to the end of script.js. Does not modify
  anything above it. Three independent features, each guarded so it
  only runs if the relevant elements/APIs exist:

  1. Scroll-reveal: adds .in-view to .reveal / .reveal-group elements
     as they enter the viewport (uses IntersectionObserver)
  2. Count-up: animates .hero-stat-value[data-count-to] from 0 to its
     target number once, when the hero stats scroll into view
  3. Active nav link: highlights the nav item matching the section
     currently in view while scrolling
*/

(function () {
  var prefersReducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;

  // 1. Scroll reveal
  var revealEls = document.querySelectorAll(".reveal, .reveal-group");
  if (revealEls.length) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("in-view"); });
    } else {
      var revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -8% 0px" }
      );
      revealEls.forEach(function (el) { revealObserver.observe(el); });
    }
  }

  // Shared publication metrics live in #pub-metrics (data-citations, data-h-index, data-i10-index).

  // 2. Count-up hero stats — markup already has the final value for no-JS.
  var countEls = document.querySelectorAll("[data-count-to]");
  if (countEls.length) {
    var animateCount = function (el) {
      var target = parseFloat(el.getAttribute("data-count-to"));
      var suffix = el.getAttribute("data-count-suffix") || "";
      var finalText = (isNaN(target) ? el.textContent.trim() : String(Math.round(target))) + suffix;
      if (prefersReducedMotion || isNaN(target)) {
        el.textContent = finalText;
        return;
      }
      el.textContent = "0" + suffix;
      var duration = 900;
      var start = null;
      var from = 0;
      function step(ts) {
        if (start === null) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        var current = Math.round(from + (target - from) * eased);
        el.textContent = current + suffix;
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    };

    if (!("IntersectionObserver" in window)) {
      countEls.forEach(animateCount);
    } else {
      var countObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              animateCount(entry.target);
              countObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      countEls.forEach(function (el) { countObserver.observe(el); });
    }
  }

  // 3. Active nav link on scroll
  var navLinks = document.querySelectorAll(".site-nav a[href^='#']");
  var sections = [];
  navLinks.forEach(function (link) {
    var id = link.getAttribute("href").slice(1);
    var section = document.getElementById(id);
    if (section) sections.push({ link: link, section: section });
  });
  if (sections.length && "IntersectionObserver" in window) {
    var navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          var match = sections.find(function (s) { return s.section === entry.target; });
          if (!match) return;
          if (entry.isIntersecting) {
            navLinks.forEach(function (l) { l.classList.remove("active"); });
            match.link.classList.add("active");
          }
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );
    sections.forEach(function (s) { navObserver.observe(s.section); });
  }
})();

// === Resume dropdown ===
(function () {
  var toggle = document.querySelector(".resume-toggle");
  var menu = document.querySelector(".resume-menu");
  if (!toggle || !menu) return;

  function closeMenu() {
    menu.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  }
  function openMenu() {
    menu.classList.add("open");
    toggle.setAttribute("aria-expanded", "true");
  }

  toggle.addEventListener("click", function (e) {
    e.stopPropagation();
    var isOpen = menu.classList.contains("open");
    if (isOpen) { closeMenu(); } else { openMenu(); }
  });

  document.addEventListener("click", function (e) {
    if (!menu.contains(e.target) && e.target !== toggle) closeMenu();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
  });

  menu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", closeMenu);
  });
})();

// === Contact form: client-side validation + FormSubmit AJAX ===
(function () {
  var form = document.getElementById("contact-form");
  var status = document.getElementById("contact-form-status");
  if (!form || !status) return;

  var endpoint = form.getAttribute("action");
  var ajaxEndpoint = endpoint.replace("https://formsubmit.co/", "https://formsubmit.co/ajax/");

  function setStatus(message, kind) {
    status.textContent = message;
    status.className = "form-status" + (kind ? " form-status--" + kind : "");
  }

  function fieldValue(name) {
    var field = form.elements[name];
    return field ? String(field.value || "").trim() : "";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    setStatus("", "");

    var honey = fieldValue("_honey");
    if (honey) {
      setStatus("Thanks — your message has been sent.", "success");
      form.reset();
      return;
    }

    var name = fieldValue("name");
    var email = fieldValue("email");
    var subject = fieldValue("subject");
    var message = fieldValue("message");
    var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (name.length < 2) {
      setStatus("Please enter your name.", "error");
      form.elements.name.focus();
      return;
    }
    if (!emailOk) {
      setStatus("Please enter a valid email address.", "error");
      form.elements.email.focus();
      return;
    }
    if (subject.length < 3) {
      setStatus("Please add a short subject.", "error");
      form.elements.subject.focus();
      return;
    }
    if (message.length < 10) {
      setStatus("Please write a slightly longer message.", "error");
      form.elements.message.focus();
      return;
    }

    var payload = new FormData(form);
    var submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    setStatus("Sending…", "");

    fetch(ajaxEndpoint, {
      method: "POST",
      body: payload,
      headers: { Accept: "application/json" }
    })
      .then(function (res) {
        if (!res.ok) throw new Error("Request failed");
        return res.json().catch(function () { return {}; });
      })
      .then(function () {
        setStatus("Thanks — your message has been sent.", "success");
        form.reset();
      })
      .catch(function () {
        setStatus("Something went wrong. Please email ahmadrathore@gmail.com directly.", "error");
      })
      .finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
  });
})();

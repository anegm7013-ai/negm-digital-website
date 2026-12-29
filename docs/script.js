// Negm Digital — small progressive enhancements. No tracking, no network calls.
(function () {
  "use strict";

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Mobile navigation
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // FAQ accordion (one open at a time)
  var questions = Array.prototype.slice.call(document.querySelectorAll(".faq-q"));
  questions.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var panel = btn.closest(".faq-item").querySelector(".faq-a");
      var willOpen = btn.getAttribute("aria-expanded") !== "true";
      questions.forEach(function (other) {
        other.setAttribute("aria-expanded", "false");
        other.closest(".faq-item").querySelector(".faq-a").hidden = true;
      });
      if (willOpen) {
        btn.setAttribute("aria-expanded", "true");
        panel.hidden = false;
      }
    });
  });

  // Contact form: builds a mailto: link locally. Nothing is sent or stored by the site.
  var form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var name = document.getElementById("f-name").value.trim();
      var service = document.getElementById("f-service").value;
      var message = document.getElementById("f-message").value.trim();
      var error = document.getElementById("form-error");

      if (!name || !message) {
        if (error) error.hidden = false;
        (!name ? document.getElementById("f-name") : document.getElementById("f-message")).focus();
        return;
      }
      if (error) error.hidden = true;

      var subject = "طلب استشارة مجانية — " + service;
      var body = "الاسم: " + name + "\nالخدمة: " + service + "\n\n" + message;
      window.location.href =
        "mailto:anegm7013@gmail.com" +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);
    });
  }
})();

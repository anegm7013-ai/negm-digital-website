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

  // Client request form: real submission via FormSubmit (free form-to-email).
  // Generates a reference number, sets reply-to + autoresponse, then submits.
  var form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      var name = document.getElementById("f-name").value.trim();
      var email = document.getElementById("f-email").value.trim();
      var service = document.getElementById("f-service").value;
      var message = document.getElementById("f-message").value.trim();
      var error = document.getElementById("form-error");

      function fail(msg, id) {
        event.preventDefault();
        if (error) { error.textContent = msg; error.hidden = false; }
        var el = document.getElementById(id);
        if (el) el.focus();
      }
      if (!name) return fail("من فضلك اكتب اسمك.", "f-name");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("من فضلك اكتب بريدًا إلكترونيًا صحيحًا عشان نعرف نرد عليك.", "f-email");
      if (!service) return fail("من فضلك اختر الخدمة المطلوبة.", "f-service");
      if (message.length < 20) return fail("احكي تفاصيل مشروعك في 20 حرف على الأقل عشان نقدر نرد بعرض مفيد.", "f-message");
      if (error) error.hidden = true;

      var now = new Date();
      var stamp = String(now.getFullYear()).slice(2) +
        String(now.getMonth() + 1).padStart(2, "0") +
        String(now.getDate()).padStart(2, "0");
      var rand = Math.random().toString(36).slice(2, 6).toUpperCase();
      var ref = "ND-" + stamp + "-" + rand;

      document.getElementById("f-reference").value = ref;
      document.getElementById("f-replyto").value = email;
      document.getElementById("f-subject").value =
        "[" + ref + "] طلب خدمة جديد — " + service + " — " + name;
      document.getElementById("f-autoresponse").value =
        "أهلًا " + name + "،\n\n" +
        "شكرًا لتسجيل طلبك عند نجم ديجيتال — Negm Digital.\n" +
        "رقمك المرجعي: " + ref + "\n" +
        "الخدمة المطلوبة: " + service + "\n\n" +
        "استلمنا تفاصيل مشروعك، وهنرد عليك خلال 24 ساعة عمل بأسئلة توضيحية أو عرض سعر ومدة مكتوبين. " +
        "مفيش أي دفع أو التزام إلا بعد موافقتك على عرض مكتوب.\n" +
        "لو احتجت تضيف معلومة، رد على الرسالة دي واذكر رقمك المرجعي.\n\n" +
        "— فريق نجم ديجيتال\n\n" +
        "Hello " + name + ", thank you for registering your request with Negm Digital. " +
        "Your reference number is " + ref + " (" + service + "). " +
        "We will reply within one business day with clarifying questions or a written quote and timeline. " +
        "No payment or commitment is required until you approve a written offer.";

      try {
        sessionStorage.setItem("nd_last_ref", ref);
        sessionStorage.setItem("nd_last_name", name);
        sessionStorage.setItem("nd_last_service", service);
      } catch (e) { /* private mode: reference still travels in the email */ }

      var btn = document.getElementById("submit-btn");
      if (btn) { btn.disabled = true; btn.textContent = "جاري إرسال طلبك…"; }
      // No preventDefault: the browser posts the form to FormSubmit,
      // which emails the company inbox, auto-replies to the client,
      // then redirects to thanks.html.
    });
  }
})();

// Scope estimator: instant deliverables, no fake price.
(function () {
  "use strict";
  var svc = document.getElementById("est-service");
  var size = document.getElementById("est-size");
  var out = document.getElementById("est-output");
  if (!svc || !size || !out) return;
  var PLANS = {
    asmr: { label: "إنتاج محتوى ASMR وفيديو", small: "3 فيديوهات عمودية تجريبية + أغلفة وعناوين وكابشنات", medium: "12 فيديو قصيرًا + أغلفة وعناوين وتقويم نشر شهر", large: "محتوى دوري شهري + متابعة أداء وتحسين صيغ بناءً على البيانات" },
    brand: { label: "تصميم هوية وسوشيال", small: "شعار أساسي + لوحة ألوان وخطوط + 6 قوالب منشورات", medium: "هوية كاملة + قوالب سوشيال وستوري وأغلفة قنوات + دليل استخدام", large: "هوية + قوالب دورية + تصميمات حملات شهرية" },
    game: { label: "تطوير ألعاب ومواقع بسيطة", small: "صفحة هبوط أو نموذج لعبة أولي قابل للتجربة", medium: "موقع تعريفي كامل أو نسخة لعبة أولى قابلة للعب", large: "تطوير مرحلي + تحديثات ومتابعة إطلاق" },
    channel: { label: "إدارة قنوات", small: "خطة محتوى أسبوعين + عناوين وكلمات مفتاحية", medium: "خطة شهر + جدولة نشر + تقرير أداء", large: "إدارة شهرية مستمرة + تحسين بناءً على أرقام حقيقية" },
    product: { label: "منتجات رقمية", small: "منتج رقمي واحد: قالب أو حزمة محتوى + صفحة عرض", medium: "حزمة منتجات + تغليف بصري + صفحة بيع", large: "سلسلة منتجات + تحديثات وإصدارات جديدة" }
  };
  function render() {
    var plan = PLANS[svc.value];
    out.innerHTML = "<strong>المخرجات المقترحة:</strong> " + plan[size.value] +
      "<br><strong>الخطوة الجاية:</strong> سجّل طلبك، وهنرد خلال 24 ساعة عمل بعرض سعر ومدة مكتوبين. البداية والاستشارة مجانًا.";
    var cta = document.getElementById("est-cta");
    if (cta) cta.onclick = function () {
      var select = document.getElementById("f-service");
      var msg = document.getElementById("f-message");
      if (select) {
        for (var i = 0; i < select.options.length; i++) {
          if (select.options[i].text === plan.label) select.selectedIndex = i;
        }
      }
      if (msg && !msg.value) msg.value = "عايز " + plan.label + " — المخرجات المقترحة: " + plan[size.value] + ". هدفي وجمهوري: ";
    };
  }
  svc.addEventListener("change", render);
  size.addEventListener("change", render);
  render();
})();

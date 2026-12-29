// Negm Digital — client account (Supabase Auth) + dashboard logic.
// Passwords are handled by Supabase Auth only; this site never stores them.
(function () {
  "use strict";
  var cfg = window.ND_CONFIG || {};
  var ready = window.ND_BACKEND_READY;
  var client = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function note(id, msg, ok) {
    var el = $(id);
    if (!el) return;
    el.hidden = !msg;
    el.textContent = msg || "";
    el.className = ok ? "form-note ok-note" : "form-error";
  }

  function loadSupabase() {
    return new Promise(function (resolve, reject) {
      if (!ready) return reject(new Error("backend-not-configured"));
      if (window.supabase) return resolve(window.supabase);
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
      s.onload = function () { resolve(window.supabase); };
      s.onerror = reject;
      document.head.appendChild(s);
    }).then(function (lib) {
      client = lib.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      return client;
    });
  }
  window.ND_loadSupabase = loadSupabase;

  // ---------- Login / signup / reset page ----------
  var authForm = $("auth-form");
  if (authForm) {
    var mode = "login";
    var tabs = document.querySelectorAll("[data-auth-mode]");
    function setMode(m) {
      mode = m;
      tabs.forEach(function (t) {
        t.classList.toggle("active", t.dataset.authMode === m);
        t.setAttribute("aria-selected", String(t.dataset.authMode === m));
      });
      $("name-field").hidden = m !== "signup";
      $("password-field").hidden = m === "reset";
      $("auth-submit").textContent =
        m === "signup" ? "إنشاء حسابي" : m === "reset" ? "إرسال رابط الاستعادة" : "تسجيل الدخول";
      $("auth-title").textContent =
        m === "signup" ? "اعمل حساب عميل مجانًا" : m === "reset" ? "استعادة كلمة السر" : "تسجيل دخول العميل";
      note("auth-note", "");
    }
    tabs.forEach(function (t) {
      t.addEventListener("click", function () { setMode(t.dataset.authMode); });
    });
    if (location.hash === "#signup") setMode("signup");
    else if (location.hash === "#reset") setMode("reset");
    else setMode("login");

    if (!ready) {
      note("auth-note",
        "حسابات العملاء جاهزة في الموقع وتنتظر تفعيل قاعدة البيانات المجانية من إدارة الشركة. " +
        "لحد ما تتفعّل، سجّل طلبك من نموذج الطلب أو كلّمنا في الشات وهنرد عليك خلال " + cfg.REPLY_SLA + ".");
    }

    authForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = $("auth-email").value.trim();
      var password = $("auth-password").value;
      var name = $("auth-name").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        return note("auth-note", "اكتب بريدًا إلكترونيًا صحيحًا.");
      if (mode !== "reset" && password.length < 8)
        return note("auth-note", "كلمة السر لازم تكون 8 حروف على الأقل.");
      if (!ready)
        return note("auth-note", "التفعيل لسه ما اكتملش من إدارة الشركة. استخدم نموذج الطلب أو الشات دلوقتي وهنوصلك.");
      var btn = $("auth-submit");
      btn.disabled = true;
      loadSupabase().then(function (sb) {
        if (mode === "signup") {
          return sb.auth.signUp({
            email: email, password: password,
            options: { data: { full_name: name }, emailRedirectTo: location.origin + location.pathname.replace("login.html", "dashboard.html") }
          }).then(function (r) {
            if (r.error) throw r.error;
            note("auth-note", "اتعمل حسابك. لو وصلتك رسالة تأكيد على بريدك اضغط رابطها، وبعدين سجّل دخولك.", true);
          });
        }
        if (mode === "reset") {
          return sb.auth.resetPasswordForEmail(email, {
            redirectTo: location.origin + location.pathname
          }).then(function (r) {
            if (r.error) throw r.error;
            note("auth-note", "لو البريد ده مسجل عندنا، هيوصلك رابط استعادة كلمة السر.", true);
          });
        }
        return sb.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
          if (r.error) throw r.error;
          location.href = "dashboard.html";
        });
      }).catch(function (err) {
        note("auth-note", "حصلت مشكلة: " + (err && err.message ? err.message : "حاول تاني بعد شوية."));
      }).finally(function () { btn.disabled = false; });
    });
  }

  // ---------- Dashboard ----------
  var dash = $("dashboard");
  if (dash) {
    if (!ready) {
      $("dash-status").textContent =
        "لوحة العميل جاهزة وتنتظر تفعيل قاعدة البيانات المجانية من إدارة الشركة. " +
        "طلباتك الحالية توصلنا من نموذج الطلب والشات، وهنرد خلال " + cfg.REPLY_SLA + ".";
      return;
    }
    loadSupabase().then(function (sb) {
      return sb.auth.getSession().then(function (r) {
        var session = r.data.session;
        if (!session) { location.href = "login.html"; return null; }
        var user = session.user;
        $("dash-status").textContent = "أهلًا " + (user.user_metadata.full_name || user.email);
        $("logout-btn").hidden = false;
        $("logout-btn").addEventListener("click", function () {
          sb.auth.signOut().then(function () { location.href = "index.html"; });
        });
        return Promise.all([
          sb.from("service_requests").select("*").order("created_at", { ascending: false }),
          sb.from("messages").select("*").order("created_at", { ascending: true }).limit(200)
        ]).then(function (res) {
          renderRequests(res[0].data || []);
          renderMessages(res[1].data || []);
          subscribe(sb, user);
          wireForms(sb, user);
        });
      });
    }).catch(function () {
      $("dash-status").textContent = "تعذر تحميل لوحتك دلوقتي. حدّث الصفحة أو كلّمنا في الشات.";
    });
  }

  var STATUS_AR = {
    new: "جديد", replied: "تم الرد", quoted: "عرض سعر",
    in_progress: "قيد التنفيذ", closed: "مغلق"
  };
  function renderRequests(rows) {
    var box = $("my-requests");
    if (!rows.length) {
      box.innerHTML = "<p class='lead-sm'>لسه ما عندكش طلبات. ابعت أول طلب من النموذج اللي تحت.</p>";
      return;
    }
    box.innerHTML = rows.map(function (r) {
      return "<article class='card request-card'><div class='request-head'>" +
        "<strong>" + esc(r.service) + "</strong>" +
        "<span class='badge'>" + esc(STATUS_AR[r.status] || r.status) + "</span></div>" +
        "<p class='lead-sm'>الرقم المرجعي: <span dir='ltr'>" + esc(r.reference) + "</span> · " +
        new Date(r.created_at).toLocaleDateString("ar-EG") + "</p>" +
        "<p>" + esc(r.details) + "</p></article>";
    }).join("");
  }
  function renderMessages(rows) {
    var box = $("my-messages");
    if (!rows.length) {
      box.innerHTML = "<p class='lead-sm'>مفيش رسائل لسه. اكتب أول رسالة وهنرد خلال " + esc(cfg.REPLY_SLA) + ".</p>";
      return;
    }
    box.innerHTML = rows.map(function (m) {
      var mine = m.sender_role === "client";
      return "<div class='msg " + (mine ? "msg-me" : "msg-team") + "'><p>" + esc(m.body) + "</p>" +
        "<small>" + (mine ? "أنت" : "فريق نجم ديجيتال") + " · " +
        new Date(m.created_at).toLocaleString("ar-EG") + "</small></div>";
    }).join("");
    box.scrollTop = box.scrollHeight;
  }
  function subscribe(sb, user) {
    sb.channel("my-messages")
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: "client_id=eq." + user.id },
        function () {
          sb.from("messages").select("*").order("created_at", { ascending: true }).limit(200)
            .then(function (r) { renderMessages(r.data || []); });
        })
      .subscribe();
  }
  function wireForms(sb, user) {
    var reqForm = $("new-request-form");
    if (reqForm) reqForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var ref = "ND-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" +
        Math.random().toString(36).slice(2, 6).toUpperCase();
      sb.from("service_requests").insert({
        client_id: user.id, reference: ref,
        service: $("nr-service").value, details: $("nr-details").value.trim(),
        budget: $("nr-budget").value || null
      }).then(function (r) {
        if (r.error) return note("dash-note", "تعذر إرسال الطلب: " + r.error.message);
        note("dash-note", "وصل طلبك برقم مرجعي " + ref + ". هنرد خلال " + cfg.REPLY_SLA + ".", true);
        reqForm.reset();
        sb.from("service_requests").select("*").order("created_at", { ascending: false })
          .then(function (x) { renderRequests(x.data || []); });
      });
    });
    var msgForm = $("new-message-form");
    if (msgForm) msgForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var body = $("nm-body").value.trim();
      if (!body) return;
      sb.from("messages").insert({ client_id: user.id, sender_role: "client", body: body })
        .then(function (r) {
          if (r.error) return note("dash-note", "تعذر إرسال الرسالة: " + r.error.message);
          msgForm.reset();
        });
    });
  }
})();

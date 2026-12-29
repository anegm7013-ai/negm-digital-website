// Negm Digital — in-site chat.
// Instant rule-based replies work immediately for every visitor.
// When Supabase is configured and the client is signed in, messages are
// saved to the database and team replies arrive live (Realtime).
(function () {
  "use strict";
  var cfg = window.ND_CONFIG || {};
  var ready = window.ND_BACKEND_READY;

  var launcher = document.createElement("button");
  launcher.className = "chat-launcher";
  launcher.type = "button";
  launcher.setAttribute("aria-label", "افتح شات نجم ديجيتال");
  launcher.innerHTML = "<span aria-hidden='true'>✦</span> كلّمنا دلوقتي";
  document.body.appendChild(launcher);

  var panel = document.createElement("section");
  panel.className = "chat-panel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "شات دعم نجم ديجيتال");
  panel.innerHTML =
    "<header class='chat-head'><div><strong>فريق نجم ديجيتال</strong>" +
    "<small>رد فوري للأسئلة الشائعة · رد بشري/فريق خلال " + cfg.REPLY_SLA + "</small></div>" +
    "<button type='button' class='chat-close' aria-label='إغلاق الشات'>×</button></header>" +
    "<div class='chat-log' id='chat-log' role='log' aria-live='polite'></div>" +
    "<div class='chat-quick'>" +
    "<button type='button' data-q='الأسعار والباقات'>الأسعار</button>" +
    "<button type='button' data-q='عايز أطلب خدمة'>أطلب خدمة</button>" +
    "<button type='button' data-q='مدة التنفيذ'>مدة التنفيذ</button>" +
    "<button type='button' data-q='أكلم موظف دعم'>موظف دعم</button></div>" +
    "<form class='chat-form' id='chat-form'>" +
    "<input id='chat-input' type='text' autocomplete='off' maxlength='1000' " +
    "placeholder='اكتب سؤالك هنا…' aria-label='رسالتك'>" +
    "<button class='btn btn-primary' type='submit'>ابعت</button></form>";
  document.body.appendChild(panel);

  var log = panel.querySelector("#chat-log");
  var greeted = false;
  var sbClient = null, sbUser = null;

  function addMsg(text, who) {
    var div = document.createElement("div");
    div.className = "msg " + (who === "me" ? "msg-me" : "msg-team");
    var p = document.createElement("p");
    p.textContent = text;
    div.appendChild(p);
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function replyFor(text) {
    var t = text.toLowerCase();
    if (/(سعر|أسعار|باق|تكلف|كام|price|cost)/.test(t))
      return "البداية مجانية: استشارة وتحديد نطاق وعرض سعر ومدة مكتوبين من غير التزام. " +
        "السعر النهائي بيتبني على مخرجات مشروعك الحقيقية عشان ما نديكش رقم وهمي. " +
        "احكي لي خدمتك في سطرين أو سجّل طلبك من نموذج «اطلب خدمة» وهنبعت لك العرض خلال " + cfg.REPLY_SLA + ".";
    if (/(اطلب|طلب|ابدأ|خدمة|order|start)/.test(t))
      return "تمام، دي خطوتك الجاية: اضغط «اطلب خدمة» واملأ النموذج، هتاخد رقم مرجعي فورًا وتأكيد على بريدك. " +
        "ولو عملت حساب عميل هتتابع طلبك ورسائلك من لوحتك. الاستشارة الأولى مجانية.";
    if (/(مدة|وقت|تسليم|امتى|deadline|long)/.test(t))
      return "المدة بتتحدد في العرض المكتوب قبل ما نبدأ، حسب حجم المخرجات. " +
        "الرد الأولي على أي طلب أو رسالة خلال " + cfg.REPLY_SLA + ".";
    if (/(موظف|دعم|إنسان|بشري|شكوى|human|support)/.test(t))
      return "حوّلتك لفريق الدعم. اكتب تفاصيلك هنا أو سجّل طلبك برقم مرجعي، " +
        "وهيرد عليك موظف الدعم خلال " + cfg.REPLY_SLA + "، وأي سعر نهائي أو تعاقد بيتصعّد للإدارة قبل أي التزام.";
    if (/(حساب|تسجيل|دخول|login|account)/.test(t))
      return "تقدر تعمل حساب عميل مجانًا من «حساب جديد» فوق، وبعد الدخول هتلاقي طلباتك وحالاتها ورسائلك في لوحتك. " +
        (ready ? "" : "الحسابات جاهزة وتنتظر تفعيل قاعدة البيانات من الإدارة، ولحد ما تتفعّل طلبك من النموذج والشات شغالين عادي.");
    if (/(asmr|فيديو|قناة|تيك|يوتيوب)/.test(t))
      return "بننتج محتوى ASMR وفيديو عمودي للمنصات، وندير قنوات بخطة محتوى وجدولة ومتابعة أداء. " +
        "شوف نماذج الأعمال في الصفحة، أو سجّل طلبك وهنقترح أصغر بداية قابلة للقياس.";
    if (/(هوية|شعار|لوجو|تصميم|سوشيال)/.test(t))
      return "بنعمل هوية بصرية كاملة: شعار وألوان وخطوط وقوالب سوشيال وأغلفة قنوات. " +
        "سجّل طلبك واكتب اسم مشروعك وجمهورك وهنرد بخطوة أولى عملية.";
    if (/(لعبة|موقع|تطوير|game|web)/.test(t))
      return "بنطوّر ألعابًا ومواقع بسيطة سريعة ومتجاوبة، من النموذج الأولي لحد الإطلاق. " +
        "احكي فكرتك في طلبك وهنحدد أصغر نسخة قابلة للتجربة.";
    if (/(سلام|مرحب|أهلا|هاي|hello|hi)/.test(t))
      return "أهلًا بيك في نجم ديجيتال. أقدر أساعدك في الأسعار وطلب خدمة ومدة التنفيذ، أو أكتب «موظف دعم» وأحوّلك للفريق.";
    return "وصلت رسالتك. عشان نرد رد مفيد، اكتب الخدمة اللي محتاجها وهدفك في سطرين، " +
      "أو سجّل طلبك من نموذج «اطلب خدمة» برقم مرجعي. فريق الدعم بيرد خلال " + cfg.REPLY_SLA + ".";
  }

  function persist(text) {
    if (!ready || !window.ND_loadSupabase) return;
    window.ND_loadSupabase().then(function (sb) {
      sbClient = sb;
      return sb.auth.getSession();
    }).then(function (r) {
      sbUser = r.data.session && r.data.session.user;
      if (!sbUser) return;
      return sbClient.from("messages").insert({
        client_id: sbUser.id, sender_role: "client", body: text
      });
    }).catch(function () { /* chat still works locally */ });
  }

  function handle(text) {
    addMsg(text, "me");
    persist(text);
    setTimeout(function () { addMsg(replyFor(text), "team"); }, 450);
  }

  launcher.addEventListener("click", function () {
    panel.hidden = !panel.hidden;
    if (!panel.hidden && !greeted) {
      greeted = true;
      addMsg("أهلًا بيك في نجم ديجيتال ✦ أنا مساعد الفريق. اسألني عن الأسعار أو اطلب خدمة، " +
        "ولو عايز موظف دعم اكتب «موظف دعم». الرد الأولي خلال " + cfg.REPLY_SLA + ".", "team");
    }
    if (!panel.hidden) panel.querySelector("#chat-input").focus();
  });
  panel.querySelector(".chat-close").addEventListener("click", function () { panel.hidden = true; });
  panel.querySelectorAll("[data-q]").forEach(function (b) {
    b.addEventListener("click", function () { handle(b.dataset.q); });
  });
  panel.querySelector("#chat-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var input = panel.querySelector("#chat-input");
    var text = input.value.trim();
    if (!text) return;
    input.value = "";
    handle(text);
  });
})();

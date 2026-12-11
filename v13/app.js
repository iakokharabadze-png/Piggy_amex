/* Surprise piggy bank: every card payment puts a little aside on a hidden account.
   The amount is never shown until it reaches the goal; then the home screen reveals a surprise. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function fmt(n) { return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  var MERCHANTS = [
    ["ყავის სახლი", "ყ", 4.60], ["Glovo", "G", 23.35], ["ტაქსი", "ტ", 7.80], ["სუპერმარკეტი", "ს", 36.15],
    ["აფთიაქი", "ა", 12.70], ["კინოთეატრი", "კ", 18.00], ["წიგნის მაღაზია", "წ", 27.40], ["საცხობი", "ს", 3.25],
    ["ბენზინგასამართი", "ბ", 61.90], ["რესტორანი", "რ", 48.30]
  ];

  // A quote about treating yourself, chosen by the customer's gender (the bank knows it), random within the set
  var QUOTES = {
    f: [
      ["როცა რაღაც ძალიან გინდა, მთელი სამყარო გეხმარება, რომ აიხდინო.", "პაულო კოელიო"],
      ["თამამად იარე შენი ოცნებებისკენ და იცხოვრე ის ცხოვრება, რომელიც წარმოიდგინე.", "ჰენრი დევიდ თორო"],
      ["საკუთარი თავის სიყვარული მთელი ცხოვრების რომანის დასაწყისია.", "ოსკარ უაილდი"]
    ],
    m: [
      ["შენი ცხოვრების ბედნიერება შენი ფიქრების ხარისხზეა დამოკიდებული.", "მარკუს ავრელიუსი"],
      ["როგორც კი საკუთარ თავს ენდობი, მაშინვე გეცოდინება, როგორ იცხოვრო.", "იოჰან ვოლფგანგ გოეთე"],
      ["ენდე საკუთარ თავს: ყველა გული ამ რკინის სიმზე ჟღერს.", "რალფ უოლდო ემერსონი"]
    ]
  };
  var gender = "f";
  $$("#demo-gender .bog-segment").forEach(function (b) {
    b.addEventListener("click", function () { gender = b.getAttribute("data-gender"); });
  });

  var state = { on: false, rule: "round", goal: 200, balance: 12500, saved: 0, items: [], tx: [], next: 0, ready: false, seen: false };

  function skim(amount) {
    if (state.rule === "fixed") return 1;
    if (state.rule === "percent") return Math.round(amount * 3) / 100;
    var up = Math.ceil(amount) - amount;
    return Math.round((up === 0 ? 1 : up) * 100) / 100;
  }

  /* ---------------- Setup ---------------- */
  var HINTS = {
    round: "ხურდას გადავდებთ: 4.60 ₾-ის გადახდისას 5.00 ₾-მდე დავამრგვალებთ და 0.40 ₾ ყულაბაში წავა.",
    fixed: "ყოველი გადახდისას 1.00 ₾-ს გადავდებთ.",
    percent: "ყოველი გადახდის 3%-ს გადავდებთ: 20.00 ₾-ზე 0.60 ₾-ს."
  };
  $$("#rule-switch .bog-segment").forEach(function (b) {
    b.addEventListener("click", function () { state.rule = b.getAttribute("data-rule"); $("#rule-hint").textContent = HINTS[state.rule]; });
  });
  $$("#goal-switch .bog-segment").forEach(function (b) {
    b.addEventListener("click", function () { state.goal = +b.getAttribute("data-goal"); });
  });
  function turnOn() {
    state.on = true;
    // Success on the dashboard first, then the surprise pops up (demo: the weeks of card payments are skipped, no push)
    renderHome();
    goHome();
    $("#s-home .screen__body").scrollTop = 0;
    BOG.toast({ status: "positive", title: "სიურპრიზის ყულაბა", text: "სიურპრიზის ყულაბა წარმატებით გააქტიურდა" });
    demoState();
    // After the success: fade to black, "a few weeks later", fade back into the app with the surprise open
    setTimeout(timeSkip, 2500);
  }
  $("#setup-on").addEventListener("click", function () {
    var btn = this;
    btn.setAttribute("data-state", "loading");
    setTimeout(function () { btn.removeAttribute("data-state"); turnOn(); }, 600);
  });
  // One-tap activation from the Bottom Sheet: defaults (round-up, 200 ₾); the full setup is one tap away
  $("#sheet-on").addEventListener("click", function () {
    var btn = this;
    btn.setAttribute("data-state", "loading");
    setTimeout(function () { btn.removeAttribute("data-state"); BOG.closeSheet("activate-sheet"); turnOn(); }, 600);
  });
  $("#sheet-edit").addEventListener("click", function () { BOG.closeSheet("activate-sheet"); setTimeout(function () { show("s-setup"); }, 250); });

  var skip = $("#time-skip");
  function timeSkip() {
    $$(".bog-toast-region .bog-feedback__close").forEach(function (b) { b.click(); });
    skip.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { skip.setAttribute("data-in", ""); }); });
    setTimeout(function () {
      fillToGoal(true); renderHome(); demoState(); openReveal();
      skip.removeAttribute("data-in");
      setTimeout(function () { skip.hidden = true; }, 600);
    }, 3000);
  }

  /* ---------------- Home ---------------- */
  function renderHome() {
    $$('[data-bind="balance"]').forEach(function (el) { el.textContent = fmt(state.balance); });
    var list = $("#h-transactions");
    list.innerHTML = state.tx.slice(0, 5).map(function (t) {
      return '<div class="bog-list-item">' +
        '<span class="bog-avatar" data-size="40">' + t.initial + '</span>' +
        '<span class="bog-list-item__content"><span class="bog-list-item__label">' + t.name + '</span><span class="bog-list-item__secondary">ბარათით გადახდა</span></span>' +
        '<span class="bog-list-item__end"><span class="bog-list-item__value">-' + fmt(t.amount) + ' ₾</span></span></div>';
    }).join("");
    $("#h-today").classList.toggle("ss-hidden", state.tx.length === 0);
    // While collecting, nothing on the home screen hints at the piggy bank; the banner appears only when it's ready
    $("#h-surprise").classList.toggle("ss-hidden", !state.ready);
    $$('[data-bind="saved"]').forEach(function (el) { el.textContent = fmt(state.saved); });
    $("#h-nav-gift").classList.toggle("ss-hidden", !state.ready);
    var act = $("#h-activate"); if (act) act.classList.toggle("ss-hidden", state.on);
  }

  var quiet = false; // true while the demo fills the piggy bank silently
  function pay(n) {
    if (!state.on) { BOG.toast({ status: "info", title: "ჯერ ჩართე სიურპრიზის ყულაბა" }); return; }
    var becameReady = false;
    for (var i = 0; i < n; i++) {
      var m = MERCHANTS[state.next++ % MERCHANTS.length];
      var s = skim(m[2]);
      state.balance -= m[2] + s;
      state.saved = Math.round((state.saved + s) * 100) / 100;
      state.tx.unshift({ name: m[0], initial: m[1], amount: m[2] });
      state.items.unshift({ name: m[0], initial: m[1], amount: m[2], skim: s });
      if (!state.ready && state.saved >= state.goal) { state.ready = true; becameReady = true; }
    }
    renderHome();
    if (becameReady && !quiet) {
      if (stack[stack.length - 1] !== "s-home") goHome();
      var body = $("#s-home .screen__body");
      setTimeout(function () { body.scrollTo({ top: Math.max(0, $("#h-surprise").offsetTop - 160), behavior: "smooth" }); }, 100);
      setTimeout(showPush, 500);
      autoEnter = setTimeout(function () { if (!state.seen) enterApp(); }, 3000);
    }
    demoState();
  }

  /* ---------------- Push notification ---------------- */
  var push = $("#push"), pushTimer, autoEnter;
  function showPush() {
    clearTimeout(pushTimer);
    $$(".bog-toast-region .bog-feedback__close").forEach(function (b) { b.click(); });
    push.hidden = false;
    push.classList.remove("ss-push--in"); void push.offsetWidth; push.classList.add("ss-push--in");
    pushTimer = setTimeout(hidePush, 7000);
  }
  function hidePush() {
    clearTimeout(pushTimer);
    push.classList.remove("ss-push--in");
    setTimeout(function () { push.hidden = true; }, 300);
  }
  push.addEventListener("click", enterApp);

  /* ---------------- Entering the mobile bank ----------------
     The first time the customer opens the app after the goal is reached, the surprise pops up by itself.
     Closing it leaves the card on the home screen; it doesn't pop up again until the next surprise. */
  function enterApp() {
    clearTimeout(autoEnter);
    hidePush();
    $$(".bog-toast-region .bog-feedback__close").forEach(function (b) { b.click(); });
    if (stack[stack.length - 1] !== "s-home") goHome();
    $("#s-home .screen__body").scrollTop = 0;
    if (state.ready && !state.seen) setTimeout(openReveal, 700);
  }

  // Surprise card: the card opens the surprise, its button moves the money straight to the account
  $("#h-surprise").addEventListener("click", function (e) { if (e.target.closest("#h-transfer")) return; if (state.ready) openReveal(); });
  // Figma note: "გადარიცხვის გვერდი უნდა გაიხსნას" — the card's button opens the transfer page
  $("#h-transfer").addEventListener("click", function () { if (state.ready) { state.seen = true; pickAccount(); } });
  $("#h-nav-gift").addEventListener("click", function (e) { e.preventDefault(); if (state.ready) openReveal(); });

  /* ---------------- Reveal ---------------- */
  function openReveal() {
    state.seen = true;
    var amountEl = $("#r-amount");
    amountEl.textContent = fmt(state.saved);
    $("#r-support").textContent = state.items.length + " გადახდიდან";
    var set = QUOTES[gender], q = set[Math.floor(Math.random() * set.length)];
    $("#r-quote").textContent = "„" + q[0] + "“";
    $("#r-quote-author").textContent = q[1];
    $$(".bog-toast-region .bog-feedback__close").forEach(function (b) { b.click(); });
    show("s-reveal");
    var page = $("#s-reveal .bog-result-page");
    if (BOG.resultIn) BOG.resultIn(page);
    // the amount rolls up from zero once the gift has landed
    setTimeout(function () { if (BOG.odometer) BOG.odometer(amountEl, fmt(state.saved).replace(/\d/g, "0"), fmt(state.saved)); }, 450);
  }

  function collect(btn, amount) {
    btn.setAttribute("data-state", "loading");
    setTimeout(function () {
      btn.removeAttribute("data-state");
      $("#d-amount").textContent = fmt(amount);
      state.balance += amount;
      state.saved = Math.round((state.saved - amount) * 100) / 100;
      state.items = []; state.ready = false; state.seen = false;
      renderHome();
      show("s-done");
      if (BOG.resultIn) BOG.resultIn($("#s-done .bog-result-page"));
      demoState();
    }, 700);
  }
  $("#r-account").addEventListener("click", function () { pickAccount(); });

  /* ---------------- ანგარიშზე გადატანა (own-account transfer) ----------------
     Both "ანგარიშზე გადატანა" (surprise) and "გადარიცხვა" (home card) open it; the whole surprise is moved. */
  var toSelect = $("#t-to");
  function pickAccount() { show("s-transfer"); }
  $("#t-back").addEventListener("click", function () { show(stack[stack.length - 2], true); });
  // "To" account chosen on the picker page: show its name, balance and card on the Select
  toSelect.addEventListener("change", function (e) {
    var p = $('#p-collect .bog-picker[data-value="' + e.detail.value + '"]');
    $(".bog-select__label", toSelect).innerHTML = p.getAttribute("data-label") + (p.hasAttribute("data-fav") ? '<span class="bog-select__fav"></span>' : "");
    $(".bog-select__value", toSelect).textContent = $(".bog-amount__value", p).textContent + " ₾";
    $(".bog-card-art img", toSelect).src = p.getAttribute("data-media");
  });
  $("#t-submit").addEventListener("click", function () { collect(this, state.saved); });

  /* ---------------- Navigation ---------------- */
  var stack = ["s-home"];
  function show(id, back) {
    var cur = document.getElementById(stack[stack.length - 1]), next = document.getElementById(id);
    if (!next || !cur || cur === next) return;
    if (back) stack.pop(); else stack.push(id);
    next.hidden = false;
    next.setAttribute("data-anim", back ? "in-left" : "in-right");
    next.style.zIndex = back ? 1 : 2; cur.style.zIndex = back ? 2 : 1;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      next.removeAttribute("data-anim");
      if (back) cur.setAttribute("data-anim", "in-right");
    }); });
    setTimeout(function () { cur.hidden = true; cur.removeAttribute("data-anim"); }, 340);
    var body = next.querySelector(".screen__body"); if (body && !back) body.scrollTop = 0;
  }
  function goHome() {
    var cur = document.getElementById(stack[stack.length - 1]);
    if (cur && cur.id === "s-home") return;
    stack = ["s-home", cur.id];
    $$(".screen").forEach(function (s) { if (s !== cur && s.id !== "s-home") s.hidden = true; });
    show("s-home", true);
  }
  document.addEventListener("click", function (e) {
    var to = e.target.closest("[data-to]");
    if (to && to.getAttribute("data-to") === "s-home") goHome();
  });

  /* ---------------- Demo panel ---------------- */
  function demoState() {
    var el = $("#demo-state");
    if (!state.on) { el.textContent = "ჯერ ჩართე სიურპრიზის ყულაბა."; return; }
    el.textContent = "ფარულად დაგროვდა: " + fmt(state.saved) + " / " + state.goal + " ₾ (მომხმარებელი ამას ვერ ხედავს)";
  }
  $("#demo-pay1").addEventListener("click", function () { pay(1); });
  $("#demo-pay5").addEventListener("click", function () { pay(50); });
  $("#demo-open").addEventListener("click", enterApp);
  $("#demo-reset").addEventListener("click", function () { location.reload(); });
  // Demo: tapping "მთავარი" in the Tab Bar starts the whole flow again from the beginning
  $('.bog-tabbar__item[data-page="home"]').addEventListener("click", function (e) { e.preventDefault(); location.reload(); });
  // Skip ahead: turn the piggy bank on if needed and pay until the goal is reached
  $("#demo-ready").addEventListener("click", function () {
    if (!state.on) { state.on = true; renderHome(); }
    goHome();
    if (state.ready) { goHome(); return; }
    fillToGoal();
  });
  function fillToGoal(silent) {
    if (!state.on || state.ready) return;
    quiet = !!silent;
    var guard = 0;
    while (state.saved < state.goal - 1.2 && guard++ < 3000) pay(1);
    while (!state.ready && guard++ < 3100) pay(1);
    quiet = false;
  }

  // On a phone the panel is hidden: the Pay action item stands in for a month of card payments
  // Home Banner → setup (× closes the banner; bog-ui.js removes it)
  $("#h-activate").addEventListener("click", function (e) {
    if (e.target.closest(".bog-banner__close")) return;
    e.preventDefault();
    BOG.openSheet("activate-sheet", this);
  });

  $("#h-pay").addEventListener("click", function () { pay(50); });

  renderHome();
  demoState();
})();

/* Piggy bank v11 (copy of v10) — one card selector + AmEx toggle; AmEx round-ups are charged to any selected card with money. Components and their behaviour come from bog-ui. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // amex: AmEx round-ups on. They have no account of their own: each one is charged to whichever selected card has enough money.
  var state = { amount: null, cards: [], cardPicked: false, amex: false };

  /* ---------------- Amount chips (single choice) ---------------- */
  $("#amount-chips").addEventListener("click", function (e) {
    var chip = e.target.closest(".bog-chip");
    if (!chip) return;
    var group = this;
    // after bog-ui's own toggle (its listener sits on document)
    setTimeout(function () {
      $$(".bog-chip", group).forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
    }, 0);
    state.amount = chip.getAttribute("data-amount");
    renderStart();
  });

  /* ---------------- Start screen ---------------- */
  var cardSelect = $("#card-select");

  function renderStart() {
    // Before a pick: "აირჩიე ანგარიში". One: "არჩეული ანგარიში" (+ star for the favourite) and its balance.
    // Several: "არჩეული ანგარიშები" + count badge, the names below, the cards stacked
    var picked = state.cards.map(cardInfo), many = state.cardPicked && picked.length > 1;
    $("#card-select-label").textContent = !state.cardPicked ? "აირჩიე ანგარიში" : many ? "არჩეული ანგარიშები" : "არჩეული ანგარიში";
    $("#card-select-fav").classList.toggle("pig-hidden", !state.cardPicked || many || !picked[0].fav);
    $("#card-select-count").textContent = many ? (picked.length > 99 ? "99+" : picked.length) : "";
    $("#card-select-count").classList.toggle("pig-hidden", !many);
    $(".bog-select__value", cardSelect).textContent = !state.cardPicked ? "" : many
      ? picked.map(function (c) { return c.label; }).join(", ")
      : money(picked[0].balance);
    // No card chosen yet: no card visual
    $(".pig-card-stack", cardSelect).classList.toggle("pig-hidden", !state.cardPicked);
    if (picked[0]) $(".pig-card-stack__front img", cardSelect).src = picked[0].media;
    if (many) $(".pig-card-stack__back img", cardSelect).src = picked[1].media;
    $(".pig-card-stack__back", cardSelect).classList.toggle("pig-hidden", !many);

    // The AmEx toggle appears only once an account is chosen
    showAmexSection(state.cardPicked);
    $("#amex-toggle").checked = state.amex;

    var ready = !!state.amount && state.cards.length > 0;
    $("#start-next").disabled = !ready;
  }

  /* AmEx section in / out: fade + scale (in: 0.95 → 1, out: 1 → 0.95). No motion when the user asks for reduced motion. */
  var EASE = "cubic-bezier(0.33, 0, 0.16, 1)";
  function showAmexSection(show) {
    var el = $("#amex-section"), shown = !el.classList.contains("pig-hidden");
    if (show === shown && !el._leaving) return;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (el._anim) { el._anim.cancel(); el._anim = null; }
    el._leaving = false;
    if (show) {
      el.classList.remove("pig-hidden");
      if (!still) el._anim = el.animate({ opacity: [0, 1], transform: ["scale(0.95)", "scale(1)"] }, { duration: 300, delay: 200, easing: EASE, fill: "backwards" });  // starts once the account page has slid away
    } else if (still) {
      el.classList.add("pig-hidden");
    } else {
      el._leaving = true;
      el._anim = el.animate({ opacity: [1, 0], transform: ["scale(1)", "scale(0.95)"] }, { duration: 200, easing: EASE, fill: "forwards" });
      el._anim.onfinish = function () { el.classList.add("pig-hidden"); el._anim.cancel(); el._anim = null; el._leaving = false; };
    }
  }

  /* ---------------- Account picker: several accounts at once ----------------
     bog-ui's Account Picker Page is single-select, so this page handles its own taps and "არჩევა". */
  var cardsPage = $("#p-cards");
  function pickerOf(v) { return $('.bog-picker[data-value="' + v + '"]', cardsPage); }
  function cardInfo(v) {
    var p = pickerOf(v);
    return { value: v, label: p.getAttribute("data-label"), media: p.getAttribute("data-media"), fav: p.hasAttribute("data-fav"),
             balance: parseFloat(p.getAttribute("data-balance").replace(/[^0-9.]/g, "")) };
  }
  function money(n) { return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₾"; }
  function markPicked(list) {
    $$(".bog-picker[data-value]", cardsPage).forEach(function (p) {
      p.toggleAttribute("data-selected", list.indexOf(p.getAttribute("data-value")) > -1);
      p.removeAttribute("data-validation");
    });
  }

  function showCardsError(on) { $("#cards-error").classList.toggle("pig-hidden", !on); }

  // Opening the page: show every card that is already chosen (bog-ui marks only one)
  $(".bog-select__box", cardSelect).addEventListener("click", function () {
    setTimeout(function () { markPicked(state.cards); showCardsError(false); }, 0);
  });

  // Capture phase, so bog-ui's single-select handler never sees these taps
  document.addEventListener("click", function (e) {
    if (!cardsPage.contains(e.target)) return;
    var box = e.target.closest(".bog-picker__box");
    if (box) {
      e.stopPropagation();
      var p = box.closest(".bog-picker");
      p.toggleAttribute("data-selected");
      showCardsError(false);
      $$(".bog-picker[data-value]", cardsPage).forEach(function (o) { o.removeAttribute("data-validation"); });
      return;
    }
    if (e.target.closest("[data-page-choose]")) {
      var chosen = $$(".bog-picker[data-value][data-selected]", cardsPage).map(function (p) { return p.getAttribute("data-value"); });
      e.stopPropagation();                   // bog-ui would mark the accounts red; here only the Feedback shows
      if (!chosen.length) { showCardsError(true); return; }
      state.cards = chosen;
      state.cardPicked = true;
      BOG.closeAccountPage(cardsPage);
      renderStart();
    }
  }, true);

  /* ---------------- AmEx: toggle → sheet ---------------- */
  function removeAmex() {
    state.amex = false;
    renderStart();
    BOG.toast({ status: "positive", title: "AmEx მოიხსნა", text: "შეგროვება მხოლოდ არჩეული ანგარიშებიდან გაგრძელდება" });
  }
  // The sheet spells out where each AmEx round-up comes from: the favourite account first (else the first one chosen),
  // then the other chosen accounts; with no money on any of them, nothing goes to the piggy bank that time
  function amexNote() {
    var picked = state.cards.map(cardInfo);
    var fav = picked.filter(function (c) { return c.fav; })[0];
    var first = fav || picked[0];
    var none = " თუ არცერთზე არ იქნება საკმარისი თანხა, ყულაბაში არაფერი ჩაირიცხება";
    if (picked.length === 1) return "თანხა ჩამოიჭრება " + first.label + " ანგარიშიდან." + none.replace("არცერთზე", "მასზე");
    return "თანხა ჯერ " + (fav ? "რჩეული" : first.label) + " ანგარიშიდან ჩამოიჭრება, ხოლო თუ მასზე საკმარისი თანხა არ არის — სხვა არჩეული ანგარიშიდან. თუ არცერთზე არ არის, ყულაბაში არაფერი ჩაირიცხება";
  }
  var amexConfirmed = false;
  $("#amex-toggle").addEventListener("change", function () {
    if (this.checked) { amexConfirmed = false; $("#amex-sheet-note").textContent = amexNote(); BOG.openSheet("amex-sheet", this); }
    else removeAmex();
  });
  $("#amex-confirm").addEventListener("click", function () {
    amexConfirmed = true;
    state.amex = true;
    BOG.closeSheet($("#amex-sheet"));
    renderStart();
    // Feedback once the sheet has slid away
    setTimeout(function () {
      BOG.toast({ status: "positive", title: "AmEx დაემატა", text: "AmEx-ით გადახდისას ყულაბაში იმავე თანხას გადავრიცხავთ" });
    }, 300);
  });
  // Sheet closed without "დამატება" (×, overlay, swipe): the toggle goes back off
  $("#amex-sheet").addEventListener("sheetclose", function () {
    if (!amexConfirmed && !state.amex) renderStart();
  });

  // The flow in this design ends here: the summary is the next design
  $("#start-next").addEventListener("click", function () {
    BOG.toast({ status: "info", title: "პროტოტიპი", text: "შეჯამების ეკრანი ამ დიზაინში არ არის" });
  });
  $("#start-close").addEventListener("click", function () {
    BOG.toast({ status: "info", title: "პროტოტიპი", text: "დახურვა აქ არაფერს აკეთებს" });
  });

  renderStart();
})();

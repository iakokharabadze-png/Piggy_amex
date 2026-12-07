/* Piggy bank v9 (from v7, AmEx toggle) — one card selector + AmEx with its own debit account. Components and their behaviour come from bog-ui. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // amexDebit: the account the AmEx round-ups are charged to. Defaults to the favourite (multi-currency) account.
  var DEFAULT_DEBIT = { value: "a1", label: "Multi-currency Account" };
  var state = { amount: null, cards: [], cardPicked: false, amex: false, amexDebit: DEFAULT_DEBIT.value, amexDebitLabel: DEFAULT_DEBIT.label };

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
    // Before a pick: "აირჩიე ბარათი". After: the card name(s) on top, the balance below
    // (one card: its balance; several: their total)
    // Several: "არჩეული ბარათები" + count badge on top, the card names below, the cards stacked
    var picked = state.cards.map(cardInfo), many = state.cardPicked && picked.length > 1;
    $("#card-select-label").textContent = !state.cardPicked ? "აირჩიე ბარათი" : many ? "არჩეული ბარათები" : picked[0].label;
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

    $("#amex-toggle").checked = state.amex;
    $("#amex-select").classList.toggle("pig-hidden", !state.amex);
    setAmexDebitSelect();

    var ready = !!state.amount && state.cards.length > 0 && (!state.amex || !!state.amexDebit);
    $("#start-next").disabled = !ready;
  }

  /* ---------------- Card picker: several cards at once (AmEx stays single) ----------------
     bog-ui's Account Picker Page is single-select, so this page handles its own taps and "არჩევა". */
  var cardsPage = $("#p-cards");
  function pickerOf(v) { return $('.bog-picker[data-value="' + v + '"]', cardsPage); }
  function cardInfo(v) {
    var p = pickerOf(v);
    return { value: v, label: p.getAttribute("data-label"), media: p.getAttribute("data-media"),
             balance: parseFloat(p.getAttribute("data-balance").replace(/[^0-9.]/g, "")) };
  }
  function money(n) { return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₾"; }
  function markPicked(list) {
    $$(".bog-picker[data-value]", cardsPage).forEach(function (p) {
      p.toggleAttribute("data-selected", list.indexOf(p.getAttribute("data-value")) > -1);
      p.removeAttribute("data-validation");
    });
  }

  // Opening the page: show every card that is already chosen (bog-ui marks only one)
  $(".bog-select__box", cardSelect).addEventListener("click", function () {
    setTimeout(function () { markPicked(state.cards); }, 0);
  });

  // Capture phase, so bog-ui's single-select handler never sees these taps
  document.addEventListener("click", function (e) {
    if (!cardsPage.contains(e.target)) return;
    var box = e.target.closest(".bog-picker__box");
    if (box) {
      e.stopPropagation();
      var p = box.closest(".bog-picker");
      p.toggleAttribute("data-selected");
      $$(".bog-picker[data-value]", cardsPage).forEach(function (o) { o.removeAttribute("data-validation"); });
      return;
    }
    if (e.target.closest("[data-page-choose]")) {
      var chosen = $$(".bog-picker[data-value][data-selected]", cardsPage).map(function (p) { return p.getAttribute("data-value"); });
      if (!chosen.length) return;            // nothing chosen: bog-ui shows its error
      e.stopPropagation();
      state.cards = chosen;
      state.cardPicked = true;
      BOG.closeAccountPage(cardsPage);
      renderStart();
    }
  }, true);

  /* ---------------- AmEx selector → its page: the card it is charged to, and removal ---------------- */
  var amexDebitSelect = $("#amex-select");

  // The select always shows AmEx itself; its data-value is the debit card, so the page opens with that card picked
  function setAmexDebitSelect() {
    if (state.amexDebit) amexDebitSelect.setAttribute("data-value", state.amexDebit); else amexDebitSelect.removeAttribute("data-value");
    // AmEx card name on top, its balance below
    $(".bog-select__label", amexDebitSelect).textContent = "American Express Green ••6789";
    $(".bog-select__value", amexDebitSelect).textContent = "5,000.00 ₾";
    $("#amex-select-msg").textContent = state.amexDebit
      ? "ჩამოიჭრება: " + state.amexDebitLabel
      : "შეეხე და აირჩიე ჩამოჭრის ანგარიში";
  }

  amexDebitSelect.addEventListener("change", function (e) {
    state.amexDebit = e.detail.value;
    state.amexDebitLabel = e.detail.label;
    renderStart();
  });

  /* ---------------- AmEx: toggle → sheet → selector ---------------- */
  function removeAmex() {
    state.amex = false;
    state.amexDebit = DEFAULT_DEBIT.value; state.amexDebitLabel = DEFAULT_DEBIT.label;
    renderStart();
    BOG.toast({ status: "positive", title: "AmEx მოიხსნა", text: "შეგროვება მხოლოდ არჩეული ბარათიდან გაგრძელდება" });
  }
  var amexConfirmed = false;
  $("#amex-toggle").addEventListener("change", function () {
    if (this.checked) { amexConfirmed = false; BOG.openSheet("amex-sheet", this); }
    else removeAmex();
  });
  $("#amex-confirm").addEventListener("click", function () {
    amexConfirmed = true;
    state.amex = true;
    BOG.closeSheet($("#amex-sheet"));
    renderStart();
  });
  // Sheet closed without "დამატება" (×, overlay, swipe): the toggle goes back off
  $("#amex-sheet").addEventListener("sheetclose", function () {
    if (!amexConfirmed && !state.amex) renderStart();
  });
  $("#amex-remove").addEventListener("click", function () {
    BOG.closeAccountPage($("#p-amex-debit"));
    // Feedback drops in once the page has slid away (its close motion is 250ms)
    setTimeout(removeAmex, 300);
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

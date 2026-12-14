/* Piggy bank v8 — accounts (several) + AmEx credit card on one picker page; AmEx gets its own debit account.
   Components and their behaviour come from bog-ui. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // cards: what the piggy bank collects from (accounts + optionally the AmEx credit card)
  // amexDebit: the account AmEx amounts are charged to
  var state = { amount: null, cards: [], amexDebit: "a1" };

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

  /* ---------------- Picker data ---------------- */
  function info(page, v) {
    var p = $('.bog-picker[data-value="' + v + '"]', page);
    return { value: v, label: p.getAttribute("data-label"), balance: p.getAttribute("data-balance"),
             media: p.getAttribute("data-media"), fav: p.hasAttribute("data-fav"), credit: p.hasAttribute("data-credit") };
  }

  /* ---------------- Start screen ---------------- */
  var cardSelect = $("#card-select"), cardsPage = $("#p-cards");
  var amexSelect = $("#amex-select"), amexPage = $("#p-amex-debit");

  function renderStart() {
    var picked = state.cards.map(function (v) { return info(cardsPage, v); });
    var none = !picked.length, many = picked.length > 1, one = picked[0];
    var hasAmex = picked.some(function (c) { return c.credit; });

    // None: "აირჩიე ანგარიში", no card visual.
    // One: "არჩეული ანგარიში" (+ star for the favourite) and its balance.
    // Several: "არჩეული ანგარიშები" + count, the names, stacked cards.
    $("#card-select-label").textContent = none ? "აირჩიე ანგარიში" : many ? "არჩეული ანგარიშები" : "არჩეული ანგარიში";
    $("#card-select-fav").classList.toggle("pig-hidden", none || many || !one.fav);
    $("#card-select-count").textContent = many ? (picked.length > 99 ? "99+" : picked.length) : "";
    $("#card-select-count").classList.toggle("pig-hidden", !many);
    $(".bog-select__value", cardSelect).textContent = none ? "" : many
      ? picked.map(function (c) { return c.label; }).join(", ")
      : one.balance;

    // The AmEx card goes in front when it is chosen
    $(".pig-card-stack", cardSelect).classList.toggle("pig-hidden", none);
    if (!none) {
      var front = picked.filter(function (c) { return c.credit; })[0] || one;
      var back = picked.filter(function (c) { return c !== front; })[0];
      $(".pig-card-stack__front img", cardSelect).src = front.media;
      if (back) $(".pig-card-stack__back img", cardSelect).src = back.media;
    }
    $(".pig-card-stack__back", cardSelect).classList.toggle("pig-hidden", !many);

    // AmEx chosen → its own section with the debit account selector
    $("#amex-section").classList.toggle("pig-hidden", !hasAmex);
    var debit = info(amexPage, state.amexDebit);
    amexSelect.setAttribute("data-value", debit.value);
    $(".bog-select__value", amexSelect).textContent = debit.balance;
    $("#amex-select-fav").classList.toggle("pig-hidden", !debit.fav);
    var art = $(".bog-card-art", amexSelect);
    art.classList.toggle("pig-hidden", !debit.media);
    if (debit.media) $("img", art).src = debit.media;

    $("#start-next").disabled = !(state.amount && picked.length);
  }

  /* ---------------- Page C: several accounts + the credit card ----------------
     bog-ui's Account Picker Page is single-select, so this page handles its own taps and "არჩევა". */
  function markPicked() {
    $$(".bog-picker[data-value]", cardsPage).forEach(function (p) {
      p.toggleAttribute("data-selected", state.cards.indexOf(p.getAttribute("data-value")) > -1);
      p.removeAttribute("data-validation");
    });
  }
  // Opening the page: show everything already chosen (bog-ui marks only one)
  $(".bog-select__box", cardSelect).addEventListener("click", function () { setTimeout(markPicked, 0); });

  // Capture phase, so bog-ui's single-select handler never sees these taps
  document.addEventListener("click", function (e) {
    if (!cardsPage.contains(e.target)) return;
    var box = e.target.closest(".bog-picker__box");
    if (box) {
      e.stopPropagation();
      box.closest(".bog-picker").toggleAttribute("data-selected");
      $$(".bog-picker[data-value]", cardsPage).forEach(function (p) { p.removeAttribute("data-validation"); });
      return;
    }
    if (e.target.closest("[data-page-choose]")) {
      var chosen = $$(".bog-picker[data-value][data-selected]", cardsPage).map(function (p) { return p.getAttribute("data-value"); });
      if (!chosen.length) return; // nothing chosen: bog-ui shows its error
      e.stopPropagation();
      state.cards = chosen;
      BOG.closeAccountPage(cardsPage);
      renderStart();
    }
  }, true);

  /* ---------------- Page B: the AmEx debit account (bog-ui single select) ---------------- */
  amexSelect.addEventListener("change", function (e) {
    state.amexDebit = e.detail.value;
    renderStart();
  });

  /* ---------------- Bottom bar ---------------- */
  // The flow in this design ends here: the summary is the next design
  $("#start-next").addEventListener("click", function () {
    BOG.toast({ status: "info", title: "პროტოტიპი", text: "შეჯამების ეკრანი ამ დიზაინში არ არის" });
  });
  $("#start-close").addEventListener("click", function () {
    BOG.toast({ status: "info", title: "პროტოტიპი", text: "დახურვა აქ არაფერს აკეთებს" });
  });

  renderStart();
})();

/* Piggy bank v7 — one card selector + AmEx with its own debit account. Components and their behaviour come from bog-ui. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // amexDebit: the account the AmEx round-ups are charged to. Defaults to the favourite (multi-currency) account.
  var DEFAULT_DEBIT = { value: "a1", label: "Multi-currency Account" };
  var state = { amount: null, card: "c3", cardLabel: "Visa Classic ••7702", cardPicked: false, amex: false, amexDebit: DEFAULT_DEBIT.value, amexDebitLabel: DEFAULT_DEBIT.label };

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
    // Before a pick: "აირჩიე ბარათი". After: the card name on top, its balance below
    $(".bog-select__label", cardSelect).textContent = state.cardPicked ? state.cardLabel : "აირჩიე ბარათი";
    $(".bog-select__value", cardSelect).textContent = state.cardPicked ? state.cardBalance : "";

    $("#amex-cta").classList.toggle("pig-hidden", state.amex);
    $("#amex-select").classList.toggle("pig-hidden", !state.amex);
    setAmexDebitSelect();

    var ready = !!state.amount && !!state.card && (!state.amex || !!state.amexDebit);
    $("#start-next").disabled = !ready;
    $("#start-title").textContent = ready ? "გადაამოწმე და ჩართე" : "ჩართე ყულაბა";
    $("#start-desc").textContent = ready
      ? "ყულაბა ჩაირთვება ქვემოთ მითითებული პარამეტრებით"
      : "აირჩიე რა თანხა გინდა გადაირიცხოს ყულაბაში ყოველი გადახდისას";
  }

  // The card was chosen on the Account Picker Page
  cardSelect.addEventListener("change", function (e) {
    state.card = e.detail.value;
    state.cardLabel = e.detail.label;
    state.cardBalance = $('#p-cards .bog-picker[data-value="' + e.detail.value + '"]').getAttribute("data-balance");
    state.cardPicked = true;
    renderStart();
  });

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

  /* ---------------- AmEx: CTA → sheet → row ---------------- */
  $("#amex-add").addEventListener("click", function () {
    BOG.openSheet("amex-sheet", this);
  });
  $("#amex-confirm").addEventListener("click", function () {
    state.amex = true;
    BOG.closeSheet($("#amex-sheet"));
    renderStart();
  });
  $("#amex-remove").addEventListener("click", function () {
    BOG.closeAccountPage($("#p-amex-debit"));
    state.amex = false;
    state.amexDebit = DEFAULT_DEBIT.value; state.amexDebitLabel = DEFAULT_DEBIT.label;
    renderStart();
    // Feedback drops in from the top once the page has slid away (its close motion is 250ms)
    setTimeout(function () {
      BOG.toast({ status: "positive", title: "AmEx მოიხსნა", text: "შეგროვება მხოლოდ არჩეული ბარათიდან გაგრძელდება" });
    }, 300);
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

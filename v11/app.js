/* Piggy bank v11 — "საიდან შეაგროვებ?" has a Segmented Control:
   სტანდარტულით: accounts, several at once (the round-up comes from the account paid with);
   ამექსით: AmEx payments, charged to one account (the AmEx credit limit is not used); it follows the standard choice.
   Components and their behaviour come from bog-ui. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // mode: "standard" | "amex". The favourite account starts chosen, as in the design.
  // amexDebit follows the standard choice (its favourite, else its first account) until the user picks one in the AmEx tab.
  var state = { amount: null, mode: "standard", cards: ["c1"], amexDebit: "c1" };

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

  /* ---------------- Standard / AmEx (Segmented Control) ---------------- */
  $("#source-mode").addEventListener("click", function (e) {
    var seg = e.target.closest(".bog-segment");
    if (!seg) return;
    state.mode = seg.getAttribute("data-mode");
    renderStart();
  });

  /* ---------------- Start screen ---------------- */
  var cardSelect = $("#card-select"), amexSelect = $("#amex-select");
  var cardsPage = $("#p-cards"), amexPage = $("#p-amex-accounts");

  function info(page, v) {
    var p = $('.bog-picker[data-value="' + v + '"]', page);
    return { value: v, label: p.getAttribute("data-label"), media: p.getAttribute("data-media"), fav: p.hasAttribute("data-fav"),
             balance: parseFloat(p.getAttribute("data-balance").replace(/[^0-9.]/g, "")) };
  }
  function money(n) { return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₾"; }

  function renderStart() {
    var amex = state.mode === "amex";
    $$(".bog-segment", $("#source-mode")).forEach(function (s) {
      s.setAttribute("aria-checked", s.getAttribute("data-mode") === state.mode ? "true" : "false");
    });
    showMode($("#mode-standard"), !amex);
    showMode($("#mode-amex"), amex);

    // Standard — one: "არჩეული ანგარიში" (+ star for the favourite) and its balance;
    // several: "არჩეული ანგარიშები" + count badge, the names below, the cards stacked
    var picked = state.cards.map(function (v) { return info(cardsPage, v); });
    var any = picked.length > 0, many = picked.length > 1;
    $("#card-select-label").textContent = !any ? "აირჩიე ანგარიში" : many ? "არჩეული ანგარიშები" : "არჩეული ანგარიში";
    $("#card-select-fav").classList.toggle("pig-hidden", !any || many || !picked[0].fav);
    $("#card-select-count").textContent = many ? (picked.length > 99 ? "99+" : picked.length) : "";
    $("#card-select-count").classList.toggle("pig-hidden", !many);
    $(".bog-select__value", cardSelect).textContent = !any ? "" : many
      ? picked.map(function (c) { return c.label; }).join(", ")
      : money(picked[0].balance);
    $(".pig-card-stack", cardSelect).classList.toggle("pig-hidden", !any);
    if (any) $(".pig-card-stack__front img", cardSelect).src = picked[0].media;
    if (many) $(".pig-card-stack__back img", cardSelect).src = picked[1].media;
    $(".pig-card-stack__back", cardSelect).classList.toggle("pig-hidden", !many);

    // AmEx — the one account its round-ups are charged to
    var debit = state.amexDebit ? info(amexPage, state.amexDebit) : null;
    if (debit) amexSelect.setAttribute("data-value", debit.value); else amexSelect.removeAttribute("data-value");
    $("#amex-select-label").textContent = debit ? "არჩეული ანგარიში" : "აირჩიე ანგარიში";
    $("#amex-select-fav").classList.toggle("pig-hidden", !debit || !debit.fav);
    $(".bog-select__value", amexSelect).textContent = debit ? money(debit.balance) : "";
    $("#amex-select-art").classList.toggle("pig-hidden", !debit);
    if (debit) $("#amex-select-art img").src = debit.media;

    $("#start-next").disabled = !(state.amount && (amex ? debit : any));
  }

  // Switching tabs: the new content fades in and scales up from 0.95 (no motion with reduced motion)
  function showMode(el, show) {
    var shown = !el.classList.contains("pig-hidden");
    el.classList.toggle("pig-hidden", !show);
    if (show && !shown && el.animate && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      el.animate({ opacity: [0, 1], transform: ["scale(0.97)", "scale(1)"] }, { duration: 250, easing: "cubic-bezier(0.33, 0, 0.16, 1)" });
    }
  }

  /* ---------------- Standard: several accounts at once ----------------
     bog-ui's Account Picker Page is single-select, so this page handles its own taps and "არჩევა". */
  function markPicked(list) {
    $$(".bog-picker[data-value]", cardsPage).forEach(function (p) {
      p.toggleAttribute("data-selected", list.indexOf(p.getAttribute("data-value")) > -1);
      p.removeAttribute("data-validation");
    });
  }
  function showCardsError(on) { $("#cards-error").classList.toggle("pig-hidden", !on); }

  // Opening the page: show every account that is already chosen (bog-ui marks only one)
  $(".bog-select__box", cardSelect).addEventListener("click", function () {
    setTimeout(function () { markPicked(state.cards); showCardsError(false); }, 0);
  });

  // Capture phase, so bog-ui's single-select handler never sees these taps
  document.addEventListener("click", function (e) {
    if (!cardsPage.contains(e.target)) return;
    var box = e.target.closest(".bog-picker__box");
    if (box) {
      e.stopPropagation();
      box.closest(".bog-picker").toggleAttribute("data-selected");
      showCardsError(false);
      return;
    }
    if (e.target.closest("[data-page-choose]")) {
      var chosen = $$(".bog-picker[data-value][data-selected]", cardsPage).map(function (p) { return p.getAttribute("data-value"); });
      e.stopPropagation();                   // bog-ui would mark the accounts red; here only the Feedback shows
      if (!chosen.length) { showCardsError(true); return; }
      state.cards = chosen;
      // the AmEx tab takes the same account: the favourite among those chosen, else the first
      var fav = chosen.filter(function (v) { return info(cardsPage, v).fav; })[0];
      state.amexDebit = fav || chosen[0];
      BOG.closeAccountPage(cardsPage);
      renderStart();
    }
  }, true);

  /* ---------------- AmEx: one account (bog-ui's own single-select page) ---------------- */
  amexSelect.addEventListener("change", function (e) {
    state.amexDebit = e.detail.value;
    renderStart();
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

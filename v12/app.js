/* Piggy bank v12 — the combined best of v7–v11.
   Debit accounts: several at once (each card's round-up comes from its own account).
   AmEx: an addition, not an alternative — a toggle whose promise ("the credit limit isn't used") is visible before it is
   switched on. Switching on opens the AmEx debit account inline (favourite preselected), no sheet.
   Components and their behaviour come from bog-ui. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var state = { amount: null, cards: [], amex: false, amexDebit: null };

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
  var cardSelect = $("#card-select"), amexSelect = $("#amex-select");
  var cardsPage = $("#p-cards"), amexPage = $("#p-amex-accounts");

  function info(page, v) {
    var p = $('.bog-picker[data-value="' + v + '"]', page);
    return { value: v, label: p.getAttribute("data-label"), media: p.getAttribute("data-media"), fav: p.hasAttribute("data-fav"),
             balance: parseFloat(p.getAttribute("data-balance").replace(/[^0-9.]/g, "")) };
  }
  function money(n) { return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ₾"; }

  function renderStart() {
    // Debit — none: "აირჩიე ანგარიში"; one: "არჩეული ანგარიში" (+ star) and its balance;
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

    // AmEx — the offer is visible from the start; the toggle reveals its own debit account
    $("#amex-toggle").checked = state.amex;
    reveal($("#amex-config"), state.amex, 0);
    var debit = state.amexDebit ? info(amexPage, state.amexDebit) : null;
    if (debit) amexSelect.setAttribute("data-value", debit.value); else amexSelect.removeAttribute("data-value");
    $("#amex-select-label").textContent = debit ? "ჩამოიჭრება ამ ანგარიშიდან" : "აირჩიე ანგარიში";
    $("#amex-select-fav").classList.toggle("pig-hidden", !debit || !debit.fav);
    $(".bog-select__value", amexSelect).textContent = debit ? money(debit.balance) : "";
    $("#amex-select-art").classList.toggle("pig-hidden", !debit);
    if (debit) $("#amex-select-art img").src = debit.media;

    $("#start-next").disabled = !(state.amount && any && (!state.amex || debit));
  }

  // In: fade + scale up from 0.95; out: fade + scale down. No motion with reduced motion.
  var EASE = "cubic-bezier(0.33, 0, 0.16, 1)";
  function reveal(el, show, delay) {
    var shown = !el.classList.contains("pig-hidden");
    if (show === shown && !el._leaving) return;
    var still = !el.animate || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (el._anim) { el._anim.cancel(); el._anim = null; }
    el._leaving = false;
    if (show) {
      el.classList.remove("pig-hidden");
      if (!still) el._anim = el.animate({ opacity: [0, 1], transform: ["scale(0.95)", "scale(1)"] }, { duration: 300, delay: delay, easing: EASE, fill: "backwards" });
    } else if (still) {
      el.classList.add("pig-hidden");
    } else {
      el._leaving = true;
      el._anim = el.animate({ opacity: [1, 0], transform: ["scale(1)", "scale(0.95)"] }, { duration: 200, easing: EASE, fill: "forwards" });
      el._anim.onfinish = function () { el.classList.add("pig-hidden"); el._anim.cancel(); el._anim = null; el._leaving = false; };
    }
  }

  /* ---------------- Debit: several accounts at once ----------------
     bog-ui's Account Picker Page is single-select, so this page handles its own taps and "არჩევა". */
  function markPicked(list) {
    $$(".bog-picker[data-value]", cardsPage).forEach(function (p) {
      p.toggleAttribute("data-selected", list.indexOf(p.getAttribute("data-value")) > -1);
      p.removeAttribute("data-validation");
    });
  }
  function showCardsError(on) { $("#cards-error").classList.toggle("pig-hidden", !on); }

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
      BOG.closeAccountPage(cardsPage);
      renderStart();
    }
  }, true);

  /* ---------------- AmEx: toggle + its own account ---------------- */
  // Switching on preselects the favourite account (the user's usual choice), so it is one tap, not two steps
  function defaultDebit() {
    var fav = $(".bog-picker[data-fav]", amexPage);
    return fav ? fav.getAttribute("data-value") : $(".bog-picker[data-value]", amexPage).getAttribute("data-value");
  }
  // Switching on opens the "AmEx-ის დამატება" sheet first; only "დამატება" turns AmEx on.
  // Closing the sheet any other way (×, overlay, swipe) puts the toggle back off.
  var amexConfirmed = false;
  $("#amex-toggle").addEventListener("change", function () {
    if (this.checked) { amexConfirmed = false; BOG.openSheet("amex-sheet", this); return; }
    state.amex = false;
    renderStart();
  });
  $("#amex-confirm").addEventListener("click", function () {
    amexConfirmed = true;
    state.amex = true;
    if (!state.amexDebit) state.amexDebit = defaultDebit();
    BOG.closeSheet($("#amex-sheet"));
    renderStart();
  });
  $("#amex-sheet").addEventListener("sheetclose", function () {
    if (!amexConfirmed) renderStart();
  });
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

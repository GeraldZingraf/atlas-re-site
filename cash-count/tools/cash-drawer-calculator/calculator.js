// Cash drawer calculator. Runs in the browser only; nothing is sent or stored.
// All money is handled in whole cents to avoid floating-point drift.
(function () {
  "use strict";

  var BILLS = [["$100", 10000], ["$50", 5000], ["$20", 2000], ["$10", 1000], ["$5", 500], ["$2", 200], ["$1", 100]];
  var COINS = [["$1 coin", 100], ["50¢", 50], ["25¢", 25], ["10¢", 10], ["5¢", 5], ["1¢", 1]];
  var ROLLS = [["Quarters ($10)", 1000], ["Dimes ($5)", 500], ["Nickels ($2)", 200], ["Pennies (50¢)", 50]];
  // [label, id, sign]: sign is +1 when the line adds to expected cash, -1 when it takes away.
  var EXPECTED = [
    ["Starting cash (float)", "start", 1],
    ["Cash sales", "sales", 1],
    ["Cash refunds", "refunds", -1],
    ["Cash back given on card payments", "cashback", -1],
    ["Paid in", "paidin", 1],
    ["Paid out", "paidout", -1]
  ];

  var $ = function (id) { return document.getElementById(id); };

  function fmt(cents) {
    var sign = cents < 0 ? "-" : "";
    var abs = Math.abs(cents);
    var dollars = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return sign + "$" + dollars + "." + String(abs % 100).padStart(2, "0");
  }

  // "12", "12.5", "$1,204.50" -> cents. Anything unreadable counts as 0.
  function toCents(text) {
    var clean = String(text || "").replace(/[$,\s]/g, "");
    if (!/^\d*(\.\d{0,2})?$/.test(clean) || clean === "" || clean === ".") return 0;
    var parts = clean.split(".");
    return parseInt(parts[0] || "0", 10) * 100 + parseInt(((parts[1] || "") + "00").slice(0, 2), 10);
  }

  function toCount(text) {
    var n = parseInt(String(text || "").replace(/[^\d]/g, ""), 10);
    return isNaN(n) ? 0 : n;
  }

  function countRows(container, list, prefix) {
    list.forEach(function (d, i) {
      var id = prefix + i;
      var row = document.createElement("div");
      row.className = "row";
      row.innerHTML = '<label for="' + id + '"></label><input id="' + id + '" inputmode="numeric" placeholder="0" aria-describedby="' + id + 'v"><output id="' + id + 'v">$0.00</output>';
      row.querySelector("label").textContent = d[0];
      row.querySelector("input").dataset.value = d[1];
      container.appendChild(row);
    });
  }

  function moneyRows(container) {
    EXPECTED.forEach(function (e) {
      var row = document.createElement("div");
      row.className = "row money";
      row.innerHTML = '<label for="' + e[1] + '"></label><input id="' + e[1] + '" inputmode="decimal" placeholder="0.00">';
      row.querySelector("label").textContent = (e[2] < 0 ? "Minus: " : "") + e[0];
      container.appendChild(row);
    });
  }

  function update() {
    var counted = 0;
    document.querySelectorAll("#bills input, #coins input, #rolls input").forEach(function (input) {
      var line = toCount(input.value) * Number(input.dataset.value);
      $(input.id + "v").textContent = fmt(line);
      counted += line;
    });
    counted += toCents($("other").value);

    var expected = 0;
    EXPECTED.forEach(function (e) { expected += e[2] * toCents($(e[1]).value); });

    var diff = counted - expected;
    var result = $("result");
    if (diff === 0) { result.textContent = "Even"; result.className = "result even"; }
    else if (diff > 0) { result.textContent = "Over " + fmt(diff); result.className = "result over"; }
    else { result.textContent = "Short " + fmt(-diff); result.className = "result short"; }

    $("counted").textContent = fmt(counted);
    $("expected").textContent = fmt(expected);
    $("rCounted").textContent = fmt(counted);
    $("rExpected").textContent = fmt(expected);
    $("deposit").textContent = fmt(counted - toCents($("float").value));
  }

  countRows($("bills"), BILLS, "b");
  countRows($("coins"), COINS, "c");
  countRows($("rolls"), ROLLS, "r");
  moneyRows($("expectedRows"));

  $("calc").addEventListener("submit", function (e) { e.preventDefault(); });
  $("calc").addEventListener("input", update);
  $("print").addEventListener("click", function () { window.print(); });
  $("reset").addEventListener("click", function () { $("calc").reset(); update(); });
  update();

  // Exposed so the money helpers can be checked from the browser console.
  window.__cashCalc = { toCents: toCents, fmt: fmt };
})();

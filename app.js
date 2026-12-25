(() => {
  "use strict";

  const STORAGE_KEY = "open-ledger-expenses-v1";
  const CATEGORIES = [
    { name: "Office supplies", symbol: "▤" },
    { name: "Travel", symbol: "↗" },
    { name: "Meals", symbol: "⌁" },
    { name: "Software", symbol: "⌘" },
    { name: "Utilities", symbol: "ϟ" },
    { name: "Other", symbol: "＋" }
  ];
  const today = new Date();
  const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const dateDaysAgo = (days) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
    return localDate(date);
  };
  const SAMPLE_EXPENSES = [
    { id: "sample-1", merchant: "Notion Labs", category: "Software", amount: 16, date: dateDaysAgo(2), deductible: true, notes: "", receipt: "" },
    { id: "sample-2", merchant: "Blue Bottle Coffee", category: "Meals", amount: 24.5, date: dateDaysAgo(4), deductible: true, notes: "", receipt: "" },
    { id: "sample-3", merchant: "Staples", category: "Office supplies", amount: 86.42, date: dateDaysAgo(6), deductible: true, notes: "", receipt: "" },
    { id: "sample-4", merchant: "Lyft", category: "Travel", amount: 32.75, date: dateDaysAgo(9), deductible: true, notes: "", receipt: "" },
    { id: "sample-5", merchant: "Adobe", category: "Software", amount: 54.99, date: dateDaysAgo(14), deductible: true, notes: "", receipt: "" },
    { id: "sample-6", merchant: "WeWork", category: "Utilities", amount: 180, date: dateDaysAgo(22), deductible: true, notes: "", receipt: "" },
    { id: "sample-7", merchant: "Delta Air Lines", category: "Travel", amount: 286.45, date: dateDaysAgo(37), deductible: true, notes: "", receipt: "" },
    { id: "sample-8", merchant: "Local Market", category: "Meals", amount: 18.2, date: dateDaysAgo(44), deductible: false, notes: "", receipt: "" },
    { id: "sample-9", merchant: "Paper Source", category: "Office supplies", amount: 42.18, date: dateDaysAgo(66), deductible: true, notes: "", receipt: "" },
    { id: "sample-10", merchant: "Figma", category: "Software", amount: 15, date: dateDaysAgo(88), deductible: true, notes: "", receipt: "" }
  ];

  const money = (amount) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
  const safeText = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const formatDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  let expenses;
  let receiptData = "";
  let toastTimer;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    expenses = saved ? JSON.parse(saved) : SAMPLE_EXPENSES;
    if (!Array.isArray(expenses)) throw new Error("Saved expenses must be a list.");
  } catch (error) {
    console.error("Could not load saved expenses.", error);
    expenses = SAMPLE_EXPENSES;
  }

  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const yearOf = (date) => Number(date.slice(0, 4));
  const thisYearExpenses = () => expenses.filter((expense) => yearOf(expense.date) === today.getFullYear());
  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch (error) {
      console.error("Could not save expenses to this device.", error);
      showToast("Could not save data. The receipt may be too large.");
      throw error;
    }
  };
  const showToast = (message) => {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
  };
  const iconColor = (name) => {
    const index = CATEGORIES.findIndex((category) => category.name === name);
    return `color-${(index + 1) % 4}`;
  };

  function currentMonthKey(offset = 0) {
    const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  }
  function monthLabel(key, abbreviated = true) {
    const date = new Date(`${key}-01T12:00:00`);
    return date.toLocaleDateString("en-US", { month: abbreviated ? "short" : "long" });
  }
  function renderOverview() {
    const yearly = thisYearExpenses();
    const total = yearly.reduce((sum, expense) => sum + Number(expense.amount), 0);
    const deductible = yearly.filter((expense) => expense.deductible).reduce((sum, expense) => sum + Number(expense.amount), 0);
    $("#total-spend").textContent = money(total);
    $("#deductible-spend").textContent = money(deductible);
    $("#expense-count").textContent = `${yearly.length} ${yearly.length === 1 ? "receipt" : "receipts"}`;
    $("#monthly-average").textContent = money(total / Math.max(1, today.getMonth() + 1));
    $("#recent-table").innerHTML = renderExpenseRows([...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5), false);
    renderChart();
    renderCategories();
  }
  function renderChart() {
    const months = Number($("#chart-period").value);
    const data = Array.from({ length: months }, (_, index) => {
      const key = currentMonthKey(months - 1 - index);
      const amount = expenses.filter((expense) => expense.date.startsWith(key)).reduce((sum, expense) => sum + Number(expense.amount), 0);
      return { key, amount };
    });
    const maximum = Math.max(...data.map((item) => item.amount), 1);
    $("#chart-total").textContent = money(data.reduce((sum, item) => sum + item.amount, 0));
    $("#bar-chart").innerHTML = data.map(({ key, amount }, index) =>
      `<div class="bar-column" title="${safeText(monthLabel(key, false))}: ${money(amount)}"><div class="bar ${index === data.length - 1 ? "current" : ""}" style="height:${Math.max(2, amount / maximum * 104)}px"></div><span class="bar-label">${safeText(monthLabel(key))}</span></div>`
    ).join("");
  }
  function renderCategories() {
    const totals = CATEGORIES.map((category) => ({
      ...category,
      amount: expenses.filter((expense) => expense.category === category.name && yearOf(expense.date) === today.getFullYear())
        .reduce((sum, expense) => sum + Number(expense.amount), 0)
    })).filter((category) => category.amount > 0).sort((a, b) => b.amount - a.amount).slice(0, 5);
    const maximum = Math.max(...totals.map((category) => category.amount), 1);
    $("#category-list").innerHTML = totals.length
      ? totals.map((category) => `<div class="category-row"><div class="category-label"><span class="category-symbol">${category.symbol}</span>${safeText(category.name)}</div><span class="category-amount">${money(category.amount)}</span><div class="progress-track"><div class="progress-fill" style="width:${category.amount / maximum * 100}%"></div></div></div>`).join("")
      : '<p class="subtitle">Add expenses to see your spending by category.</p>';
  }
  function renderExpenseRows(list, showDelete) {
    if (!list.length) return `<tr><td class="empty-row" colspan="${showDelete ? 6 : 5}">No expenses to show yet.</td></tr>`;
    return list.map((expense) => `<tr>
      <td><div class="merchant-cell"><span class="merchant-icon ${iconColor(expense.category)}">${safeText(expense.merchant.slice(0, 1).toUpperCase())}</span>${safeText(expense.merchant)}</div></td>
      <td><span class="category-tag">${safeText(expense.category)}</span></td>
      <td>${formatDate(expense.date)}</td>
      <td><span class="receipt-status ${expense.receipt ? "has-receipt" : ""}">${expense.receipt ? "✓ Attached" : "— None"}</span></td>
      <td class="amount-cell">${money(Number(expense.amount))}</td>
      ${showDelete ? `<td><button class="delete-row" data-delete="${safeText(expense.id)}" aria-label="Delete ${safeText(expense.merchant)} expense">×</button></td>` : ""}
    </tr>`).join("");
  }
  function renderExpenses() {
    const term = $("#expense-search").value.trim().toLowerCase();
    const category = $("#category-filter").value;
    const list = [...expenses].sort((a, b) => b.date.localeCompare(a.date)).filter((expense) =>
      (!category || expense.category === category) &&
      (!term || `${expense.merchant} ${expense.category} ${expense.notes}`.toLowerCase().includes(term))
    );
    $("#expenses-table").innerHTML = renderExpenseRows(list, true);
    $("#expense-row-count").textContent = `${list.length} ${list.length === 1 ? "record" : "records"}`;
    $("#expenses-empty").classList.toggle("hidden", list.length !== 0);
    $("#expenses-table").parentElement.classList.toggle("hidden", list.length === 0);
    all("[data-delete]").forEach((button) => button.addEventListener("click", () => deleteExpense(button.dataset.delete)));
  }
  function renderReport() {
    const selectedYear = Number($("#report-year").value);
    const records = expenses.filter((expense) => yearOf(expense.date) === selectedYear);
    const deductible = records.filter((expense) => expense.deductible);
    $("#report-total").textContent = money(records.reduce((sum, expense) => sum + Number(expense.amount), 0));
    $("#report-deductible").textContent = money(deductible.reduce((sum, expense) => sum + Number(expense.amount), 0));
    $("#report-count").textContent = `${records.length} ${records.length === 1 ? "expense" : "expenses"} recorded`;
    const rows = CATEGORIES.map((category) => {
      const entries = deductible.filter((expense) => expense.category === category.name);
      return { category, entries, total: entries.reduce((sum, expense) => sum + Number(expense.amount), 0) };
    }).filter((row) => row.entries.length).sort((a, b) => b.total - a.total);
    $("#report-table").innerHTML = rows.length ? rows.map((row) => `<tr><td><div class="merchant-cell"><span class="merchant-icon">${row.category.symbol}</span>${safeText(row.category.name)}</div></td><td>${row.entries.length}</td><td>${row.entries.filter((expense) => expense.receipt).length} attached</td><td class="amount-cell">${money(row.total)}</td></tr>`).join("") : '<tr><td colspan="4" class="empty-row">No deductible expenses recorded for this year.</td></tr>';
  }
  function renderAll() {
    renderOverview();
    renderExpenses();
    renderReport();
  }
  function openExpenseDialog() {
    const form = $("#expense-form");
    form.reset();
    form.elements.date.value = localDate(today);
    receiptData = "";
    $("#receipt-file").value = "";
    $("#receipt-preview").classList.add("hidden");
    $("#expense-dialog").showModal();
    form.elements.merchant.focus();
  }
  function closeExpenseDialog() {
    $("#expense-dialog").close();
  }
  function setReceipt(file) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("Choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast("Receipt images must be smaller than 3 MB.");
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      receiptData = String(reader.result);
      const preview = $("#receipt-preview");
      preview.querySelector("img").src = receiptData;
      preview.querySelector(".receipt-file-name").textContent = file.name;
      preview.classList.remove("hidden");
    });
    reader.addEventListener("error", () => showToast("This image could not be opened. Try another file."));
    reader.readAsDataURL(file);
  }
  function deleteExpense(id) {
    const record = expenses.find((expense) => expense.id === id);
    if (!record || !window.confirm(`Delete the expense from ${record.merchant}?`)) return;
    expenses = expenses.filter((expense) => expense.id !== id);
    save();
    renderAll();
    showToast("Expense deleted.");
  }
  function csvCell(value) {
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
  }
  function downloadCsv(filename, rows) {
    const content = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }
  function exportExpenses() {
    const list = [...expenses].sort((a, b) => a.date.localeCompare(b.date));
    downloadCsv("open-ledger-expenses.csv", [
      ["Date", "Merchant", "Category", "Amount (USD)", "Business expense", "Receipt attached", "Notes"],
      ...list.map((expense) => [expense.date, expense.merchant, expense.category, Number(expense.amount).toFixed(2), expense.deductible ? "Yes" : "No", expense.receipt ? "Yes" : "No", expense.notes])
    ]);
    showToast("Expense CSV downloaded.");
  }
  function exportReport() {
    const year = Number($("#report-year").value);
    const records = expenses.filter((expense) => yearOf(expense.date) === year && expense.deductible);
    const categories = CATEGORIES.map((category) => {
      const rows = records.filter((expense) => expense.category === category.name);
      return [category.name, rows.length, rows.filter((expense) => expense.receipt).length, rows.reduce((sum, expense) => sum + Number(expense.amount), 0).toFixed(2)];
    }).filter((row) => row[1]);
    downloadCsv(`open-ledger-tax-summary-${year}.csv`, [
      [`Tax-year expense summary, ${year}`],
      ["Record-keeping summary only; confirm deductions with a qualified tax professional."],
      [],
      ["Category", "Expense count", "Receipts attached", "Deductible total (USD)"],
      ...categories,
      ["Total", records.length, records.filter((expense) => expense.receipt).length, records.reduce((sum, expense) => sum + Number(expense.amount), 0).toFixed(2)]
    ]);
    showToast("Tax report downloaded.");
  }

  const categoryOptions = CATEGORIES.map(({ name }) => `<option value="${safeText(name)}">${safeText(name)}</option>`).join("");
  $("#expense-form").elements.category.innerHTML = categoryOptions;
  $("#category-filter").insertAdjacentHTML("beforeend", categoryOptions);
  $("#report-year").innerHTML = Array.from({ length: 6 }, (_, index) => today.getFullYear() - index)
    .map((year) => `<option value="${year}">${year}</option>`).join("");
  $("#report-year").value = String(today.getFullYear());
  $("#expense-form").elements.date.value = localDate(today);
  $("#overview-view .eyebrow").textContent = today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).toUpperCase();

  all(".nav-item").forEach((button) => button.addEventListener("click", () => {
    all(".nav-item").forEach((item) => item.classList.toggle("active", item === button));
    all(".page-view").forEach((page) => page.classList.toggle("active", page.id === `${button.dataset.view}-view`));
    $("#breadcrumb-current").textContent = button.textContent.trim().replace(/^[^\w]*/, "");
  }));
  all("[data-goto]").forEach((button) => button.addEventListener("click", () => $(`.nav-item[data-view="${button.dataset.goto}"]`).click()));
  $("#add-expense-top").addEventListener("click", openExpenseDialog);
  $("#add-expense-page").addEventListener("click", openExpenseDialog);
  $("#capture-receipt").addEventListener("click", () => {
    $("#quick-receipt").value = "";
    $("#quick-receipt").click();
  });
  $("#quick-receipt").addEventListener("change", (event) => {
    if (!event.target.files[0]) return;
    const file = event.target.files[0];
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("Choose a JPG, PNG, or WEBP receipt image.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast("Receipt images must be smaller than 3 MB.");
      return;
    }
    $("#expense-form").reset();
    $("#expense-form").elements.date.value = localDate(today);
    $("#receipt-preview").classList.add("hidden");
    $("#receipt-file").value = "";
    $("#expense-dialog").showModal();
    setReceipt(file);
    $("#expense-form").elements.merchant.focus();
  });
  $("#close-dialog").addEventListener("click", closeExpenseDialog);
  $("#cancel-dialog").addEventListener("click", closeExpenseDialog);
  $("#expense-dialog").addEventListener("click", (event) => {
    if (event.target === $("#expense-dialog")) closeExpenseDialog();
  });
  $("#receipt-file").addEventListener("change", (event) => setReceipt(event.target.files[0]));
  $(".remove-receipt").addEventListener("click", () => {
    receiptData = "";
    $("#receipt-file").value = "";
    $("#receipt-preview").classList.add("hidden");
  });
  $("#expense-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const record = {
      id: crypto.randomUUID(),
      merchant: form.elements.merchant.value.trim(),
      category: form.elements.category.value,
      amount: Number(form.elements.amount.value),
      date: form.elements.date.value,
      deductible: form.elements.deductible.checked,
      notes: form.elements.notes.value.trim(),
      receipt: receiptData
    };
    if (!record.merchant || !Number.isFinite(record.amount) || record.amount <= 0 || !record.date) return;
    expenses.push(record);
    try {
      save();
    } catch {
      expenses.pop();
      return;
    }
    closeExpenseDialog();
    renderAll();
    showToast("Expense saved on this device.");
  });
  $("#chart-period").addEventListener("change", renderChart);
  $("#expense-search").addEventListener("input", renderExpenses);
  $("#category-filter").addEventListener("change", renderExpenses);
  $("#report-year").addEventListener("change", renderReport);
  $("#export-expenses").addEventListener("click", exportExpenses);
  $("#export-report").addEventListener("click", exportReport);

  renderAll();
})();

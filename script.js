const STORAGE_KEY = "aurora_library_state_v2";
const DAY_MS = 86_400_000;

const elements = {
  form: document.getElementById("book-form"),
  id: document.getElementById("book-id"),
  title: document.getElementById("title"),
  author: document.getElementById("author"),
  genre: document.getElementById("genre"),
  year: document.getElementById("year"),
  totalCopies: document.getElementById("total-copies"),
  rating: document.getElementById("rating"),
  shelf: document.getElementById("shelf"),
  resetBtn: document.getElementById("reset-btn"),
  search: document.getElementById("search"),
  statusFilter: document.getElementById("status-filter"),
  genreFilter: document.getElementById("genre-filter"),
  sortBy: document.getElementById("sort-by"),
  tableBody: document.getElementById("book-table-body"),
  stats: document.getElementById("stats"),
  emptyTemplate: document.getElementById("empty-state-template"),
  focusCount: document.getElementById("focus-count"),
  focusCopy: document.getElementById("focus-copy"),
  loanList: document.getElementById("loan-list"),
  genreChart: document.getElementById("genre-chart"),
  activityLog: document.getElementById("activity-log"),
  clearFilterBtn: document.getElementById("clear-filter-btn"),
  seedBtn: document.getElementById("seed-btn"),
  exportBtn: document.getElementById("export-btn"),
  importFile: document.getElementById("import-file"),
  checkoutDialog: document.getElementById("checkout-dialog"),
  checkoutForm: document.getElementById("checkout-form"),
  checkoutBookId: document.getElementById("checkout-book-id"),
  checkoutTitle: document.getElementById("checkout-title"),
  patronName: document.getElementById("patron-name"),
  dueDate: document.getElementById("due-date"),
  cancelCheckout: document.getElementById("cancel-checkout"),
  closeDialog: document.getElementById("close-dialog"),
};

let state = loadState();

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysUntil(dateString) {
  const today = new Date(todayIso());
  return Math.ceil((new Date(dateString) - today) / DAY_MS);
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return createSeedState();

  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed.books) || !Array.isArray(parsed.loans)) return createSeedState();

  return {
    books: parsed.books.map(normalizeBook),
    loans: parsed.loans.map(normalizeLoan),
    activity: Array.isArray(parsed.activity) ? parsed.activity.slice(0, 12) : [],
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createSeedState() {
  const books = [
    { title: "Project Hail Mary", author: "Andy Weir", genre: "Science Fiction", year: 2021, totalCopies: 5, rating: 4.8, shelf: "A-14" },
    { title: "The Midnight Library", author: "Matt Haig", genre: "Literary Fiction", year: 2020, totalCopies: 4, rating: 4.1, shelf: "B-02" },
    { title: "Clean Code", author: "Robert C. Martin", genre: "Programming", year: 2008, totalCopies: 3, rating: 4.6, shelf: "T-09" },
    { title: "Atomic Habits", author: "James Clear", genre: "Self-help", year: 2018, totalCopies: 6, rating: 4.7, shelf: "S-11" },
    { title: "The Pragmatic Programmer", author: "Andrew Hunt", genre: "Programming", year: 1999, totalCopies: 2, rating: 4.8, shelf: "T-10" },
    { title: "Braiding Sweetgrass", author: "Robin Wall Kimmerer", genre: "Nature", year: 2013, totalCopies: 3, rating: 4.7, shelf: "N-04" },
  ].map((book) => normalizeBook({ id: uid(), ...book }));

  const loans = [
    { id: uid(), bookId: books[0].id, patron: "Maya Chen", checkoutDate: addDays(-5), dueDate: addDays(9), returnedDate: "" },
    { id: uid(), bookId: books[2].id, patron: "Liam Carter", checkoutDate: addDays(-22), dueDate: addDays(-8), returnedDate: "" },
    { id: uid(), bookId: books[4].id, patron: "Noah Patel", checkoutDate: addDays(-3), dueDate: addDays(11), returnedDate: "" },
  ].map(normalizeLoan);

  return {
    books,
    loans,
    activity: [
      { id: uid(), text: "Demo collection initialized", at: new Date().toISOString() },
      { id: uid(), text: "Clean Code flagged as overdue", at: new Date().toISOString() },
    ],
  };
}

function normalizeBook(book) {
  return {
    id: book.id || uid(),
    title: String(book.title || "Untitled").trim(),
    author: String(book.author || "Unknown").trim(),
    genre: String(book.genre || "General").trim(),
    year: Number(book.year) || new Date().getFullYear(),
    totalCopies: Math.max(1, Number(book.totalCopies) || 1),
    rating: Math.min(5, Math.max(1, Number(book.rating) || 4)),
    shelf: String(book.shelf || "NEW").trim(),
  };
}

function normalizeLoan(loan) {
  return {
    id: loan.id || uid(),
    bookId: loan.bookId,
    patron: String(loan.patron || "Guest Patron").trim(),
    checkoutDate: loan.checkoutDate || todayIso(),
    dueDate: loan.dueDate || addDays(14),
    returnedDate: loan.returnedDate || "",
  };
}

function activeLoans(bookId) {
  return state.loans.filter((loan) => loan.bookId === bookId && !loan.returnedDate);
}

function availableCopies(book) {
  return Math.max(0, book.totalCopies - activeLoans(book.id).length);
}

function overdueLoans() {
  return state.loans.filter((loan) => !loan.returnedDate && daysUntil(loan.dueDate) < 0);
}

function addActivity(text) {
  state.activity = [{ id: uid(), text, at: new Date().toISOString() }, ...state.activity].slice(0, 12);
}

function saveAndRender() {
  saveState();
  render();
}

function resetForm() {
  elements.form.reset();
  elements.id.value = "";
  elements.rating.value = "4.5";
  elements.totalCopies.value = "1";
  elements.title.focus();
}

function validateBook(payload) {
  if (!payload.title || !payload.author || !payload.genre || !payload.shelf) return "All text fields are required.";
  if (payload.totalCopies < 1) return "Total copies must be at least 1.";
  if (payload.year < 1000 || payload.year > 2100) return "Published year must be between 1000 and 2100.";
  if (payload.rating < 1 || payload.rating > 5) return "Rating must be between 1 and 5.";
  return "";
}

function upsertBook(event) {
  event.preventDefault();
  const payload = normalizeBook({
    id: elements.id.value || uid(),
    title: elements.title.value,
    author: elements.author.value,
    genre: elements.genre.value,
    year: elements.year.value,
    totalCopies: elements.totalCopies.value,
    rating: elements.rating.value,
    shelf: elements.shelf.value,
  });

  const error = validateBook(payload);
  if (error) {
    alert(error);
    return;
  }

  const currentLoans = activeLoans(payload.id).length;
  if (currentLoans > payload.totalCopies) {
    alert(`This book has ${currentLoans} active loans. Increase copies or return loans before lowering inventory.`);
    return;
  }

  const exists = state.books.some((book) => book.id === payload.id);
  state.books = exists ? state.books.map((book) => (book.id === payload.id ? payload : book)) : [payload, ...state.books];
  addActivity(`${exists ? "Updated" : "Added"} ${payload.title}`);
  resetForm();
  saveAndRender();
}

function editBook(id) {
  const book = state.books.find((item) => item.id === id);
  if (!book) return;
  elements.id.value = book.id;
  elements.title.value = book.title;
  elements.author.value = book.author;
  elements.genre.value = book.genre;
  elements.year.value = book.year;
  elements.totalCopies.value = book.totalCopies;
  elements.rating.value = book.rating;
  elements.shelf.value = book.shelf;
  elements.title.focus();
}

function deleteBook(id) {
  const book = state.books.find((item) => item.id === id);
  if (!book || activeLoans(id).length > 0) {
    alert("Return all active loans before deleting this title.");
    return;
  }
  if (!confirm(`Delete ${book.title} from the collection?`)) return;
  state.books = state.books.filter((item) => item.id !== id);
  state.loans = state.loans.filter((loan) => loan.bookId !== id);
  addActivity(`Deleted ${book.title}`);
  saveAndRender();
}

function openCheckout(id) {
  const book = state.books.find((item) => item.id === id);
  if (!book || availableCopies(book) < 1) return;
  elements.checkoutBookId.value = id;
  elements.checkoutTitle.textContent = `Checkout ${book.title}`;
  elements.patronName.value = "";
  elements.dueDate.value = addDays(14);
  elements.checkoutDialog.showModal();
  elements.patronName.focus();
}

function checkoutBook(event) {
  event.preventDefault();
  const book = state.books.find((item) => item.id === elements.checkoutBookId.value);
  if (!book || availableCopies(book) < 1) return;
  const loan = normalizeLoan({
    id: uid(),
    bookId: book.id,
    patron: elements.patronName.value,
    checkoutDate: todayIso(),
    dueDate: elements.dueDate.value,
  });
  state.loans.unshift(loan);
  addActivity(`${loan.patron} checked out ${book.title}`);
  elements.checkoutDialog.close();
  saveAndRender();
}

function returnLoan(loanId) {
  const loan = state.loans.find((item) => item.id === loanId);
  const book = state.books.find((item) => item.id === loan?.bookId);
  if (!loan || !book) return;
  loan.returnedDate = todayIso();
  addActivity(`${loan.patron} returned ${book.title}`);
  saveAndRender();
}

function currentBookStatus(book) {
  const active = activeLoans(book.id);
  if (active.some((loan) => daysUntil(loan.dueDate) < 0)) return "overdue";
  if (active.length > 0) return "checked-out";
  return "available";
}

function filteredBooks() {
  const query = elements.search.value.trim().toLowerCase();
  const status = elements.statusFilter.value;
  const genre = elements.genreFilter.value;
  const sort = elements.sortBy.value;

  return state.books
    .filter((book) => {
      const patrons = activeLoans(book.id).map((loan) => loan.patron).join(" ");
      const haystack = [book.title, book.author, book.genre, book.shelf, patrons].join(" ").toLowerCase();
      const matchesQuery = haystack.includes(query);
      const matchesStatus = status === "all" || currentBookStatus(book) === status;
      const matchesGenre = genre === "all" || book.genre === genre;
      return matchesQuery && matchesStatus && matchesGenre;
    })
    .sort((a, b) => {
      if (sort === "year-desc") return b.year - a.year;
      if (sort === "rating-desc") return b.rating - a.rating;
      if (sort === "availability-desc") return availableCopies(b) - availableCopies(a);
      return a[sort].localeCompare(b[sort]);
    });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
}

function renderStats() {
  const totalTitles = state.books.length;
  const totalCopies = state.books.reduce((sum, book) => sum + book.totalCopies, 0);
  const active = state.loans.filter((loan) => !loan.returnedDate).length;
  const available = state.books.reduce((sum, book) => sum + availableCopies(book), 0);
  const overdue = overdueLoans().length;

  elements.stats.innerHTML = [
    ["Titles", totalTitles, "unique records"],
    ["Copies", totalCopies, "owned inventory"],
    ["Available", available, "ready to loan"],
    ["Active Loans", active, "currently out"],
    ["Overdue", overdue, "needs follow-up"],
  ]
    .map(([label, value, helper]) => `<article class="metric-card"><span>${label}</span><strong>${value}</strong><small>${helper}</small></article>`)
    .join("");

  elements.focusCount.textContent = overdue === 1 ? "1 overdue" : `${overdue} overdue`;
  elements.focusCopy.textContent = overdue > 0 ? "Review circulation desk and contact patrons." : "Everything is running smoothly.";
}

function renderGenreFilter() {
  const current = elements.genreFilter.value;
  const genres = [...new Set(state.books.map((book) => book.genre))].sort();
  elements.genreFilter.innerHTML = `<option value="all">All genres</option>${genres.map((genre) => `<option value="${escapeHtml(genre)}">${escapeHtml(genre)}</option>`).join("")}`;
  elements.genreFilter.value = genres.includes(current) ? current : "all";
}

function renderTable() {
  const list = filteredBooks();
  elements.tableBody.innerHTML = "";

  if (list.length === 0) {
    elements.tableBody.appendChild(elements.emptyTemplate.content.cloneNode(true));
    return;
  }

  list.forEach((book) => {
    const status = currentBookStatus(book);
    const loans = activeLoans(book.id);
    const loanSummary = loans.length
      ? loans.map((loan) => `${escapeHtml(loan.patron)} · due ${escapeHtml(loan.dueDate)}`).join("<br>")
      : "No active loans";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><div class="book-title">${escapeHtml(book.title)}</div><div class="book-meta">${escapeHtml(book.author)} · ${book.year}</div></td>
      <td>${escapeHtml(book.genre)}</td>
      <td>${escapeHtml(book.shelf)}</td>
      <td>★ ${book.rating.toFixed(1)}</td>
      <td><span class="badge ${status}">${status.replace("-", " ")}</span><div class="muted">${availableCopies(book)} of ${book.totalCopies} available</div></td>
      <td><div class="muted">${loanSummary}</div><div class="actions">
        <button class="btn-small" data-action="edit" data-id="${book.id}">Edit</button>
        <button class="btn-small btn-success" data-action="checkout" data-id="${book.id}" ${availableCopies(book) < 1 ? "disabled" : ""}>Checkout</button>
        <button class="btn-small btn-danger" data-action="delete" data-id="${book.id}">Delete</button>
      </div></td>
    `;
    elements.tableBody.appendChild(tr);
  });
}

function renderLoans() {
  const loans = state.loans.filter((loan) => !loan.returnedDate);
  if (loans.length === 0) {
    elements.loanList.innerHTML = `<p class="muted">No active loans. The circulation desk is clear.</p>`;
    return;
  }

  elements.loanList.innerHTML = loans
    .map((loan) => {
      const book = state.books.find((item) => item.id === loan.bookId);
      const days = daysUntil(loan.dueDate);
      const label = days < 0 ? `${Math.abs(days)} days overdue` : `due in ${days} days`;
      return `<article class="loan-card ${days < 0 ? "overdue" : ""}">
        <strong>${escapeHtml(book?.title || "Unknown title")}</strong>
        <span>${escapeHtml(loan.patron)} · ${escapeHtml(label)}</span>
        <small class="muted">Checked out ${escapeHtml(loan.checkoutDate)} · Due ${escapeHtml(loan.dueDate)}</small>
        <button class="btn-small" data-action="return" data-loan-id="${loan.id}">Mark returned</button>
      </article>`;
    })
    .join("");
}

function renderGenres() {
  const counts = state.books.reduce((acc, book) => ({ ...acc, [book.genre]: (acc[book.genre] || 0) + 1 }), {});
  const max = Math.max(1, ...Object.values(counts));
  elements.genreChart.innerHTML = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([genre, count]) => `<div class="genre-row"><strong>${escapeHtml(genre)} · ${count}</strong><div class="genre-line"><span style="width:${(count / max) * 100}%"></span></div></div>`)
    .join("");
}

function renderActivity() {
  elements.activityLog.innerHTML = state.activity
    .map((item) => `<li><strong>${escapeHtml(item.text)}</strong><br><small class="muted">${new Date(item.at).toLocaleString()}</small></li>`)
    .join("");
}

function render() {
  renderGenreFilter();
  renderStats();
  renderTable();
  renderLoans();
  renderGenres();
  renderActivity();
}

function clearFilters() {
  elements.search.value = "";
  elements.statusFilter.value = "all";
  elements.genreFilter.value = "all";
  elements.sortBy.value = "title";
  render();
}

function exportState() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `aurora-library-${todayIso()}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function importState(event) {
  const [file] = event.target.files;
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    const parsed = JSON.parse(reader.result);
    state = {
      books: Array.isArray(parsed.books) ? parsed.books.map(normalizeBook) : [],
      loans: Array.isArray(parsed.loans) ? parsed.loans.map(normalizeLoan) : [],
      activity: Array.isArray(parsed.activity) ? parsed.activity : [],
    };
    addActivity("Imported library data");
    saveAndRender();
  });
  reader.readAsText(file);
  event.target.value = "";
}

elements.form.addEventListener("submit", upsertBook);
elements.resetBtn.addEventListener("click", resetForm);
elements.checkoutForm.addEventListener("submit", checkoutBook);
elements.cancelCheckout.addEventListener("click", () => elements.checkoutDialog.close());
elements.closeDialog.addEventListener("click", () => elements.checkoutDialog.close());
elements.clearFilterBtn.addEventListener("click", clearFilters);
elements.exportBtn.addEventListener("click", exportState);
elements.importFile.addEventListener("change", importState);
elements.seedBtn.addEventListener("click", () => {
  state = createSeedState();
  addActivity("Demo data reloaded");
  saveAndRender();
});
[elements.search, elements.statusFilter, elements.genreFilter, elements.sortBy].forEach((element) => element.addEventListener("input", render));

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const { action, id, loanId } = target.dataset;
  if (action === "edit") editBook(id);
  if (action === "delete") deleteBook(id);
  if (action === "checkout") openCheckout(id);
  if (action === "return") returnLoan(loanId);
});

resetForm();
render();

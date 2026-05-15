const STORAGE_KEY = "library_books_v1";

const elements = {
  form: document.getElementById("book-form"),
  id: document.getElementById("book-id"),
  title: document.getElementById("title"),
  author: document.getElementById("author"),
  genre: document.getElementById("genre"),
  year: document.getElementById("year"),
  totalCopies: document.getElementById("total-copies"),
  resetBtn: document.getElementById("reset-btn"),
  search: document.getElementById("search"),
  statusFilter: document.getElementById("status-filter"),
  sortBy: document.getElementById("sort-by"),
  tableBody: document.getElementById("book-table-body"),
  stats: document.getElementById("stats"),
  emptyTemplate: document.getElementById("empty-state-template"),
};

let books = loadBooks();

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
}

function loadBooks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : seedBooks();
  } catch {
    return seedBooks();
  }
}

function saveBooks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

function seedBooks() {
  const sample = [
    { title: "Clean Code", author: "Robert C. Martin", genre: "Programming", year: 2008, totalCopies: 3, borrowedCopies: 1 },
    { title: "Atomic Habits", author: "James Clear", genre: "Self-help", year: 2018, totalCopies: 4, borrowedCopies: 0 },
    { title: "The Pragmatic Programmer", author: "Andrew Hunt", genre: "Programming", year: 1999, totalCopies: 2, borrowedCopies: 2 },
  ].map((b) => ({ id: uid(), ...b }));

  localStorage.setItem(STORAGE_KEY, JSON.stringify(sample));
  return sample;
}

function availableCopies(book) {
  return Math.max(0, book.totalCopies - book.borrowedCopies);
}

function resetForm() {
  elements.form.reset();
  elements.id.value = "";
  elements.title.focus();
}

function validateInputs(payload) {
  if (payload.totalCopies < 1) return "Total copies must be at least 1.";
  if (payload.year < 1000 || payload.year > 2100) return "Published year must be between 1000 and 2100.";
  return "";
}

function upsertBook(event) {
  event.preventDefault();

  const payload = {
    title: elements.title.value.trim(),
    author: elements.author.value.trim(),
    genre: elements.genre.value.trim(),
    year: Number(elements.year.value),
    totalCopies: Number(elements.totalCopies.value),
  };

  const error = validateInputs(payload);
  if (error) {
    alert(error);
    return;
  }

  const existingId = elements.id.value;

  if (existingId) {
    books = books.map((b) => {
      if (b.id !== existingId) return b;
      const borrowedCopies = Math.min(b.borrowedCopies, payload.totalCopies);
      return { ...b, ...payload, borrowedCopies };
    });
  } else {
    books.unshift({ id: uid(), ...payload, borrowedCopies: 0 });
  }

  saveBooks();
  resetForm();
  render();
}

function editBook(id) {
  const book = books.find((b) => b.id === id);
  if (!book) return;
  elements.id.value = book.id;
  elements.title.value = book.title;
  elements.author.value = book.author;
  elements.genre.value = book.genre;
  elements.year.value = book.year;
  elements.totalCopies.value = book.totalCopies;
  elements.title.focus();
}

function deleteBook(id) {
  const confirmed = confirm("Delete this book from catalog?");
  if (!confirmed) return;
  books = books.filter((b) => b.id !== id);
  saveBooks();
  render();
}

function toggleBorrow(id) {
  books = books.map((b) => {
    if (b.id !== id) return b;

    if (availableCopies(b) > 0) {
      return { ...b, borrowedCopies: b.borrowedCopies + 1 };
    }

    if (b.borrowedCopies > 0) {
      return { ...b, borrowedCopies: b.borrowedCopies - 1 };
    }

    return b;
  });

  saveBooks();
  render();
}

function filteredBooks() {
  const query = elements.search.value.trim().toLowerCase();
  const status = elements.statusFilter.value;
  const sort = elements.sortBy.value;

  const list = books
    .filter((b) => {
      const textMatch = [b.title, b.author, b.genre].some((v) => v.toLowerCase().includes(query));
      if (!textMatch) return false;
      if (status === "available") return availableCopies(b) > 0;
      if (status === "unavailable") return availableCopies(b) === 0;
      return true;
    })
    .sort((a, b) => {
      if (sort === "year") return a.year - b.year;
      return a[sort].localeCompare(b[sort]);
    });

  return list;
}

function renderStats() {
  const totalTitles = books.length;
  const totalCopies = books.reduce((sum, b) => sum + b.totalCopies, 0);
  const borrowed = books.reduce((sum, b) => sum + b.borrowedCopies, 0);
  const available = totalCopies - borrowed;

  elements.stats.innerHTML = `
    <article class="stat-card"><h3>Total Titles</h3><p>${totalTitles}</p></article>
    <article class="stat-card"><h3>Total Copies</h3><p>${totalCopies}</p></article>
    <article class="stat-card"><h3>Borrowed</h3><p>${borrowed}</p></article>
    <article class="stat-card"><h3>Available</h3><p>${available}</p></article>
  `;
}

function render() {
  const list = filteredBooks();
  elements.tableBody.innerHTML = "";

  if (list.length === 0) {
    elements.tableBody.appendChild(elements.emptyTemplate.content.cloneNode(true));
  } else {
    list.forEach((book) => {
      const tr = document.createElement("tr");
      const available = availableCopies(book);
      const statusClass = available > 0 ? "available" : "unavailable";
      const statusText = available > 0 ? "Available" : "Unavailable";

      tr.innerHTML = `
        <td>${book.title}</td>
        <td>${book.author}</td>
        <td>${book.genre}</td>
        <td>${book.year}</td>
        <td>
          <span class="badge ${statusClass}">${statusText}</span>
          <small> (${available}/${book.totalCopies})</small>
        </td>
        <td class="actions">
          <button class="btn-small" data-action="edit" data-id="${book.id}">Edit</button>
          <button class="btn-small btn-danger" data-action="delete" data-id="${book.id}">Delete</button>
          <button class="btn-small btn-success" data-action="borrow" data-id="${book.id}">
            ${available > 0 ? "Borrow" : "Return"}
          </button>
        </td>
      `;

      elements.tableBody.appendChild(tr);
    });
  }

  renderStats();
}

elements.form.addEventListener("submit", upsertBook);
elements.resetBtn.addEventListener("click", resetForm);
[elements.search, elements.statusFilter, elements.sortBy].forEach((el) => el.addEventListener("input", render));

elements.tableBody.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const action = target.dataset.action;
  const id = target.dataset.id;
  if (!action || !id) return;

  if (action === "edit") editBook(id);
  if (action === "delete") deleteBook(id);
  if (action === "borrow") toggleBorrow(id);
});

render();

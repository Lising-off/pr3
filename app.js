const users = [
  { id: 1, name: "Анна" },
  { id: 2, name: "Иван" },
  { id: 3, name: "Мария" }
];

const books = [
  { id: 1, title: "Война и мир", author: "Л. Толстой", year: 1869, genre: "Роман", rating: 4.8, available: true },
  { id: 2, title: "Собачье сердце", author: "М. Булгаков", year: 1925, genre: "Повесть", rating: 4.6, available: true },
  { id: 3, title: "Преступление и наказание", author: "Ф. Достоевский", year: 1866, genre: "Роман", rating: 4.9, available: false },
  { id: 4, title: "Мастер и Маргарита", author: "М. Булгаков", year: 1967, genre: "Роман", rating: 4.9, available: true },
  { id: 5, title: "Дюна", author: "Ф. Герберт", year: 1965, genre: "Фантастика", rating: 4.7, available: true },
  { id: 6, title: "1984", author: "Дж. Оруэлл", year: 1949, genre: "Антиутопия", rating: 4.2, available: false }
];

const loans = [
  { id: 1, userId: 1, bookId: 1, takenAt: "2026-10-01", returnedAt: "2026-10-10", rating: 5 },
  { id: 2, userId: 1, bookId: 2, takenAt: "2026-10-15", returnedAt: "2026-10-25", rating: 4 },
  { id: 3, userId: 1, bookId: 4, takenAt: "2026-11-02", returnedAt: null, rating: null },
  { id: 4, userId: 1, bookId: 5, takenAt: "2026-11-05", returnedAt: null, rating: null },
  { id: 5, userId: 2, bookId: 3, takenAt: "2026-11-01", returnedAt: null, rating: null }
];

class Library {
  constructor({ books = [], users = [], loans = [] } = {}) {
    this.books = books;
    this.users = users;
    this.loans = loans;
    this.currentUser = null;
  }

  find({ query = "", genre = "", sortKey = null, sortDir = 1 } = {}) {
    const q = query.trim().toLowerCase();
    let result = this.books.filter(book => {
      const matchesQuery = !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q);
      const matchesGenre = !genre || book.genre === genre;
      return matchesQuery && matchesGenre;
    });

    if (sortKey) {
      result = [...result].sort((a, b) => {
        const valA = a[sortKey];
        const valB = b[sortKey];
        let cmp = 0;
        if (typeof valA === "string" && typeof valB === "string") {
          cmp = valA.localeCompare(valB, "ru");
        } else {
          cmp = valA - valB;
        }
        return cmp * sortDir;
      });
    }

    return result;
  }

  takeBook(bookId) {
    if (!this.currentUser) {
      throw new Error("Войдите, чтобы взять книгу");
    }
    const book = this.books.find(b => b.id === bookId);
    if (!book) {
      throw new Error("Книга не найдена");
    }
    if (!book.available) {
      throw new Error("Книга уже выдана");
    }

    const maxId = this.loans.length ? Math.max(...this.loans.map(l => l.id)) : 0;
    const newLoan = {
      id: maxId + 1,
      userId: this.currentUser.id,
      bookId: book.id,
      takenAt: new Date().toISOString().slice(0, 10),
      returnedAt: null,
      rating: null
    };
    this.loans.push(newLoan);
    book.available = false;
    return newLoan;
  }

  getActiveLoans(userId) {
    return this.loans.filter(l => l.userId === userId && !l.returnedAt);
  }
}

const library = new Library({ books, users, loans });
library.currentUser = users[0];

const yearSpan = document.querySelector("#year");
if (yearSpan) yearSpan.textContent = new Date().getFullYear();

const greeting = document.querySelector("#user-greeting");
if (greeting && library.currentUser) {
  greeting.innerHTML = `Здравствуйте, <b>${library.currentUser.name}</b>!`;
}

const state = {
  query: "",
  genre: "",
  sortKey: null,
  sortDir: 1
};

function createRow(book) {
  const tr = document.createElement("tr");
  tr.dataset.id = book.id;
  tr.dataset.available = book.available;

  const tdId = document.createElement("td");
  tdId.textContent = book.id;

  const tdTitle = document.createElement("td");
  tdTitle.textContent = book.title;

  const tdAuthor = document.createElement("td");
  tdAuthor.textContent = book.author;

  const tdYear = document.createElement("td");
  tdYear.textContent = book.year;

  const tdGenre = document.createElement("td");
  tdGenre.textContent = book.genre;

  const tdRating = document.createElement("td");
  const fullStars = Math.round(book.rating);
  tdRating.textContent = "★".repeat(fullStars) + "☆".repeat(5 - fullStars);
  tdRating.dataset.value = book.rating;
  if (book.rating >= 4.7) tdRating.classList.add("top");

  const tdAction = document.createElement("td");
  const btn = document.createElement("button");
  btn.className = "take";
  btn.type = "button";
  btn.disabled = !book.available;
  btn.textContent = book.available ? "Взять" : "Выдана";
  btn.setAttribute("title", book.available ? "Взять книгу" : "Книга выдана");
  btn.addEventListener("click", () => take(book.id));

  tdAction.append(btn);

  tr.append(tdId, tdTitle, tdAuthor, tdYear, tdGenre, tdRating, tdAction);
  return tr;
}

function renderCatalog(list) {
  const catalogBody = document.querySelector("#catalog tbody");
  if (!catalogBody) return;

  if (list.length === 0) {
    const emptyRow = document.createElement("tr");
    const emptyCell = document.createElement("td");
    emptyCell.colSpan = 7;
    emptyCell.textContent = "Книги не найдены";
    emptyRow.append(emptyCell);
    catalogBody.replaceChildren(emptyRow);
    return;
  }
  const rows = list.map(book => createRow(book));
  catalogBody.replaceChildren(...rows);
}

function take(bookId) {
  try {
    library.takeBook(bookId);
    refresh();
    renderMyBooks();
  } catch (e) {
    alert(e.message);
  }
}

function renderMyBooks() {
  const list = document.querySelector("#my-list");
  if (!list) return;

  if (!library.currentUser) {
    list.replaceChildren();
    return;
  }

  const active = library.getActiveLoans(library.currentUser.id);
  const tpl = document.querySelector("#my-book-tpl");

  if (active.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Нет книг на руках";
    list.replaceChildren(li);
    return;
  }

  const items = active.map(loan => {
    const book = books.find(b => b.id === loan.bookId);
    if (!tpl) {
      const li = document.createElement("li");
      li.textContent = `${book ? book.title : "Неизвестная книга"} — взята ${loan.takenAt}`;
      return li;
    }
    const fragment = tpl.content.cloneNode(true);
    fragment.querySelector(".title").textContent = book ? book.title : "Неизвестная книга";
    fragment.querySelector(".date").textContent = loan.takenAt;
    return fragment;
  });

  list.replaceChildren(...items);
}

function renderHistory() {
  const historyList = document.querySelector("#history");
  if (!historyList) return;

  if (!library.currentUser) {
    historyList.replaceChildren();
    return;
  }

  const returned = library.loans.filter(
    l => l.userId === library.currentUser.id && l.returnedAt
  );

  if (returned.length === 0) {
    const li = document.createElement("li");
    li.textContent = "История пуста";
    historyList.replaceChildren(li);
    return;
  }

  const items = returned.map(loan => {
    const book = books.find(b => b.id === loan.bookId);
    const starsCount = loan.rating || 0;
    const stars = "★".repeat(starsCount) + "☆".repeat(5 - starsCount);
    const li = document.createElement("li");
    li.textContent = `${book ? book.title : "Неизвестная книга"} — ${stars}`;
    return li;
  });

  historyList.replaceChildren(...items);
}

function refresh() {
  const list = library.find(state);
  renderCatalog(list);
  renderMyBooks();
  renderHistory();
}

const searchInput = document.querySelector("#q");
if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    refresh();
  });
}

const genreSelect = document.querySelector("#genre-filter");
if (genreSelect) {
  genreSelect.addEventListener("change", (e) => {
    state.genre = e.target.value;
    refresh();
  });
}

document.querySelectorAll("th[data-sort]").forEach(th => {
  th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (state.sortKey === key) {
      state.sortDir = -state.sortDir;
    } else {
      state.sortKey = key;
      state.sortDir = 1;
    }
    refresh();
  });
});

const loginForm = document.querySelector("#login");
const loginToggle = document.querySelector("#login-toggle");

if (loginToggle && loginForm) {
  loginToggle.addEventListener("click", () => {
    const isHidden = loginForm.classList.toggle("hidden");
    loginToggle.textContent = isHidden ? "Войти" : "Закрыть";
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !loginForm.classList.contains("hidden")) {
      loginForm.classList.add("hidden");
      loginToggle.textContent = "Войти";
    }
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameInput = document.querySelector("#login-name");
    const name = nameInput ? nameInput.value.trim() : "";
    if (name) {
      library.currentUser = { id: 1, name };
      if (greeting) greeting.innerHTML = `Здравствуйте, <b>${name}</b>!`;
    }
    loginForm.classList.add("hidden");
    loginToggle.textContent = "Войти";
    refresh();
  });
}

refresh();
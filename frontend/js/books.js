const Books = (() => {
  let allBooks = [];

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  function render(list) {
    const tbody = document.getElementById("books-tbody");
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-row">No books yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map((b) => `
      <tr>
        <td>${escapeHtml(b.isbn)}</td>
        <td>${escapeHtml(b.title)}</td>
        <td>${escapeHtml(b.author)}</td>
        <td>${escapeHtml(b.genre) || "—"}</td>
        <td>${b.availableCopies} / ${b.totalCopies}</td>
        <td class="actions-cell">
          <button class="link-btn" onclick="Books.edit(${b.id})">Edit</button>
          <button class="link-btn danger" onclick="Books.remove(${b.id})">Delete</button>
        </td>
      </tr>
    `).join("");
  }

  async function load() {
    allBooks = await Api.get("/books");
    render(allBooks);
  }

  function resetForm() {
    document.getElementById("book-form").hidden = true;
    document.getElementById("book-form").reset();
    document.getElementById("book-id").value = "";
    document.getElementById("book-submit-btn").textContent = "Create Book";
    document.getElementById("toggle-book-form").textContent = "+ Add Book";
    document.getElementById("book-error").hidden = true;
  }

  function edit(id) {
    const book = allBooks.find((b) => b.id === id);
    if (!book) return;
    document.getElementById("book-id").value = book.id;
    document.getElementById("book-isbn").value = book.isbn;
    document.getElementById("book-title").value = book.title;
    document.getElementById("book-author").value = book.author;
    document.getElementById("book-genre").value = book.genre || "";
    document.getElementById("book-publisher").value = book.publisher || "";
    document.getElementById("book-year").value = book.publishedYear || "";
    document.getElementById("book-copies").value = book.totalCopies;
    document.getElementById("book-submit-btn").textContent = "Update Book";
    document.getElementById("toggle-book-form").textContent = "Cancel";
    document.getElementById("book-form").hidden = false;
    document.getElementById("book-form").scrollIntoView({ behavior: "smooth" });
  }

  async function remove(id) {
    if (!confirm("Delete this book?")) return;
    await Api.del(`/books/${id}`);
    load();
  }

  function buildPayload() {
    return {
      isbn: document.getElementById("book-isbn").value.trim(),
      title: document.getElementById("book-title").value.trim(),
      author: document.getElementById("book-author").value.trim(),
      genre: document.getElementById("book-genre").value.trim(),
      publisher: document.getElementById("book-publisher").value.trim(),
      publishedYear: document.getElementById("book-year").value ? Number(document.getElementById("book-year").value) : null,
      totalCopies: Number(document.getElementById("book-copies").value),
    };
  }

  function init() {
    document.getElementById("toggle-book-form").addEventListener("click", () => {
      const form = document.getElementById("book-form");
      if (!form.hidden) { resetForm(); return; }
      form.hidden = false;
      document.getElementById("toggle-book-form").textContent = "Cancel";
    });

    document.getElementById("book-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById("book-error");
      errorEl.hidden = true;
      const id = document.getElementById("book-id").value;
      try {
        if (id) {
          await Api.put(`/books/${id}`, buildPayload());
        } else {
          await Api.post("/books", buildPayload());
        }
        resetForm();
        load();
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.hidden = false;
      }
    });

    document.getElementById("book-search").addEventListener("input", async (e) => {
      const q = e.target.value.trim();
      if (!q) { render(allBooks); return; }
      const results = await Api.get(`/books?search=${encodeURIComponent(q)}`);
      render(results);
    });
  }

  document.addEventListener("DOMContentLoaded", init);

  return { load, edit, remove, allBooks: () => allBooks };
})();

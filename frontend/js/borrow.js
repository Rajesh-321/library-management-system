const Borrow = (() => {
  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  function statusBadge(status) {
    const map = { BORROWED: "badge-active", RETURNED: "badge-done", OVERDUE: "badge-danger" };
    return `<span class="badge ${map[status] || ""}">${status}</span>`;
  }

  function renderLoans(list) {
    const tbody = document.getElementById("borrow-tbody");
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="empty-row">No borrow records yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.slice().reverse().map((r) => `
      <tr>
        <td>${escapeHtml(r.book?.title)}</td>
        <td>${escapeHtml(r.member?.firstName)} ${escapeHtml(r.member?.lastName)}</td>
        <td>${r.borrowDate || "—"}</td>
        <td>${r.dueDate || "—"}</td>
        <td>${statusBadge(r.status)}</td>
        <td>${r.fineAmount ? "₹" + r.fineAmount.toFixed(2) : "—"}</td>
        <td class="actions-cell">
          ${r.status === "BORROWED" ? `<button class="link-btn" onclick="Borrow.returnBook(${r.id})">Return</button>` : ""}
          <button class="link-btn danger" onclick="Borrow.remove(${r.id})">Remove</button>
        </td>
      </tr>
    `).join("");
  }

  function renderOverdue(list) {
    const tbody = document.getElementById("overdue-tbody");
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-row">No overdue loans. 🎉</td></tr>`;
      return;
    }
    const today = new Date();
    tbody.innerHTML = list.map((r) => {
      const daysLate = Math.max(0, Math.floor((today - new Date(r.dueDate)) / (1000 * 60 * 60 * 24)));
      return `
      <tr>
        <td>${escapeHtml(r.book?.title)}</td>
        <td>${escapeHtml(r.member?.firstName)} ${escapeHtml(r.member?.lastName)}</td>
        <td>${r.borrowDate || "—"}</td>
        <td>${r.dueDate || "—"}</td>
        <td><span class="badge badge-danger">${daysLate} day(s)</span></td>
        <td class="actions-cell">
          <button class="link-btn" onclick="Borrow.returnBook(${r.id})">Return</button>
        </td>
      </tr>`;
    }).join("");
  }

  async function populateSelects() {
    const [members, books] = await Promise.all([Api.get("/members"), Api.get("/books")]);

    const memberSelect = document.getElementById("issue-member");
    memberSelect.innerHTML = `<option value="">-- Select Member --</option>` +
      members.map((m) => `<option value="${m.id}">${escapeHtml(m.membershipNumber)} — ${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)}</option>`).join("");

    const bookSelect = document.getElementById("issue-book");
    const available = books.filter((b) => b.availableCopies > 0);
    bookSelect.innerHTML = `<option value="">-- Select Book --</option>` +
      available.map((b) => `<option value="${b.id}">${escapeHtml(b.title)} (${b.availableCopies} available)</option>`).join("");
  }

  async function load() {
    const [loans] = await Promise.all([Api.get("/borrow"), populateSelects()]);
    renderLoans(loans);
  }

  async function loadOverdue() {
    const overdue = await Api.get("/borrow/overdue");
    renderOverdue(overdue);
  }

  async function returnBook(id) {
    if (!confirm("Mark this book as returned?")) return;
    try {
      await Api.put(`/borrow/${id}/return`);
      load();
      loadOverdue();
    } catch (err) {
      alert(err.message);
    }
  }

  async function remove(id) {
    if (!confirm("Remove this borrow record? This cannot be undone.")) return;
    await Api.del(`/borrow/${id}`);
    load();
  }

  function init() {
    document.getElementById("toggle-issue-form").addEventListener("click", () => {
      const form = document.getElementById("issue-form");
      form.hidden = !form.hidden;
      document.getElementById("toggle-issue-form").textContent = form.hidden ? "+ Issue Book" : "Cancel";
    });

    document.getElementById("issue-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById("issue-error");
      errorEl.hidden = true;
      const memberId = document.getElementById("issue-member").value;
      const bookId = document.getElementById("issue-book").value;
      try {
        await Api.post("/borrow/issue", { memberId: Number(memberId), bookId: Number(bookId) });
        document.getElementById("issue-form").reset();
        document.getElementById("issue-form").hidden = true;
        document.getElementById("toggle-issue-form").textContent = "+ Issue Book";
        load();
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.hidden = false;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);

  return { load, loadOverdue, returnBook, remove };
})();

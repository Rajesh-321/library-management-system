// ---------- Sidebar nav switching ----------
const navLinks = document.querySelectorAll(".nav-link");
const views = document.querySelectorAll(".view");

function showView(viewId) {
  views.forEach((v) => (v.hidden = v.id !== viewId));
  navLinks.forEach((link) => link.classList.toggle("active", link.dataset.view === viewId));

  if (viewId === "view-dashboard") loadDashboardStats();
  if (viewId === "view-books") Books.load();
  if (viewId === "view-members") Members.load();
  if (viewId === "view-borrow") Borrow.load();
  if (viewId === "view-overdue") Borrow.loadOverdue();
}

navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    showView(link.dataset.view);
  });
});

// ---------- User chip + logout ----------
function initUserChip() {
  const username = localStorage.getItem("lms_username") || "?";
  const role = localStorage.getItem("lms_role") || "";
  document.getElementById("user-name").textContent = username;
  document.getElementById("user-role").textContent = role;
  document.getElementById("user-avatar").textContent = username[0]?.toUpperCase() || "?";
}

document.getElementById("logout-btn").addEventListener("click", () => {
  Api.clearSession();
  window.location.href = "index.html";
});

// ---------- Dashboard stats ----------
async function loadDashboardStats() {
  try {
    const [books, members, loans] = await Promise.all([
      Api.get("/books"),
      Api.get("/members"),
      Api.get("/borrow"),
    ]);

    const totalCopies = books.reduce((sum, b) => sum + (b.availableCopies || 0), 0);
    const activeLoans = loans.filter((l) => l.status === "BORROWED").length;
    const overdue = loans.filter((l) => l.status === "BORROWED" && l.dueDate && new Date(l.dueDate) < new Date()).length;

    document.getElementById("stat-books").textContent = books.length;
    document.getElementById("stat-copies").textContent = totalCopies;
    document.getElementById("stat-members").textContent = members.length;
    document.getElementById("stat-active-loans").textContent = activeLoans;
    document.getElementById("stat-overdue").textContent = overdue;
  } catch (err) {
    console.error("Failed to load dashboard stats", err);
  }
}

// ---------- init ----------
initUserChip();
loadDashboardStats();

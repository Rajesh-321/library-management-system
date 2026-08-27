const Members = (() => {
  let allMembers = [];

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str ?? "";
    return div.innerHTML;
  }

  function render(list) {
    const tbody = document.getElementById("members-tbody");
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-row">No members yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map((m) => `
      <tr>
        <td>${escapeHtml(m.membershipNumber)}</td>
        <td>${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)}</td>
        <td>${escapeHtml(m.email)}</td>
        <td>${escapeHtml(m.phone) || "—"}</td>
        <td class="actions-cell">
          <button class="link-btn" onclick="Members.edit(${m.id})">Edit</button>
          <button class="link-btn danger" onclick="Members.remove(${m.id})">Delete</button>
        </td>
      </tr>
    `).join("");
  }

  async function load() {
    allMembers = await Api.get("/members");
    render(allMembers);
  }

  function resetForm() {
    document.getElementById("member-form").hidden = true;
    document.getElementById("member-form").reset();
    document.getElementById("member-id").value = "";
    document.getElementById("member-submit-btn").textContent = "Create Member";
    document.getElementById("toggle-member-form").textContent = "+ Add Member";
    document.getElementById("member-error").hidden = true;
  }

  function edit(id) {
    const m = allMembers.find((x) => x.id === id);
    if (!m) return;
    document.getElementById("member-id").value = m.id;
    document.getElementById("member-number").value = m.membershipNumber;
    document.getElementById("member-first-name").value = m.firstName;
    document.getElementById("member-last-name").value = m.lastName;
    document.getElementById("member-email").value = m.email;
    document.getElementById("member-phone").value = m.phone || "";
    document.getElementById("member-address").value = m.address || "";
    document.getElementById("member-submit-btn").textContent = "Update Member";
    document.getElementById("toggle-member-form").textContent = "Cancel";
    document.getElementById("member-form").hidden = false;
    document.getElementById("member-form").scrollIntoView({ behavior: "smooth" });
  }

  async function remove(id) {
    if (!confirm("Delete this member?")) return;
    await Api.del(`/members/${id}`);
    load();
  }

  function buildPayload() {
    return {
      membershipNumber: document.getElementById("member-number").value.trim(),
      firstName: document.getElementById("member-first-name").value.trim(),
      lastName: document.getElementById("member-last-name").value.trim(),
      email: document.getElementById("member-email").value.trim(),
      phone: document.getElementById("member-phone").value.trim(),
      address: document.getElementById("member-address").value.trim(),
    };
  }

  function init() {
    document.getElementById("toggle-member-form").addEventListener("click", () => {
      const form = document.getElementById("member-form");
      if (!form.hidden) { resetForm(); return; }
      form.hidden = false;
      document.getElementById("toggle-member-form").textContent = "Cancel";
    });

    document.getElementById("member-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errorEl = document.getElementById("member-error");
      errorEl.hidden = true;
      const id = document.getElementById("member-id").value;
      try {
        if (id) {
          await Api.put(`/members/${id}`, buildPayload());
        } else {
          await Api.post("/members", buildPayload());
        }
        resetForm();
        load();
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.hidden = false;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);

  return { load, edit, remove, allMembers: () => allMembers };
})();

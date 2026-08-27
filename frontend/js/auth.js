function showBanner(el, message) {
  el.textContent = message;
  el.hidden = false;
}

function hideBanner(el) {
  el.hidden = true;
}

// ---------- Login page ----------
const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorBanner = document.getElementById("error-banner");
    hideBanner(errorBanner);

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const submitBtn = document.getElementById("submit-btn");

    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in...";

    try {
      const data = await Api.post("/auth/login", { username, password });
      Api.saveSession(data.token, data.username, data.role);
      window.location.href = "dashboard.html";
    } catch (err) {
      showBanner(errorBanner, err.message || "Invalid username or password");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign In";
    }
  });
}

// ---------- Register page ----------
const registerForm = document.getElementById("register-form");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errorBanner = document.getElementById("error-banner");
    const successBanner = document.getElementById("success-banner");
    hideBanner(errorBanner);
    hideBanner(successBanner);

    const payload = {
      fullName: document.getElementById("fullName").value.trim(),
      username: document.getElementById("username").value.trim(),
      email: document.getElementById("email").value.trim(),
      password: document.getElementById("password").value,
      role: document.getElementById("role").value,
    };

    try {
      await Api.post("/auth/register", payload);
      showBanner(successBanner, "Account created! Redirecting to sign in...");
      setTimeout(() => { window.location.href = "index.html"; }, 1200);
    } catch (err) {
      showBanner(errorBanner, err.message || "Registration failed");
    }
  });
}

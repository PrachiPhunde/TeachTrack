// auth.js
// Handles login / register on all auth pages

// fallback if state.js isn't loaded (for safety)
function _hasStateHelpers() {
  return typeof setCurrentUser === "function" && typeof clearCurrentUser === "function";
}

function _saveUser(user) {
  if (_hasStateHelpers()) {
    setCurrentUser(user);
  } else {
    localStorage.setItem("teachtrack_user", JSON.stringify(user));
  }
}

function _clearUser() {
  if (_hasStateHelpers()) {
    clearCurrentUser();
  } else {
    localStorage.removeItem("teachtrack_user");
  }
}

// LOGIN

async function handleLoginSubmit(e) {
  e.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();
  const msg =
    document.getElementById("loginMessage") ||
    document.getElementById("loginError");

  if (msg) msg.textContent = "";

  if (!email || !password) {
    if (msg) msg.textContent = "Please enter both email and password.";
    return;
  }

  try {
    const user = await apiLogin(email, password);
    _saveUser(user);
    // go to main app
    window.location.href = "faculty_teaching_tracker.html";
  } catch (err) {
    console.error(err);
    if (msg) msg.textContent = err.message || "Invalid credentials.";
  }
}

// REGISTER

async function handleRegisterSubmit(e) {
  e.preventDefault();

  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPassword").value.trim();

  const msg =
    document.getElementById("registerMessage") ||
    document.getElementById("regError");

  if (msg) {
    msg.textContent = "";
    msg.style.color = "#c62828";
  }

  if (!name || !email || !password) {
    if (msg) msg.textContent = "All fields are required.";
    return;
  }

  try {
    // default role TEACHER if there is no select
    const roleSelect = document.getElementById("regRole");
    const role = roleSelect ? roleSelect.value : "TEACHER";

    await apiRegister(name, email, password, role);

    if (msg) {
      msg.style.color = "#2e7d32";
      msg.textContent = "Registered successfully. You can log in now.";
    }
  } catch (err) {
    console.error(err);
    if (msg) msg.textContent = err.message || "Registration failed.";
  }
}

// LOGOUT (for pages that show logout button)

function logout() {
  _clearUser();
  window.location.href = "login.html";
}

// ---- INIT ----

document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  if (loginForm) loginForm.addEventListener("submit", handleLoginSubmit);

  const registerForm = document.getElementById("registerForm");
  if (registerForm)
    registerForm.addEventListener("submit", handleRegisterSubmit);

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) logoutBtn.addEventListener("click", logout);
});

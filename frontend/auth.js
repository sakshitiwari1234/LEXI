console.log("auth.js loaded (login+signup) ✅");

function setMsg(text, ok = false) {
  const el = document.getElementById("msg");
  if (!el) return;
  el.style.color = ok ? "#16a34a" : "#b91c1c";
  el.textContent = text || "";
}

// ---------- LOGIN ----------
const loginForm = document.getElementById("loginForm");
// login login login 

async function doLogin() {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  const res = await fetch("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json().catch(() => ({}));
  console.log("LOGIN:", res.status, data);

  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  if (!data.token) throw new Error("Token missing in response");

  localStorage.setItem("token", data.token);
  if (data.user) localStorage.setItem("user", JSON.stringify(data.user));

  setMsg("Login successful ✅ Redirecting...", true);

  // ✅ IMPORTANT FIX: go to protected app page
  window.location.replace("/dashboard.html");
}

if (loginForm) {
  console.log("Login page detected ✅");
  loginForm.onsubmit = async (e) => {
    e.preventDefault();
    try {
      setMsg("");
      await doLogin();
    } catch (err) {
      console.error("Login failed:", err);
      setMsg(err.message);
    }
  };
}

// ---------- SIGNUP ----------
const signupBtn = document.getElementById("signupBtn");

async function doSignup() {
  const name = document.getElementById("name")?.value.trim() || "";
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  const res = await fetch("/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });

  const data = await res.json().catch(() => ({}));
  console.log("SIGNUP:", res.status, data);

  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  if (!data.token) throw new Error("Token missing in response");

  localStorage.setItem("token", data.token);
  if (data.user) localStorage.setItem("user", JSON.stringify(data.user));

  setMsg("Account created ✅ Redirecting...", true);

  // ✅ go to app page
  window.location.replace("/dashboard.html");
}

if (signupBtn) {
  console.log("Signup page detected ✅");
  signupBtn.addEventListener("click", async () => {
    try {
      setMsg("");
      await doSignup();
    } catch (err) {
      console.error("Signup failed:", err);
      setMsg(err.message);
    }
    // hi there agian bruh
  });
}

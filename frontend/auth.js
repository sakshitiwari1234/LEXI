console.log("auth.js loaded v1");

// Grab the form directly (since script is at bottom of login.html)
const loginForm = document.getElementById("loginForm");
console.log("loginForm =", loginForm);

function setMsg(text) {
  const el = document.getElementById("msg");
  if (el) el.textContent = text || "";
}

async function doLogin() {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  const res = await fetch("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json().catch(() => ({}));
  console.log("login status:", res.status, data);

  if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
  if (!data.token) throw new Error("Token missing in response");

  localStorage.setItem("token", data.token);
  console.log("saved token:", localStorage.getItem("token"));
  window.location.replace("/");
}

if (loginForm) {
  // IMPORTANT: attach handler in the strongest way
  loginForm.onsubmit = async (e) => {
    e.preventDefault();
    console.log("SUBMIT FIRED");

    try {
      setMsg("");
      await doLogin();
    } catch (err) {
      console.error("Login failed:", err);
      setMsg(err.message);
    }
  };

  console.log("onsubmit handler attached ✅");
} else {
  console.log("loginForm NOT FOUND ❌ (id mismatch / wrong page)");
}

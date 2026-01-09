console.log("app.js loaded");

function token() {
  return localStorage.getItem("token");
}

function goLogin() {
  window.location.replace("/login.html");
}

async function apiFetch(url, options = {}) {
  const t = token();
  if (!t) {
    goLogin();
    return null;
  }

  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${t}`,
    },
  });

  if (res.status === 401) {
    // token invalid OR header missing
    localStorage.removeItem("token");
    goLogin();
    return null;
  }

  return res;
}

async function loadTimeline() {
  const res = await apiFetch("/notes");
  if (!res) return;

  const notes = await res.json();
  const list = document.getElementById("timeline");
  list.innerHTML = "";

  notes.forEach((note) => {
    const li = document.createElement("li");
    li.textContent = `${note.title}: ${note.summary}`;
    list.appendChild(li);
  });
}

document.getElementById("summarizeBtn")?.addEventListener("click", async () => {
  const title = document.getElementById("title").value;
  const text = document.getElementById("text").value;

  const res = await apiFetch("/summarize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, text }),
  });

  if (!res) return;
  await res.json();
  loadTimeline();
});

// on clicking the logout button again login page will render so adding event listener for this.
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    console.log("Logout clicked ✅");
    localStorage.removeItem("token");   // token delete
    localStorage.removeItem("user");    // optional
    window.location.reload();           // simplest: reload -> login state back
  });
} else {
  console.log("logoutBtn not found ❌");
}



// On load
if (!token()) goLogin();
loadTimeline();

console.log("app.js loaded");

// ---------- helpers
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
      "Content-Type": "application/json",
      Authorization: `Bearer ${t}`,
    },
  });

  if (res.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    goLogin();
    return null;
  }

  return res;
}

// ---------- page guards
function requireAuth() {
  if (!token()) goLogin();
}

// ---------- timeline loader (only if timeline exists)
async function loadTimeline() {
  const list = document.getElementById("timeline");
  if (!list) return; // prevents crash on pages without timeline

  const res = await apiFetch("/notes");
  if (!res) return;

  const notes = await res.json();
  list.innerHTML = "";

  notes.forEach((note) => {
    const li = document.createElement("li");
    li.textContent = `${note.title}: ${note.summary}`;
    list.appendChild(li);
  });
}

// ---------- summarize handler (only if button exists)
function hookSummarize() {
  const btn = document.getElementById("summarizeBtn");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const title = document.getElementById("title")?.value || "";
    const text = document.getElementById("text")?.value || "";

    const res = await apiFetch("/summarize", {
      method: "POST",
      body: JSON.stringify({ title, text }),
    });

    if (!res) return;
    await res.json();
    loadTimeline();
  });
}

// ---------- logout (redirect properly)
function hookLogout() {
  const logoutBtn = document.getElementById("logoutBtn");
  if (!logoutBtn) return;

  logoutBtn.addEventListener("click", () => {
    console.log("Logout clicked ✅");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.replace("/login.html"); // better than reload
  });
}


  const tab = new URLSearchParams(window.location.search).get("tab") || "text";

  // optional: just highlight / print tab somewhere
  const el = document.getElementById("activeTab");
  if (el) el.textContent = tab.toUpperCase();



// ---------- init
requireAuth();
hookSummarize();
hookLogout();
loadTimeline();


// hiii there 
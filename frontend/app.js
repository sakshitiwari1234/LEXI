console.log("app.js loaded");

/* =========================
   Helpers
========================= */

/** Get JWT token saved after login */
function token() {
  return localStorage.getItem("token");
}

/** Redirect user to login page */
function goLogin() {
  window.location.replace("/login.html");
}

/**
 * Fetch wrapper for protected APIs.
 * - Adds Authorization header automatically
 * - Redirects to login if token missing/expired
 */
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
      // Only set JSON content-type when we are actually sending JSON
      ...(options.body && typeof options.body === "string"
        ? { "Content-Type": "application/json" }
        : {}),
      Authorization: `Bearer ${t}`,
    },
  });

  // If token expired/invalid, force relogin
  if (res.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    goLogin();
    return null;
  }

  return res;
}

/** Ensure user is logged in (dashboard protection) */
function requireAuth() {
  if (!token()) goLogin();
}

/* =========================
   Timeline loader
========================= */

/** Load notes list and render into <ul id="timeline"> */
async function loadTimeline() {
  const list = document.getElementById("timeline");
  if (!list) return; // if timeline not present on current page, skip

  const res = await apiFetch("/notes");
  if (!res) return;

  const notes = await res.json().catch(() => []);
  list.innerHTML = "";

  notes.forEach((note) => {
    const li = document.createElement("li");
    li.textContent = `${note.title}: ${note.summary}`;
    list.appendChild(li);
  });
}

/* =========================
   Text summarization
========================= */

function hookTextSummarize() {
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

    const data = await res.json().catch(() => ({}));

    // show summary (optional)
    const box = document.getElementById("summaryBox");
    if (box) box.textContent = data.summary || "Saved.";

    loadTimeline();
  });
}

/* =========================
   PDF summarization
========================= */

function hookPdfSummarize() {
  const pdfBtn = document.getElementById("pdfSummarizeBtn");
  if (!pdfBtn) return;

  pdfBtn.addEventListener("click", async () => {
    const fileInput = document.getElementById("pdfFile");
    const file = fileInput?.files?.[0];
    const title = document.getElementById("title")?.value || "";

    if (!file) {
      alert("Please select a PDF file first.");
      return;
    }

    const t = token();
    if (!t) return goLogin();

    // FormData is used for sending files (JSON can't carry raw files properly)
    const form = new FormData();
    form.append("file", file); // MUST match upload.single("file") in backend
    form.append("title", title);
//  
    let res;
    try {
      res = await fetch("/pdf/summarize", {
        method: "POST",
        headers: { Authorization: `Bearer ${t}` }, // do NOT set Content-Type manually for FormData
        body: form,
      });
    } catch (e) {
      console.error("PDF network error:", e);
      alert("Server not reachable.");
      return;
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      alert(data.message || `PDF summarization failed (HTTP ${res.status})`);
      return;
    }

    // if(!res.ok){
    
    // alert(data.message || 'PDF summarization failed http st status resolved and also noboloi dsepraete and free with solo adventure and grlosss eople notcies fjapgalpanti and just work hard stay calm and be at peace with yourself if not the world beyour )

    // show summary in UI
    const box = document.getElementById("summaryBox");
    if (box) box.textContent = data.summary || "Saved.";

    loadTimeline();
  });
}

/* =========================
   YouTube summarization
========================= */
// youtube summarization github login 

//signup brooooooo and what should i say . i am not feeling like doing anything today really but do not what to do insteasd i want ot study very hard.

function hookYouTubeSummarize() {
  const ytBtn = document.getElementById("ytSummarizeBtn");
  if (!ytBtn) return;

  ytBtn.addEventListener("click", async () => {
    console.log("✅ YT button clicked");

    const urlOrId = document.getElementById("ytInput")?.value?.trim();
    const title = document.getElementById("title")?.value?.trim() || "";

    if (!urlOrId) {
      alert("Please paste YouTube URL or Video ID");
      return;
    }

    const res = await apiFetch("/video/summarize", {
      method: "POST",
      body: JSON.stringify({ urlOrId, title }),
    });

    if (!res) return;

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      alert(data.message || `Video summarization failed (HTTP ${res.status})`);
      return;
    }

    // show summary
    const box = document.getElementById("summaryBox");
    if (box) box.textContent = data.summary || "Saved.";

    loadTimeline();
  });
}

/* =========================
   Logout
========================= */

function hookLogout() {
  const logoutBtn = document.getElementById("logoutBtn");
  if (!logoutBtn) return;

  logoutBtn.addEventListener("click", () => {
    console.log("Logout clicked ✅");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.replace("/login.html");
  });
}

/* =========================
   Init (run once)
========================= */

requireAuth();
hookTextSummarize();
hookPdfSummarize();
hookYouTubeSummarize();
hookLogout();
loadTimeline();

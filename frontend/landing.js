console.log("landing.js loaded");

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

const hamburger = document.getElementById("hamburger");
const menu = document.getElementById("mobileMenu");
hamburger?.addEventListener("click", () => menu.classList.toggle("show"));

document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (!id || id === "#") return;

    const el = document.querySelector(id);
    if (!el) return;

    e.preventDefault();
    menu?.classList.remove("show");
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

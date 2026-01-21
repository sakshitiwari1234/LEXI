<script>
  function token() {
    return localStorage.getItem("token");
  }

  const miniMsg = document.getElementById("miniMsg");

  document.querySelectorAll(".miniLink").forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();

      const target = link.dataset.target; // text/pdf/video/timeline
// gfhfghfgjfggfhfgfgdtdttrytffgjghjghj
      // ❌ Not logged in
      if (!token()) {
        if (miniMsg) miniMsg.textContent = "Please login to access this feature.";
        setTimeout(() => window.location.href = "/login.html", 300);
        return;
      }

      // ✅ Logged in
      if (target === "timeline") {
        window.location.href = "/timeline.html";
      } else {
        window.location.href = "/dashboard.html?tab=" + encodeURIComponent(target);
      }
    });
  });
</script>

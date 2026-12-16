/**
 * FLO HUB Global UI & Navigation
 */
const App = {
  initTheme() {
    const saved = localStorage.getItem("FLO_THEME") || "light";
    document.documentElement.setAttribute("data-theme", saved);
    const btn = document.getElementById("themeToggle");
    if (btn) {
      btn.textContent = saved === "dark" ? "☀️" : "🌙";
      btn.onclick = () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("FLO_THEME", next);
        btn.textContent = next === "dark" ? "☀️" : "🌙";
        Notifications.showToast(next === "dark" ? "Đã bật Dark Mode" : "Đã bật Light Mode");
      };
    }
  },

  initMobileMenu() {
    const burger = document.getElementById("hamburgerBtn");
    const nav = document.getElementById("navLinks");
    if (burger && nav) {
      burger.onclick = () => nav.classList.toggle("mobile-open");
    }
  },

  async renderHeaderAuth() {
    const user = await Auth.getCurrentUser();
    const authSlot = document.getElementById("headerAuthSlot");
    if (!authSlot) return;
    if (user) {
      authSlot.innerHTML = `
        <a href="profile.html" class="btn btn-outline btn-sm">@${user.username} (${user.reputation_points}đ)</a>
        <button type="button" class="btn btn-outline btn-sm" onclick="Auth.logout()">Đăng xuất</button>
      `;
    } else {
      authSlot.innerHTML = `<a href="login.html" class="btn btn-primary btn-sm">Đăng nhập</a>`;
    }
  },

  renderLayout(activePage = "") {
    const headerHost = document.getElementById("siteHeader");
    if (headerHost) {
      headerHost.innerHTML = `
        <div class="container header-inner">
          <a href="index.html" class="brand">
            <img src="assets/logo.svg" alt="FLO HUB Logo" height="34" />
          </a>
          <nav class="nav-links" id="navLinks">
            <a href="index.html" class="nav-link ${activePage === "home" ? "active" : ""}">Trang chủ</a>
            <a href="tasks.html" class="nav-link ${activePage === "tasks" ? "active" : ""}">Nhiệm vụ</a>
            <a href="ranking.html" class="nav-link ${activePage === "ranking" ? "active" : ""}">BXH</a>
            <a href="guide.html" class="nav-link ${activePage === "guide" ? "active" : ""}">Hướng dẫn</a>
            <a href="create-task.html" class="nav-link ${activePage === "create" ? "active" : ""}">Đăng nhiệm vụ</a>
            <a href="profile.html" class="nav-link ${activePage === "profile" ? "active" : ""}">Hồ sơ</a>
            <a href="admin.html" class="nav-link ${activePage === "admin" ? "active" : ""}">Admin</a>
          </nav>
          <div class="header-actions">
            <span id="headerAuthSlot"></span>
            <button type="button" id="themeToggle" class="icon-btn" aria-label="Đổi giao diện">🌙</button>
            <button type="button" id="hamburgerBtn" class="icon-btn hamburger-btn" aria-label="Menu">☰</button>
          </div>
        </div>
      `;
    }

    const footerHost = document.getElementById("siteFooter");
    if (footerHost) {
      footerHost.innerHTML = `
        <div class="container" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <div>
            <strong>FLO HUB</strong> — Kết nối cộng đồng – cùng nhau phát triển.
            <div style="font-size:0.82rem;margin-top:4px;">Không thu thập mật khẩu, cookie hay mã OTP TikTok. Liên hệ: support@flohub.local</div>
          </div>
          <div style="font-size:0.82rem;">Chế độ dữ liệu: <strong>${DB.mode === "supabase" ? "Supabase" : "Bản dùng thử trình duyệt"}</strong></div>
        </div>
      `;
    }

    if (!document.getElementById("mobileBottomNav")) {
      const bottomNav = document.createElement("nav");
      bottomNav.id = "mobileBottomNav";
      bottomNav.className = "bottom-nav";
      bottomNav.innerHTML = `
        <a href="index.html" class="${activePage === "home" ? "active" : ""}">Trang chủ</a>
        <a href="tasks.html" class="${activePage === "tasks" ? "active" : ""}">Nhiệm vụ</a>
        <a href="ranking.html" class="${activePage === "ranking" ? "active" : ""}">BXH</a>
        <a href="profile.html" class="${activePage === "profile" ? "active" : ""}">Hồ sơ</a>
      `;
      document.body.appendChild(bottomNav);
    }

    if (!document.getElementById("mobileFabCreate")) {
      const fab = document.createElement("a");
      fab.id = "mobileFabCreate";
      fab.href = "create-task.html";
      fab.className = "fab-create";
      fab.setAttribute("aria-label", "Tạo nhiệm vụ");
      fab.textContent = "+";
      document.body.appendChild(fab);
    }

    this.initTheme();
    this.initMobileMenu();
    this.renderHeaderAuth();
  }
};

const Notifications = {
  showToast(message, type = "info") {
    let container = document.getElementById("toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastContainer";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    const colorMap = {
      success: "var(--success)",
      warning: "var(--warning)",
      danger: "var(--danger)",
      info: "var(--primary)"
    };
    toast.style.borderLeftColor = colorMap[type] || "var(--primary)";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3800);
  },

  async push(userId, title, message, type = "info") {
    await DB.insert("notifications", {
      user_id: userId,
      title: Security.sanitizeText(title),
      message: Security.sanitizeText(message),
      type,
      read: false
    });
  }
};

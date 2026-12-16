/**
 * FLO HUB Security & Anti-Abuse Helpers
 * Kiểm soát đầu vào, chống gian lận cơ bản, rate limit và phân quyền.
 */
const Security = {
  sanitizeText(str = "") {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;")
      .trim();
  },

  isValidTikTokUrl(url = "") {
    try {
      const parsed = new URL(url.trim());
      return (
        ["https:", "http:"].includes(parsed.protocol) &&
        (parsed.hostname.includes("tiktok.com"))
      );
    } catch {
      return false;
    }
  },

  formatTikTokHandle(handle = "") {
    const clean = handle.trim().replace(/^@+/, "").replace(/[^a-zA-Z0-9._]/g, "");
    return clean ? `@${clean}` : "";
  },

  checkRateLimit(actionKey, maxPerMinute = 8) {
    const key = `FLO_RATE_${actionKey}`;
    const now = Date.now();
    const windowMs = 60 * 1000;
    let timestamps = [];
    try {
      timestamps = JSON.parse(localStorage.getItem(key) || "[]").filter((t) => now - t < windowMs);
    } catch {
      timestamps = [];
    }
    if (timestamps.length >= maxPerMinute) {
      return { ok: false, message: "Bạn thao tác quá nhanh. Vui lòng chờ 1 phút rồi thử lại." };
    }
    timestamps.push(now);
    localStorage.setItem(key, JSON.stringify(timestamps));
    return { ok: true };
  },

  getReputationStatus(points = 0) {
    if (points >= 100) return { label: "🟢 Uy tín tốt", tier: "💎 Thành viên nổi bật", badge: "Top contributor" };
    if (points >= 50) return { label: "🟡 Bình thường", tier: "🥇 Thành viên uy tín", badge: "Uy tín" };
    if (points >= 20) return { label: "🟠 Cần chú ý", tier: "🥈 Thành viên tích cực", badge: "Tích cực" };
    return { label: "🔴 Hạn chế hoạt động", tier: "🥉 Thành viên mới", badge: "Người mới" };
  },

  computeCompletionRate(completed = 0, rejected = 0) {
    const total = completed + rejected;
    if (total === 0) return "100%";
    return `${Math.round((completed / total) * 100)}%`;
  },

  detectSuspiciousUsers(users = [], participants = [], reports = []) {
    return users.filter((u) => {
      const userParts = participants.filter((p) => p.user_id === u.id);
      const userReports = reports.filter((r) => r.reported_user_id === u.id);
      return u.reputation_points < 20 || userReports.length >= 2 || userParts.length > 25;
    });
  }
};

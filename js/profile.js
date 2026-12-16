const ProfileModule = {
  async render(user) {
    const info = Security.getReputationStatus(user.reputation_points);
    const rate = Security.computeCompletionRate(user.completed_tasks, user.rejected_tasks);
    const tasks = await DB.getAll("tasks");
    const history = await DB.getAll("reputation_history");
    const createdCount = tasks.filter((t) => t.creator_id === user.id).length;
    const userHistory = history.filter((h) => h.user_id === user.id);

    document.getElementById("profileAvatar").textContent = user.username.slice(0, 2).toUpperCase();
    document.getElementById("profileUsername").textContent = `@${user.username}`;
    document.getElementById("profileJoined").textContent = `Tham gia: ${new Date(user.created_at).toLocaleDateString("vi-VN")}`;
    document.getElementById("profilePoints").textContent = `${user.reputation_points} điểm (${info.label})`;
    document.getElementById("profileTier").textContent = info.tier;
    document.getElementById("profileBadge").textContent = `Huy hiệu: ${info.badge}`;
    document.getElementById("profileCompleted").textContent = user.completed_tasks;
    document.getElementById("profileCreated").textContent = createdCount;
    document.getElementById("profileRate").textContent = rate;

    document.getElementById("tiktokHandleInput").value = user.tiktok_username || "";
    document.getElementById("tiktokUrlInput").value = user.tiktok_url || "";

    const listEl = document.getElementById("reputationHistoryList");
    if (!userHistory.length) {
      listEl.innerHTML = `<p style="color:var(--muted)">Chưa có lịch sử thay đổi điểm.</p>`;
    } else {
      listEl.innerHTML = userHistory
        .map(
          (h) => `
          <div style="padding:10px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:12px;">
            <span>${h.reason}</span>
            <strong style="color:${h.delta >= 0 ? "var(--success)" : "var(--danger)"}">${h.delta >= 0 ? `+${h.delta}` : h.delta} điểm</strong>
          </div>
        `
        )
        .join("");
    }
  }
};

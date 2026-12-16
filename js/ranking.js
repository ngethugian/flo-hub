const RankingModule = {
  async load(period = "all") {
    const tbody = document.getElementById("rankingBody");
    const users = await DB.getAll("users");
    const now = Date.now();
    const dayMs = 86400000;

    const filtered = users.filter((u) => {
      if (period === "all") return true;
      const t = new Date(u.created_at || now).getTime();
      if (period === "today") return now - t <= dayMs;
      if (period === "week") return now - t <= dayMs * 7;
      if (period === "month") return now - t <= dayMs * 30;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => (b.reputation_points || 0) - (a.reputation_points || 0));
    if (!sorted.length) {
      tbody.innerHTML = `<tr><td colspan="6">Không có dữ liệu trong mốc thời gian này.</td></tr>`;
      return;
    }

    tbody.innerHTML = sorted
      .map((u, idx) => {
        const info = Security.getReputationStatus(u.reputation_points);
        const rate = Security.computeCompletionRate(u.completed_tasks, u.rejected_tasks);
        return `
          <tr>
            <td><strong>#${idx + 1}</strong></td>
            <td>@${u.username} <span style="color:var(--muted)">(${u.tiktok_username || ""})</span></td>
            <td><strong>${u.reputation_points}</strong> <span style="font-size:0.82rem;color:var(--muted)">${info.label}</span></td>
            <td>${u.completed_tasks}</td>
            <td>${rate}</td>
            <td>${info.tier}</td>
          </tr>
        `;
      })
      .join("");
  }
};

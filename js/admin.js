const AdminModule = {
  async renderDashboard(currentUser) {
    if (!currentUser || currentUser.role !== "admin") {
      document.getElementById("adminContent").innerHTML = `
        <div class="card">
          <h2>Khu vực dành cho Admin</h2>
          <p style="color:var(--muted);margin:10px 0 16px;">Tài khoản hiện tại chưa có quyền quản trị viên (role = admin).</p>
          <a href="login.html" class="btn btn-primary">Đăng nhập tài khoản Admin</a>
        </div>
      `;
      return;
    }

    const [users, tasks, participants, reports, logs] = await Promise.all([
      DB.getAll("users"),
      DB.getAll("tasks"),
      DB.getAll("task_participants"),
      DB.getAll("reports"),
      DB.getAll("admin_logs")
    ]);

    document.getElementById("admTotalUsers").textContent = users.length;
    document.getElementById("admTotalTasks").textContent = tasks.length;
    document.getElementById("admTotalReports").textContent = reports.length;

    const suspicious = Security.detectSuspiciousUsers(users, participants, reports);
    document.getElementById("suspiciousList").innerHTML = suspicious.length
      ? suspicious
          .map((s) => `<div style="padding:8px 0;border-bottom:1px solid var(--border);">@${s.username} — Điểm: <strong>${s.reputation_points}</strong> — Trạng thái: ${s.status}</div>`)
          .join("")
      : `<p style="color:var(--muted)">Chưa phát hiện hoạt động đáng ngờ.</p>`;

    document.getElementById("adminUsersTable").innerHTML = users
      .map(
        (u) => `
        <tr>
          <td>@${u.username}</td>
          <td>${u.role}</td>
          <td>${u.reputation_points}</td>
          <td>${u.status}</td>
          <td>
            ${
              u.status === "banned"
                ? `<button class="btn btn-primary btn-sm" onclick="toggleUserBan('${u.id}', 'active')">Mở khóa</button>`
                : `<button class="btn btn-danger btn-sm" onclick="toggleUserBan('${u.id}', 'banned')">Khóa</button>`
            }
          </td>
        </tr>
      `
      )
      .join("");

    document.getElementById("adminTasksTable").innerHTML = tasks
      .map(
        (t) => `
        <tr>
          <td>${t.tiktok_username}</td>
          <td>@${t.creator_username}</td>
          <td>${t.completed_count}/${t.target_count}</td>
          <td>${t.status}</td>
          <td><button class="btn btn-danger btn-sm" onclick="deleteTaskAdmin('${t.id}')">Xóa</button></td>
        </tr>
      `
      )
      .join("");

    document.getElementById("adminReportsTable").innerHTML = reports.length
      ? reports
          .map(
            (r) => `
            <tr>
              <td>@${r.reporter_username}</td>
              <td>${r.report_type}</td>
              <td>${r.description}</td>
              <td>${r.status}</td>
              <td><button class="btn btn-primary btn-sm" onclick="resolveReportAdmin('${r.id}')">Đã xử lý</button></td>
            </tr>
          `
          )
          .join("")
      : `<tr><td colspan="5">Không có báo cáo nào.</td></tr>`;

    this.drawChart(users.length, tasks.length, participants.length, reports.length);
  },

  drawChart(usersCount, tasksCount, partsCount, reportsCount) {
    const canvas = document.getElementById("statsChart");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const items = [
      { label: "Users", val: usersCount, color: "#2563eb" },
      { label: "Tasks", val: tasksCount, color: "#06b6d4" },
      { label: "Lượt nhận", val: partsCount, color: "#16a34a" },
      { label: "Báo cáo", val: reportsCount, color: "#d97706" }
    ];
    const maxVal = Math.max(5, ...items.map((i) => i.val));
    const barWidth = 64;
    const gap = 36;

    items.forEach((item, idx) => {
      const x = 40 + idx * (barWidth + gap);
      const barHeight = Math.round(((h - 60) * item.val) / maxVal);
      const y = h - 32 - barHeight;

      ctx.fillStyle = item.color;
      ctx.fillRect(x, y, barWidth, barHeight);

      ctx.fillStyle = "#64748b";
      ctx.font = "12px Inter, sans-serif";
      ctx.fillText(String(item.val), x + 22, y - 6);
      ctx.fillText(item.label, x + 10, h - 12);
    });
  }
};

async function toggleUserBan(userId, nextStatus) {
  const admin = await Auth.getCurrentUser();
  await DB.update("users", userId, { status: nextStatus });
  await DB.insert("admin_logs", {
    admin_id: admin.id,
    action: `${nextStatus === "banned" ? "Khóa" : "Mở khóa"} user ${userId}`
  });
  Notifications.showToast("Đã cập nhật trạng thái người dùng.", "success");
  AdminModule.renderDashboard(admin);
}

async function deleteTaskAdmin(taskId) {
  const admin = await Auth.getCurrentUser();
  await DB.remove("tasks", taskId);
  await DB.insert("admin_logs", { admin_id: admin.id, action: `Xóa task ${taskId}` });
  Notifications.showToast("Đã xóa nhiệm vụ.", "success");
  AdminModule.renderDashboard(admin);
}

async function resolveReportAdmin(reportId) {
  const admin = await Auth.getCurrentUser();
  await DB.update("reports", reportId, { status: "resolved" });
  await DB.insert("admin_logs", { admin_id: admin.id, action: `Xử lý báo cáo ${reportId}` });
  Notifications.showToast("Đã đánh dấu báo cáo đã xử lý.", "success");
  AdminModule.renderDashboard(admin);
}

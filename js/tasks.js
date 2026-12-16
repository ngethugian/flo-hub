const TasksModule = {
  async createTask(user, payload) {
    if (!user) throw new Error("Vui lòng đăng nhập để tạo nhiệm vụ.");
    if (user.status === "banned") throw new Error("Tài khoản bị khóa không thể tạo nhiệm vụ.");

    const rate = Security.checkRateLimit(`create_task_${user.id}`, 5);
    if (!rate.ok) throw new Error(rate.message);

    const handle = Security.formatTikTokHandle(payload.tiktokUsername);
    const targetCount = Number(payload.targetCount);
    const rewardPoints = Number(payload.rewardPoints);

    if (!handle || !Security.isValidTikTokUrl(payload.tiktokUrl)) {
      throw new Error("Vui lòng nhập @username và link hồ sơ TikTok hợp lệ.");
    }
    if (!Number.isInteger(targetCount) || targetCount < 1 || targetCount > 500) {
      throw new Error("Số lượt cần hỗ trợ phải từ 1 đến 500.");
    }
    if (!Number.isInteger(rewardPoints) || rewardPoints < 1 || rewardPoints > 50) {
      throw new Error("Điểm thưởng phải từ 1 đến 50.");
    }

    const task = await DB.insert("tasks", {
      creator_id: user.id,
      creator_username: user.username,
      tiktok_username: handle,
      tiktok_url: payload.tiktokUrl.trim(),
      task_type: Security.sanitizeText(payload.taskType),
      target_count: targetCount,
      completed_count: 0,
      reward_points: rewardPoints,
      description: Security.sanitizeText(payload.description),
      deadline: payload.deadline || "2026-12-31",
      status: "open"
    });

    await Notifications.push(user.id, "Đã đăng nhiệm vụ", `Nhiệm vụ ${handle} đã lên danh sách cộng đồng.`, "success");
    return task;
  },

  async claimTask(user, taskId) {
    if (!user) throw new Error("Vui lòng đăng nhập trước khi nhận nhiệm vụ.");
    if (user.status === "banned") throw new Error("Tài khoản của bạn đang bị khóa.");

    const rate = Security.checkRateLimit(`claim_${user.id}`, 10);
    if (!rate.ok) throw new Error(rate.message);

    const tasks = await DB.getAll("tasks");
    const task = tasks.find((t) => t.id === taskId);
    if (!task) throw new Error("Không tìm thấy nhiệm vụ.");
    if (task.creator_id === user.id) {
      throw new Error("Bạn không thể tự nhận nhiệm vụ của chính mình.");
    }
    if (task.completed_count >= task.target_count || task.status !== "open") {
      throw new Error("Nhiệm vụ đã đủ lượt hoặc đã đóng.");
    }

    const participants = await DB.getAll("task_participants");
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const todayClaims = participants.filter(
      (p) => p.user_id === user.id && (p.created_at || "").startsWith(todayPrefix)
    );
    if (todayClaims.length >= 15) {
      throw new Error("Bạn đã đạt giới hạn 15 nhiệm vụ nhận trong hôm nay.");
    }

    const existed = participants.find((p) => p.task_id === taskId && p.user_id === user.id);
    if (existed) {
      return existed;
    }

    const participation = await DB.insert("task_participants", {
      task_id: taskId,
      user_id: user.id,
      username: user.username,
      verification_level: 1,
      status: "pending"
    });

    await Notifications.push(user.id, "Đã nhận nhiệm vụ", `Bạn đã nhận nhiệm vụ ${task.tiktok_username}.`, "info");
    return participation;
  },

  async submitCompletion(user, taskId, proofNote = "", level = 1) {
    if (!user) throw new Error("Vui lòng đăng nhập.");
    const participants = await DB.getAll("task_participants");
    const part = participants.find((p) => p.task_id === taskId && p.user_id === user.id);
    if (!part) throw new Error("Bạn chưa nhận nhiệm vụ này.");

    if (proofNote.trim()) {
      await DB.insert("proofs", {
        task_id: taskId,
        participant_id: part.id,
        user_id: user.id,
        proof_text: Security.sanitizeText(proofNote),
        level: Number(level) || 2
      });
    }

    await DB.update("task_participants", part.id, {
      status: "submitted",
      verification_level: Number(level) || 1
    });

    // Tự động hoàn tất bước xác nhận cấp 1-2 và cộng điểm uy tín an toàn qua luồng xử lý
    const tasks = await DB.getAll("tasks");
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.completed_count < task.target_count) {
      const nextCount = task.completed_count + 1;
      await DB.update("tasks", task.id, {
        completed_count: nextCount,
        status: nextCount >= task.target_count ? "completed" : "open"
      });

      await DB.update("task_participants", part.id, { status: "approved" });

      const users = await DB.getAll("users");
      const freshUser = users.find((u) => u.id === user.id);
      const reward = Number(task.reward_points) || 1;
      if (freshUser) {
        await DB.update("users", freshUser.id, {
          reputation_points: Number(freshUser.reputation_points || 0) + reward,
          completed_tasks: Number(freshUser.completed_tasks || 0) + 1
        });
        await DB.insert("reputation_history", {
          user_id: freshUser.id,
          delta: reward,
          reason: `Hoàn thành nhiệm vụ ${task.tiktok_username}`
        });
        await Notifications.push(
          freshUser.id,
          "Cộng điểm uy tín",
          `Bạn nhận +${reward} điểm uy tín từ nhiệm vụ ${task.tiktok_username}.`,
          "success"
        );
      }
      if (task.creator_id) {
        await Notifications.push(
          task.creator_id,
          "Có người hoàn thành task",
          `${user.username} vừa xác nhận hoàn thành nhiệm vụ của bạn (${nextCount}/${task.target_count}).`,
          "info"
        );
      }
    }
  },

  async submitReport(reporterUser, payload) {
    if (!reporterUser) throw new Error("Vui lòng đăng nhập để gửi báo cáo.");
    const report = await DB.insert("reports", {
      reporter_id: reporterUser.id,
      reporter_username: reporterUser.username,
      reported_user_id: payload.reportedUserId || null,
      task_id: payload.taskId || null,
      report_type: Security.sanitizeText(payload.reportType),
      description: Security.sanitizeText(payload.description),
      evidence: Security.sanitizeText(payload.evidence || ""),
      status: "disputed"
    });

    await Notifications.push(
      reporterUser.id,
      "Đã gửi báo cáo",
      "Báo cáo của bạn đã được chuyển tới khu vực xử lý của Admin.",
      "warning"
    );
    return report;
  },

  renderTaskCard(task, currentUser) {
    const rep = Security.getReputationStatus(100);
    const isOwner = currentUser && currentUser.id === task.creator_id;
    const safeUrl = Security.isValidTikTokUrl(task.tiktok_url) ? task.tiktok_url : "https://www.tiktok.com";
    const timeStr = new Date(task.created_at || Date.now()).toLocaleDateString("vi-VN");

    return `
      <article class="card">
        <div class="task-top">
          <div class="user-mini">
            <div class="avatar">${task.tiktok_username.replace("@", "").slice(0, 2).toUpperCase()}</div>
            <div>
              <strong>${task.tiktok_username}</strong>
              <div style="font-size:0.8rem;color:var(--muted)">Đăng bởi @${task.creator_username} • ${timeStr}</div>
            </div>
          </div>
          <span class="badge ${task.status === "open" ? "badge-open" : "badge-warn"}">
            ${task.status === "open" ? "Đang mở" : "Hoàn tất"}
          </span>
        </div>

        <p style="font-size:0.9rem;color:var(--muted);margin-bottom:8px;">
          <strong>Loại:</strong> ${task.task_type} • <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:var(--primary);text-decoration:underline;">Link TikTok ↗</a>
        </p>
        <p style="font-size:0.92rem;">${task.description}</p>

        <div class="task-meta">
          <div>Cần hỗ trợ: <strong>${task.target_count} lượt</strong></div>
          <div>Đã hoàn thành: <strong>${task.completed_count}/${task.target_count}</strong></div>
          <div>Thưởng: <strong style="color:var(--success)">+${task.reward_points} điểm uy tín</strong></div>
          <div>Hạn: <strong>${task.deadline || "Mở"}</strong></div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          ${
            isOwner
              ? `<span class="badge">Nhiệm vụ của bạn</span>`
              : `<button class="btn btn-primary btn-sm" onclick="openClaimModal('${task.id}')">NHẬN NHIỆM VỤ</button>`
          }
          <button class="btn btn-outline btn-sm" onclick="openReportModal('${task.id}', '${task.creator_id}')">Báo cáo</button>
        </div>
      </article>
    `;
  }
};

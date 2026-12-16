const Auth = {
  async getCurrentUser() {
    const sessionId = DB.getSessionUserId();
    if (!sessionId) return null;
    const users = await DB.getAll("users");
    return users.find((u) => u.id === sessionId) || null;
  },

  async register({ email, username, tiktokUsername, tiktokUrl }) {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUser = Security.sanitizeText(username).replace(/\s+/g, "_").toLowerCase();
    const handle = Security.formatTikTokHandle(tiktokUsername);

    if (!cleanEmail.includes("@") || cleanUser.length < 3) {
      throw new Error("Vui lòng nhập email hợp lệ và tên người dùng tối thiểu 3 ký tự.");
    }
    if (!handle || !Security.isValidTikTokUrl(tiktokUrl)) {
      throw new Error("Vui lòng nhập tài khoản TikTok (@username) và link hồ sơ TikTok hợp lệ.");
    }

    const users = await DB.getAll("users");
    if (users.some((u) => u.email === cleanEmail || u.username === cleanUser)) {
      throw new Error("Email hoặc tên người dùng đã tồn tại.");
    }

    const newUser = await DB.insert("users", {
      id: `u_${Date.now()}`,
      email: cleanEmail,
      username: cleanUser,
      tiktok_username: handle,
      tiktok_url: tiktokUrl.trim(),
      role: "user",
      status: "active",
      reputation_points: 50,
      completed_tasks: 0,
      rejected_tasks: 0,
      reports_count: 0
    });

    DB.setSessionUserId(newUser.id);
    await Notifications.push(newUser.id, "Đăng ký thành công", "Chào mừng bạn gia nhập FLO HUB với 50 điểm khởi đầu.");
    return newUser;
  },

  async login(emailOrUsername) {
    const query = emailOrUsername.trim().toLowerCase();
    const users = await DB.getAll("users");
    const found = users.find(
      (u) => u.email.toLowerCase() === query || u.username.toLowerCase() === query
    );
    if (!found) {
      throw new Error("Không tìm thấy tài khoản phù hợp.");
    }
    if (found.status === "banned") {
      throw new Error("Tài khoản của bạn đang bị khóa do vi phạm quy định cộng đồng.");
    }
    DB.setSessionUserId(found.id);
    return found;
  },

  async loginWithGoogleDemo() {
    const users = await DB.getAll("users");
    const demo = users.find((u) => u.id === "u_demo_1") || users[0];
    if (demo.status === "banned") throw new Error("Tài khoản đang bị khóa.");
    DB.setSessionUserId(demo.id);
    return demo;
  },

  logout() {
    DB.setSessionUserId(null);
    window.location.href = "index.html";
  },

  async updateTikTokProfile(userId, tiktokUsername, tiktokUrl) {
    const handle = Security.formatTikTokHandle(tiktokUsername);
    if (!handle || !Security.isValidTikTokUrl(tiktokUrl)) {
      throw new Error("Link TikTok hoặc @username không hợp lệ.");
    }
    return DB.update("users", userId, {
      tiktok_username: handle,
      tiktok_url: tiktokUrl.trim()
    });
  }
};

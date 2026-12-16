/**
 * FLO HUB Database Layer
 * Kết nối Supabase (nếu đã cấu hình) hoặc dùng localStorage để chạy thử ngay.
 * Không lưu mật khẩu, cookie, token hoặc mã OTP TikTok.
 */
const FLO_DB_CONFIG = {
  SUPABASE_URL: "https://qstfmdvcmftrlpcvdwrj.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFzdGZtZHZjbWZ0cmxwY3Zkd3JqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MDUxODAsImV4cCI6MjExMjk4MTE4MH0.tZKzgQlB-13zTuhCRNae7_QbXtVh99pwGeIUdyP3LdA"
};


const FLO_STORAGE_KEY = "FLO_HUB_STORE_V1";

const DEFAULT_STORE = {
  sessionUserId: null,
  users: [
    {
      id: "u_demo_1",
      email: "minh@flohub.local",
      username: "minh_creator",
      tiktok_username: "@minh_creator",
      tiktok_url: "https://www.tiktok.com/@minh_creator",
      role: "user",
      status: "active",
      reputation_points: 115,
      completed_tasks: 18,
      rejected_tasks: 1,
      reports_count: 0,
      created_at: "2026-01-10T08:00:00Z"
    },
    {
      id: "u_demo_2",
      email: "lan@flohub.local",
      username: "lan_studio",
      tiktok_username: "@lan_studio",
      tiktok_url: "https://www.tiktok.com/@lan_studio",
      role: "user",
      status: "active",
      reputation_points: 75,
      completed_tasks: 9,
      rejected_tasks: 1,
      reports_count: 0,
      created_at: "2026-02-05T10:00:00Z"
    },
    {
      id: "u_admin_1",
      email: "admin@flohub.local",
      username: "flohub_admin",
      tiktok_username: "@flohub_official",
      tiktok_url: "https://www.tiktok.com/@flohub_official",
      role: "admin",
      status: "active",
      reputation_points: 200,
      completed_tasks: 25,
      rejected_tasks: 0,
      reports_count: 0,
      created_at: "2026-01-01T00:00:00Z"
    }
  ],
  tasks: [
    {
      id: "t_1",
      creator_id: "u_demo_1",
      creator_username: "minh_creator",
      tiktok_username: "@minh_creator",
      tiktok_url: "https://www.tiktok.com/@minh_creator",
      task_type: "Tương tác bài đăng công khai",
      target_count: 20,
      completed_count: 13,
      reward_points: 5,
      description: "Mở link TikTok, xem video và để lại bình luận góp ý chân thành.",
      deadline: "2026-12-31",
      status: "open",
      created_at: "2026-12-10T09:00:00Z"
    },
    {
      id: "t_2",
      creator_id: "u_demo_2",
      creator_username: "lan_studio",
      tiktok_username: "@lan_studio",
      tiktok_url: "https://www.tiktok.com/@lan_studio",
      task_type: "Chia sẻ & góp ý nội dung",
      target_count: 15,
      completed_count: 6,
      reward_points: 4,
      description: "Xem clip giới thiệu sản phẩm thủ công và xác nhận sau khi hoàn tất.",
      deadline: "2026-12-28",
      status: "open",
      created_at: "2026-12-14T14:20:00Z"
    }
  ],
  task_participants: [],
  proofs: [],
  reports: [],
  notifications: [
    {
      id: "n_1",
      user_id: "u_demo_1",
      title: "Chào mừng đến FLO HUB",
      message: "Bắt đầu trao đổi nhiệm vụ minh bạch và giữ vững điểm uy tín của bạn.",
      type: "info",
      read: false,
      created_at: "2026-12-10T09:05:00Z"
    }
  ],
  reputation_history: [
    {
      id: "rh_1",
      user_id: "u_demo_1",
      delta: 15,
      reason: "Hoàn thành chuỗi nhiệm vụ cộng đồng",
      created_at: "2026-12-12T11:00:00Z"
    }
  ],
  admin_logs: []
};

function isSupabaseConfigured() {
  return (
    FLO_DB_CONFIG.SUPABASE_URL.startsWith("https://") &&
    !FLO_DB_CONFIG.SUPABASE_URL.includes("YOUR_SUPABASE") &&
    FLO_DB_CONFIG.SUPABASE_ANON_KEY.length > 20 &&
    !FLO_DB_CONFIG.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE")
  );
}

let supabaseClient = null;
function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null;
  if (supabaseClient) return supabaseClient;
  if (window.supabase && typeof window.supabase.createClient === "function") {
    supabaseClient = window.supabase.createClient(
      FLO_DB_CONFIG.SUPABASE_URL,
      FLO_DB_CONFIG.SUPABASE_ANON_KEY
    );
  }
  return supabaseClient;
}

function loadLocalStore() {
  try {
    const raw = localStorage.getItem(FLO_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(FLO_STORAGE_KEY, JSON.stringify(DEFAULT_STORE));
      return structuredClone(DEFAULT_STORE);
    }
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function saveLocalStore(store) {
  localStorage.setItem(FLO_STORAGE_KEY, JSON.stringify(store));
}

const DB = {
  mode: isSupabaseConfigured() ? "supabase" : "local",

  async getAll(table) {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb.from(table).select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    }
    const store = loadLocalStore();
    return store[table] || [];
  },

  async insert(table, record) {
    const item = {
      id: record.id || `${table}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      created_at: record.created_at || new Date().toISOString(),
      ...record
    };
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb.from(table).insert([item]).select().single();
      if (error) throw error;
      return data;
    }
    const store = loadLocalStore();
    store[table] = store[table] || [];
    store[table].unshift(item);
    saveLocalStore(store);
    return item;
  },

  async update(table, id, patch) {
    const sb = getSupabaseClient();
    if (sb) {
      const { data, error } = await sb.from(table).update(patch).eq("id", id).select().single();
      if (error) throw error;
      return data;
    }
    const store = loadLocalStore();
    store[table] = (store[table] || []).map((row) =>
      row.id === id ? { ...row, ...patch } : row
    );
    saveLocalStore(store);
    return store[table].find((r) => r.id === id);
  },

  async remove(table, id) {
    const sb = getSupabaseClient();
    if (sb) {
      const { error } = await sb.from(table).delete().eq("id", id);
      if (error) throw error;
      return true;
    }
    const store = loadLocalStore();
    store[table] = (store[table] || []).filter((row) => row.id !== id);
    saveLocalStore(store);
    return true;
  },

  getSessionUserId() {
    const store = loadLocalStore();
    return store.sessionUserId || null;
  },

  setSessionUserId(userId) {
    const store = loadLocalStore();
    store.sessionUserId = userId;
    saveLocalStore(store);
  }
};

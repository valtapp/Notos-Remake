import { api, requestSoft, fetchBlobUrl, getAccessToken, API_URL } from "@/lib/api";

/* ---------- Authentification ---------- */
export const auth = {
  login: (email, password) => api.post("/login", { email, password }, { skipAuthRetry: true }),
  register: (name, email, password, language) =>
    api.post("/register", { name, email, password, language }, { skipAuthRetry: true }),
  logout: () => api.post("/logout", undefined, { skipAuthRetry: true }).catch(() => null),
  me: () => api.get("/me", { skipAuthRetry: true }).then((data) => data?.user ?? data),
  google: (credential) => api.post("/google", { credential }, { skipAuthRetry: true }),
  discordRequestCode: (email) => api.post("/api/discord-auth/request-code", { email }, { skipAuthRetry: true }),
  discordVerifyCode: (code) => api.post("/api/discord-auth/verify-code", { code }, { skipAuthRetry: true }),
  forgotPassword: (email) => api.post("/api/auth/forgot-password", { email }, { skipAuthRetry: true }),
  verifyResetCode: (email, code) => api.post("/api/auth/verify-reset-code", { email, code }, { skipAuthRetry: true }),
  resetPassword: (token, password) => api.post("/api/auth/reset-password", { token, password }, { skipAuthRetry: true }),
  updateMe: (payload) => api.put("/me", payload),
};

/* ---------- Notifications & Discord ---------- */
export const notificationsApi = {
  get: () => api.get("/api/notification-preferences"),
  save: (payload) => api.put("/api/notification-preferences", payload),
  test: (channels) => api.post("/api/notification-preferences/test", { channels }),
};

export const discordApi = {
  status: () => api.get("/api/discord/oauth/status"),
  authorize: () => api.get("/api/discord/oauth/authorize"),
  unlink: () => api.post("/api/discord/oauth/unlink"),
  adminStats: () => api.get("/api/discord/admin/stats"),
  adminEnforcement: (enabled) => api.post("/api/discord/admin/enforcement", { enabled }),
};

/* ---------- Notos Infinity ---------- */
export const infinityApi = {
  accounts: () => api.get("/infinity/accounts"),
  page: (igg, viewer, since) => {
    const q = new URLSearchParams({ viewer: String(viewer), since: String(since ?? 0) }).toString();
    return requestSoft(`/infinity/page/${encodeURIComponent(igg)}?${q}`);
  },
  event: (igg, viewer, payload) =>
    requestSoft(`/infinity/page/${encodeURIComponent(igg)}/event?viewer=${encodeURIComponent(viewer)}`, {
      method: "POST",
      body: payload,
    }),
  journal: (igg, payload) =>
    requestSoft(`/infinity/page/${encodeURIComponent(igg)}/journal`, { method: "POST", body: payload }),
  power: (igg, start) => api.post(`/infinity/accounts/${encodeURIComponent(igg)}/${start ? "start" : "stop"}`),
  remove: (igg) => api.delete(`/infinity/accounts/${encodeURIComponent(igg)}`),
  iggEntry: () => requestSoft("/infinity/igg/entry"),
  iggMint: (token) => requestSoft("/infinity/igg/mint", { method: "POST", body: { token } }),
  googleMint: (idToken) => requestSoft("/infinity/google/mint", { method: "POST", body: { idToken } }),
  googlePrivateLink: () => requestSoft("/infinity/google/private-link", { method: "POST" }),
  privateLink: (token) => requestSoft("/infinity/private/link", { method: "POST", body: { token } }),
  privateGoogleMint: (token, idToken) =>
    requestSoft("/infinity/private/google/mint", { method: "POST", body: { token, idToken } }),
  classicSlots: () => api.get("/infinity/classic-slots"),
  transferClassicSlots: () => api.post("/infinity/classic-slots/transfer"),
  image: (igg, id, version, tx, ty) => {
    const q = new URLSearchParams({ v: String(version ?? "") });
    if (tx != null && ty != null) {
      q.set("tx", String(tx));
      q.set("ty", String(ty));
    }
    return fetchBlobUrl(`/infinity/img/${encodeURIComponent(igg)}/${encodeURIComponent(id)}?${q}`);
  },
  icon: (name, size) => fetchBlobUrl(`/infinity/icon/${encodeURIComponent(name)}?s=${encodeURIComponent(size)}`),
};

/* ---------- BotFarm classique ---------- */
export const classicApi = {
  accounts: () => api.get("/accounts"),
  sharedAccounts: () => api.get("/shares/shared-with-me"),
  sheetcopy: (igg) => api.get(`/account/${encodeURIComponent(igg)}/sheetcopy`),
  gearsets: (igg) => api.get(`/account/${encodeURIComponent(igg)}/gearsets`),
  logs: (igg, date) =>
    api.get(`/account/${encodeURIComponent(igg)}/logs${date ? `?date=${encodeURIComponent(date)}` : ""}`),
  update: (igg, settings) => api.post(`/account/${encodeURIComponent(igg)}/update`, { settings }),
  remove: (igg) => api.post(`/account/${encodeURIComponent(igg)}/delete`),
  start: (igg) => api.post(`/account/${encodeURIComponent(igg)}/start`),
  stop: (igg) => api.post(`/account/${encodeURIComponent(igg)}/stop`),
  status: (igg) => api.get(`/account/${encodeURIComponent(igg)}/status`),
  create: (iggId, name, planType, slotId) => api.post("/accounts/create", { iggId, name, planType, slotId }),
  renew: (iggId, slotId) => api.post("/accounts/renew", { iggId, slotId }),
  slots: (userId) => api.get(`/accounts/${encodeURIComponent(String(userId))}/slots`),
  bulkUpdate: (iggIds, settings, selectedSections) =>
    api.post("/accounts/bulk-update", { iggIds, settings, selectedSections }),
  speedGet: (igg) => api.get(`/account/${encodeURIComponent(igg)}/speed-settings`),
  speedSave: (igg, payload) => api.post(`/account/${encodeURIComponent(igg)}/speed-settings`, payload),
  huntGet: (igg) => api.get(`/account/${encodeURIComponent(igg)}/hunt-stats-settings`),
  huntSave: (igg, payload) => api.post(`/account/${encodeURIComponent(igg)}/hunt-stats-settings`, payload),
  statsChannelCreate: (igg, { host = "support", guildId = null } = {}) =>
    api.post(`/account/${encodeURIComponent(igg)}/create-stats-channel`, { host, guildId }),
  statsInviteUrl: (igg) => api.get(`/account/${encodeURIComponent(igg)}/stats-invite-url`),
  statsChannelDelete: (igg) => api.delete(`/account/${encodeURIComponent(igg)}/delete-stats-channel`),
};

/* ---------- Banque ---------- */
export const bankApi = {
  pull: (igg) => api.post(`/bank/${encodeURIComponent(igg)}/pull`),
  get: (igg) => api.get(`/bank/${encodeURIComponent(igg)}`),
  save: (igg, payload) => api.patch(`/bank/${encodeURIComponent(igg)}`, payload),
  resetBalances: (igg) => api.post(`/bank/${encodeURIComponent(igg)}/reset-balances`),
  log: (igg) => api.get(`/bank/${encodeURIComponent(igg)}/log`),
  archive: (igg) => api.post(`/bank/${encodeURIComponent(igg)}/archive`),
  archives: (igg) => api.get(`/bank/${encodeURIComponent(igg)}/archives`),
  archiveContent: (igg, name) => api.get(`/bank/${encodeURIComponent(igg)}/archives/${encodeURIComponent(name)}`),
  archiveDelete: (igg, name) => api.delete(`/bank/${encodeURIComponent(igg)}/archives/${encodeURIComponent(name)}`),
};

/* ---------- Partages & transferts ---------- */
export const sharesApi = {
  myAccounts: () => api.get("/shares/my-accounts"),
  sharedWithMe: () => api.get("/shares/shared-with-me"),
  invite: (igg, email) => api.post(`/shares/${encodeURIComponent(igg)}/invite`, { email }),
  accept: (token) => api.post(`/shares/accept/${encodeURIComponent(token)}`),
  revoke: (igg, userId) => api.delete(`/shares/${encodeURIComponent(igg)}/revoke/${encodeURIComponent(String(userId))}`),
};

export const transfersApi = {
  incoming: () => api.get("/transfers/incoming"),
  outgoing: () => api.get("/transfers/outgoing"),
  requestCode: (igg, channel) => api.post(`/transfers/${encodeURIComponent(igg)}/request-code`, { channel }),
  initiate: (igg, email, code) => api.post(`/transfers/${encodeURIComponent(igg)}/initiate`, { email, code }),
  accept: (token) => api.post(`/transfers/accept/${encodeURIComponent(token)}`),
  decline: (token) => api.post(`/transfers/decline/${encodeURIComponent(token)}`),
  cancel: (id) => api.post(`/transfers/cancel/${encodeURIComponent(String(id))}`),
};

/* ---------- Import bot, commandes ---------- */
export const importApi = {
  request: (payload) => api.post("/api/bot-import/request", payload),
  verificationCode: (id, loginType) =>
    api.get(`/api/bot-import/verification-code/${encodeURIComponent(id)}?loginType=${encodeURIComponent(loginType || "google")}`),
  status: (id) => api.get(`/api/bot-import/status/${encodeURIComponent(id)}`),
};

export const ordersApi = {
  list: () => api.get("/orders"),
};

/* ---------- Administration ---------- */
export const adminApi = {
  users: () => api.get("/admin/users"),
  updateUser: (id, payload) => api.put(`/admin/user/${encodeURIComponent(String(id))}`, payload),
  deleteUser: (id) => api.delete(`/admin/user/${encodeURIComponent(String(id))}`),
  accounts: () => api.get("/admin/accounts"),
  deleteAccount: (id) => api.delete(`/admin/account/${encodeURIComponent(String(id))}`),
  bulkRenew: (accountIds, months) => api.post("/admin/bulk-renew", { accountIds, months }),
  bulkManage: (accountIds, action, value) => api.post("/admin/bulk-manage", { accountIds, action, value }),
  disconnectAll: () => api.post("/admin/disconnect-all"),
  licenses: () => api.get("/admin/licenses"),
  createLicenses: (payload) => api.post("/admin/licenses/create", payload),
  maintenance: () => api.get("/admin/maintenance"),
  setMaintenance: (enabled, duration) => api.post("/admin/maintenance", enabled && duration ? { enabled, duration } : { enabled }),
  rebuildKeysMissing: (params = {}) => api.post(`/admin/rebuild-keys-missing${query(params)}`),
  rebuildKeys: (params = {}) => api.post(`/admin/rebuild-keys${query(params)}`),
};

function query(params) {
  const q = new URLSearchParams();
  if (params.maxThreads !== undefined) q.set("maxThreads", String(params.maxThreads));
  if (params.step !== undefined) q.set("step", String(params.step));
  const s = q.toString();
  return s ? `?${s}` : "";
}

export { API_URL, getAccessToken };

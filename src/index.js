const ALLOWED_ORIGIN = "https://ajay78.github.io";
const REDIRECT_URI = "https://mymoney-app.aixenon7.workers.dev/oauth/callback";
const APP_URL = "https://ajay78.github.io/mymoney-app/";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const SESSION_DAYS = 30;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

    try {
      await ensureSchema(env.DB);
      if (url.pathname === "/health" && request.method === "GET")
        return json({ ok: true, service: "mymoney-backup-api", status: "worker-script-active" }, 200, headers);
      if (url.pathname === "/db-check" && request.method === "GET") {
        await env.DB.prepare("SELECT 1 AS connected").first();
        return json({ ok: true, database: "mymoney-db", binding: "DB" }, 200, headers);
      }
      if (url.pathname === "/oauth/start" && request.method === "GET") return oauthStart(env);
      if (url.pathname === "/oauth/callback" && request.method === "GET") return oauthCallback(url, env);
      if (url.pathname === "/session/exchange" && request.method === "POST") return exchangeSession(request, env, headers);
      if (url.pathname === "/session/status" && request.method === "GET") {
        const session = await getSession(request, env);
        return json({ ok: true, connected: !!session }, 200, headers);
      }
      if (url.pathname === "/session/revoke" && request.method === "POST") {
        const raw = bearer(request);
        if (raw) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(raw)).run();
        return json({ ok: true }, 200, headers);
      }
      if (url.pathname === "/backup/inspect" && request.method === "GET") {
        const diagnostic = { session: "not_checked", tokenRefresh: "not_attempted", driveList: "not_attempted", driveHttpStatus: null, driveErrorCode: null, driveError: null };
        try {
          const session = await getSession(request, env);
          diagnostic.session = session ? "valid" : "missing_or_expired";
          if (!session) return json({ ok: false, exists: false, diagnostic, error: "Session missing or expired. No reconnect was attempted." }, 200, headers);
          let accessToken;
          try {
            accessToken = await getAccessToken(session.google_sub, env);
            diagnostic.tokenRefresh = "success";
          } catch (error) {
            diagnostic.tokenRefresh = "failed";
            diagnostic.driveError = String(error?.message || "Token refresh failed").slice(0, 180);
            return json({ ok: false, exists: false, diagnostic, error: "Google access token could not be refreshed." }, 200, headers);
          }
          const q = encodeURIComponent("name='MyMoneyBackup.json' and 'appDataFolder' in parents and trashed=false");
          const url = "https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=" + q + "&fields=nextPageToken,files(id,name,modifiedTime)&pageSize=1000&orderBy=modifiedTime%20desc";
          const response = await fetch(url, { headers: { Authorization: "Bearer " + accessToken } });
          diagnostic.driveHttpStatus = response.status;
          if (!response.ok) {
            let apiError = {};
            try { apiError = await response.json(); } catch {}
            diagnostic.driveList = "failed";
            diagnostic.driveErrorCode = apiError?.error?.code || response.status;
            diagnostic.driveError = String(apiError?.error?.message || response.statusText || "Drive listing failed").slice(0, 180);
            return json({ ok: false, exists: false, fileCount: 0, files: [], diagnostic, error: "Google Drive file listing failed." }, 200, headers);
          }
          diagnostic.driveList = "success";
          const listed = await response.json();
          const driveFiles = Array.isArray(listed.files) ? listed.files.filter(file => file && file.id) : [];
          const files = [];
          for (let index = 0; index < driveFiles.length; index++) {
            const file = driveFiles[index];
            try {
              const data = await driveFetch("https://www.googleapis.com/drive/v3/files/" + file.id + "?alt=media", accessToken);
              const arrayCount = key => Array.isArray(data?.[key]) ? data[key].length : 0;
              files.push({
                position: index + 1, modifiedTime: file.modifiedTime || null,
                backupUpdatedAt: data?._backupUpdatedAt || null, recognized: validBackup(data),
                counts: {
                  accounts: arrayCount("accounts"), transactions: arrayCount("transactions"),
                  assets: arrayCount("assets"), liabilities: arrayCount("liabilities"),
                  budgets: arrayCount("budgets"), goals: arrayCount("goals"),
                  investments: arrayCount("investments"),
                  recurringTemplates: Array.isArray(data?.recurringTemplates) ? data.recurringTemplates.length : arrayCount("recurring"),
                  paymentCommitments: arrayCount("paymentCommitments")
                }
              });
            } catch (error) {
              files.push({ position: index + 1, modifiedTime: file.modifiedTime || null, error: "Could not read this backup file." });
            }
          }
          return json({ ok: true, exists: files.length > 0, fileCount: driveFiles.length, files, diagnostic }, 200, headers);
        } catch (error) {
          diagnostic.driveList = diagnostic.driveList === "not_attempted" ? "not_completed" : diagnostic.driveList;
          diagnostic.driveError = String(error?.message || "Inspection failed").slice(0, 180);
          return json({ ok: false, exists: false, fileCount: 0, files: [], diagnostic, error: "Inspection failed; no backup data was changed." }, 200, headers);
        }
      }
      if (url.pathname === "/backup" && (request.method === "GET" || request.method === "PUT")) {
        const session = await getSession(request, env);
        if (!session) return json({ ok: false, error: "Session expired. Connect Google Drive again." }, 401, headers);
        const accessToken = await getAccessToken(session.google_sub, env);
        if (request.method === "GET") {
          const file = await findBackup(accessToken);
          if (!file) return json({ exists: false }, 200, headers);
          const data = await driveFetch("https://www.googleapis.com/drive/v3/files/" + file.id + "?alt=media", accessToken);
          return json({ exists: true, data }, 200, headers);
        }
        const data = await request.json();
        if (!validBackup(data)) return json({ ok: false, error: "Backup format is invalid." }, 400, headers);
        const file = await findBackup(accessToken);
        const metadata = { name: "MyMoneyBackup.json", mimeType: "application/json" };
        if (!file) metadata.parents = ["appDataFolder"];
        const boundary = "mymoney-" + randomHex(12);
        const body = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
          JSON.stringify(metadata) + "\r\n--" + boundary + "\r\nContent-Type: application/json\r\n\r\n" +
          JSON.stringify({ ...data, _backupUpdatedAt: new Date().toISOString() }) + "\r\n--" + boundary + "--";
        const endpoint = file
          ? "https://www.googleapis.com/upload/drive/v3/files/" + file.id + "?uploadType=multipart&fields=id,modifiedTime"
          : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime";
        const result = await driveFetch(endpoint, accessToken, {
          method: file ? "PATCH" : "POST",
          headers: { "Content-Type": "multipart/related; boundary=" + boundary },
          body
        });
        return json({ ok: true, modifiedTime: result.modifiedTime }, 200, headers);
      }
      return json({ ok: false, error: "Not found" }, 404, headers);
    } catch (error) {
      console.error("My Money Worker error:", error?.message || error);
      return json({ ok: false, error: "The backup service encountered an error. Please try again." }, 500, headers);
    }
  }
};

async function ensureSchema(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS oauth_states (state_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS google_credentials (google_sub TEXT PRIMARY KEY, refresh_cipher TEXT NOT NULL, refresh_iv TEXT NOT NULL, updated_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS oauth_handoffs (code_hash TEXT PRIMARY KEY, google_sub TEXT NOT NULL, expires_at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, google_sub TEXT NOT NULL, expires_at INTEGER NOT NULL)")
  ]);
}
function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin", "Cache-Control": "no-store"
  };
}
function json(data, status, headers) { return Response.json(data, { status, headers }); }
function randomHex(bytes) {
  const a = new Uint8Array(bytes); crypto.getRandomValues(a);
  return [...a].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function hexBytes(hex) {
  if (!/^[0-9a-f]{64}$/i.test(hex || "")) throw new Error("Encryption key configuration is invalid.");
  return new Uint8Array(hex.match(/.{2}/g).map(x => parseInt(x, 16)));
}
async function encryptSecret(value, env) {
  const key = await crypto.subtle.importKey("raw", hexBytes(env.APP_ENCRYPTION_KEY), "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(value));
  return { cipher: btoa(String.fromCharCode(...new Uint8Array(cipher))), iv: btoa(String.fromCharCode(...iv)) };
}
async function decryptSecret(cipher, iv, env) {
  const key = await crypto.subtle.importKey("raw", hexBytes(env.APP_ENCRYPTION_KEY), "AES-GCM", false, ["decrypt"]);
  const raw = Uint8Array.from(atob(cipher), c => c.charCodeAt(0));
  const nonce = Uint8Array.from(atob(iv), c => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, raw);
  return new TextDecoder().decode(plain);
}
function bearer(request) { return (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, ""); }
async function getSession(request, env) {
  const raw = bearer(request); if (!raw) return null;
  const hash = await sha256(raw);
  const row = await env.DB.prepare("SELECT google_sub FROM sessions WHERE token_hash=? AND expires_at>?").bind(hash, Date.now()).first();
  return row || null;
}
async function oauthStart(env) {
  const state = randomHex(32);
  await env.DB.prepare("INSERT INTO oauth_states(state_hash,expires_at) VALUES(?,?)").bind(await sha256(state), Date.now() + 10 * 60 * 1000).run();
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: REDIRECT_URI, response_type: "code",
    scope: DRIVE_SCOPE + " openid email", access_type: "offline",
    prompt: "select_account consent",
    state, include_granted_scopes: "true"
  }).toString();
  return Response.redirect(u.toString(), 302);
}
async function oauthCallback(url, env) {
  const state = url.searchParams.get("state") || "";
  const stateHash = await sha256(state);
  const row = await env.DB.prepare("SELECT expires_at FROM oauth_states WHERE state_hash=?").bind(stateHash).first();
  await env.DB.prepare("DELETE FROM oauth_states WHERE state_hash=?").bind(stateHash).run();
  if (!row || row.expires_at < Date.now()) return Response.redirect(APP_URL + "?backup_error=oauth_state", 302);
  if (url.searchParams.get("error") || !url.searchParams.get("code")) return Response.redirect(APP_URL + "?backup_error=oauth_denied", 302);
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: url.searchParams.get("code"), client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: REDIRECT_URI, grant_type: "authorization_code"
    })
  });
  const tokens = await tokenRes.json();
  if (!tokenRes.ok || !tokens.access_token) throw new Error("Google authorization code exchange failed.");
  const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + tokens.access_token } });
  const profile = await profileRes.json();
  if (!profile.sub) throw new Error("Google account identity could not be verified.");
  let prior = await env.DB.prepare("SELECT refresh_cipher,refresh_iv FROM google_credentials WHERE google_sub=?").bind(profile.sub).first();
  if (tokens.refresh_token) {
    const enc = await encryptSecret(tokens.refresh_token, env);
    await env.DB.prepare("INSERT INTO google_credentials(google_sub,refresh_cipher,refresh_iv,updated_at) VALUES(?,?,?,?) ON CONFLICT(google_sub) DO UPDATE SET refresh_cipher=excluded.refresh_cipher,refresh_iv=excluded.refresh_iv,updated_at=excluded.updated_at")
      .bind(profile.sub, enc.cipher, enc.iv, Date.now()).run();
  } else if (!prior) {
    throw new Error("Google did not provide offline access. Please reconnect and approve the requested access.");
  }
  const handoff = randomHex(32);
  await env.DB.prepare("INSERT INTO oauth_handoffs(code_hash,google_sub,expires_at) VALUES(?,?,?)")
    .bind(await sha256(handoff), profile.sub, Date.now() + 2 * 60 * 1000).run();
  return Response.redirect(APP_URL + "?oauth_code=" + encodeURIComponent(handoff), 302);
}
async function exchangeSession(request, env, headers) {
  const body = await request.json();
  if (!body.code || typeof body.code !== "string") return json({ ok: false, error: "Missing sign-in code." }, 400, headers);
  const hash = await sha256(body.code);
  const row = await env.DB.prepare("SELECT google_sub,expires_at FROM oauth_handoffs WHERE code_hash=?").bind(hash).first();
  await env.DB.prepare("DELETE FROM oauth_handoffs WHERE code_hash=?").bind(hash).run();
  if (!row || row.expires_at < Date.now()) return json({ ok: false, error: "Sign-in link expired. Please connect again." }, 401, headers);
  const token = randomHex(32);
  await env.DB.prepare("INSERT INTO sessions(token_hash,google_sub,expires_at) VALUES(?,?,?)")
    .bind(await sha256(token), row.google_sub, Date.now() + SESSION_DAYS * 86400000).run();
  return json({ ok: true, token, expiresInDays: SESSION_DAYS }, 200, headers);
}
async function getAccessToken(sub, env) {
  const row = await env.DB.prepare("SELECT refresh_cipher,refresh_iv FROM google_credentials WHERE google_sub=?").bind(sub).first();
  if (!row) throw new Error("Google account is not connected.");
  const refreshToken = await decryptSecret(row.refresh_cipher, row.refresh_iv, env);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: refreshToken, grant_type: "refresh_token" })
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error("Google authorization expired or was revoked. Connect Google Drive again.");
  return data.access_token;
}
async function listBackupFiles(token) {
  const q = encodeURIComponent("name='MyMoneyBackup.json' and 'appDataFolder' in parents and trashed=false");
  const base = "https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=" + q +
    "&fields=nextPageToken,files(id,name,modifiedTime)&pageSize=1000&orderBy=modifiedTime%20desc";
  const files = [];
  let pageToken = null;
  do {
    const data = await driveFetch(base + (pageToken ? "&pageToken=" + encodeURIComponent(pageToken) : ""), token);
    if (Array.isArray(data.files)) files.push(...data.files.filter(file => file && file.id));
    pageToken = data.nextPageToken || null;
  } while (pageToken && files.length < 10000);
  return files.sort((a, b) => (Date.parse(b.modifiedTime || "") || 0) - (Date.parse(a.modifiedTime || "") || 0));
}
async function findBackup(token) {
  const files = await listBackupFiles(token);
  if (files.length > 1) {
    console.warn("Multiple MyMoneyBackup.json files found in Drive appDataFolder; selecting the newest by modifiedTime.");
  }
  return files[0] || null;
}
async function driveFetch(url, token, options = {}) {
  const response = await fetch(url, { ...options, headers: { Authorization: "Bearer " + token, ...(options.headers || {}) } });
  if (!response.ok) throw new Error("Google Drive request failed (" + response.status + ").");
  return response.status === 204 ? null : response.json();
}
function validBackup(data) {
  return data && Array.isArray(data.accounts) && Array.isArray(data.transactions) && Array.isArray(data.assets) && Array.isArray(data.liabilities);
}

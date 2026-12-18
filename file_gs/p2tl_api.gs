const P2TL_USER_SHEET = "USERS";
const P2TL_TOKEN_TTL = 14400; // 4 jam dalam detik

// Allowed origins for CORS - UPDATE THESE FOR YOUR DEPLOYMENT
const ALLOWED_ORIGINS = [
  'https://YOUR_GITHUB_USERNAME.github.io',  // Replace with your GitHub Pages URL
  'http://localhost:3000',                    // Vite dev server
  'http://127.0.0.1:5500',                    // VS Code Live Server
  'http://localhost:5500',                    // VS Code Live Server alt
];

function p2tlHashPassword(password, salt) {
  const raw = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    `${salt}:${password}`,
    Utilities.Charset.UTF_8,
  );
  return raw
    .map((b) => ("0" + ((b + 256) % 256).toString(16)).slice(-2))
    .join("");
}

// Jalankan SEKALI dari editor Apps Script untuk membuat akun user pertama
function p2tlTambahUser() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(P2TL_USER_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(P2TL_USER_SHEET);
    sheet.appendRow(["username", "password_hash", "salt", "role"]);
  }

  const username = "admin";
  const plainPassword = "GantiPasswordKuat123!"; // Hapus kembali setelah dijalankan
  const role = "admin";

  const salt = Utilities.getUuid();
  const passwordHash = p2tlHashPassword(plainPassword, salt);

  sheet.appendRow([username, passwordHash, salt, role]);
  Logger.log(`User "${username}" tersimpan.`);
}

function p2tlHandleLogin(username, password) {
  if (!username || !password) {
    return p2tlJsonResponse({
      ok: false,
      error: "Username dan password wajib diisi.",
    });
  }

  const sheet =
    SpreadsheetApp.getActiveSpreadsheet().getSheetByName(P2TL_USER_SHEET);
  if (!sheet) {
    return p2tlJsonResponse({
      ok: false,
      error: "Sheet USERS belum tersedia.",
    });
  }

  const rows = sheet.getDataRange().getValues();
  const targetUser = String(username).trim().toLowerCase();

  for (let i = 1; i < rows.length; i++) {
    const [u, storedHash, salt, role] = rows[i];
    if (String(u).trim().toLowerCase() === targetUser) {
      const candidateHash = p2tlHashPassword(String(password), String(salt));
      if (candidateHash === String(storedHash)) {
        const token = Utilities.getUuid();
        const sessionPayload = JSON.stringify({
          username: u,
          role: role || "viewer",
        });
        CacheService.getScriptCache().put(
          `p2tl_sess_${token}`,
          sessionPayload,
          P2TL_TOKEN_TTL,
        );

        return p2tlJsonResponse({
          ok: true,
          token,
          user: { username: u, role: role || "viewer" },
          expiresIn: P2TL_TOKEN_TTL,
        });
      }
      break;
    }
  }

  return p2tlJsonResponse({
    ok: false,
    error: "Username atau password salah.",
  });
}

/**
 * Verify token validity (server-side session check)
 * @param {string} token
 * @returns {Object} { ok, user, expiresIn }
 */
function p2tlHandleVerify(token) {
  if (!token) {
    return p2tlJsonResponse({
      ok: false,
      unauthorized: true,
      error: "Token tidak ada.",
    });
  }

  const sessionRaw = CacheService.getScriptCache().get(`p2tl_sess_${token}`);
  if (!sessionRaw) {
    return p2tlJsonResponse({
      ok: false,
      unauthorized: true,
      error: "Sesi habis atau tidak valid.",
    });
  }

  const session = JSON.parse(sessionRaw);
  return p2tlJsonResponse({
    ok: true,
    user: { username: session.username, role: session.role },
    expiresIn: P2TL_TOKEN_TTL,
  });
}

/**
 * Logout - revoke server-side session
 * @param {string} token
 * @returns {Object} { ok }
 */
function p2tlHandleLogout(token) {
  if (token) {
    CacheService.getScriptCache().remove(`p2tl_sess_${token}`);
  }
  return p2tlJsonResponse({ ok: true });
}

function p2tlJsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

const P2TL_DATA_SHEET = "VM HARIAN";
const P2TL_DATE_CELL = "F1";
const P2TL_MODE_CELL = "H1";
const P2TL_ALLOWED_MODES = ["BEYOND", "KPI"];

// Rentang tabel utama: baris 5 (header) s.d. baris 13 (total), kolom C (3) s.d. M (13)
const MAIN_TBL = { startRow: 5, endRow: 13, startCol: 3, endCol: 13 };

// Rentang tabel harian: baris 29-30 (header) s.d. baris 37 (total), kolom C (3) s.d. M (13)
const DAILY_TBL = { startRow: 29, endRow: 37, startCol: 3, endCol: 13 };

/**
 * Validate request origin
 * @param {Object} e - Apps Script event object
 * @returns {boolean} true if allowed
 */
function p2tlValidateOrigin(e) {
  const origin = e.headers?.origin;
  if (!origin) return true; // Allow if no origin header (e.g., server-to-server)
  return ALLOWED_ORIGINS.includes(origin);
}

function p2tlHandlePost(e) {
  if (!e || !e.postData || !e.postData.contents) return null;

  // Validate origin
  if (!p2tlValidateOrigin(e)) {
    return p2tlJsonResponse({
      ok: false,
      unauthorized: true,
      error: "Origin tidak diizinkan: " + (e.headers?.origin || 'unknown'),
    });
  }

  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return null;
  }

  const action = body.action;
  if (action === "login") {
    return p2tlHandleLogin(body.username, body.password);
  }

  if (action === "getData") {
    return p2tlHandleGetData(body.token, body.dateStr, body.mode);
  }

  if (action === "verify") {
    return p2tlHandleVerify(body.token);
  }

  if (action === "logout") {
    return p2tlHandleLogout(body.token);
  }

  return null;
}

function p2tlHandleGetData(token, dateStr, mode) {
  if (!token) {
    return p2tlJsonResponse({
      ok: false,
      unauthorized: true,
      error: "Token tidak ada.",
    });
  }

  const sessionRaw = CacheService.getScriptCache().get(`p2tl_sess_${token}`);
  if (!sessionRaw) {
    return p2tlJsonResponse({
      ok: false,
      unauthorized: true,
      error: "Sesi habis atau tidak valid.",
    });
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(P2TL_DATA_SHEET);
  if (!sheet) {
    return p2tlJsonResponse({
      ok: false,
      error: `Sheet "${P2TL_DATA_SHEET}" tidak ditemukan.`,
    });
  }

  const tz =
    ss.getSpreadsheetTimeZone() ||
    Session.getScriptTimeZone() ||
    "Asia/Jakarta";
  let needFlush = false;

  // 1. Update sel F1 (tanggal) jika dikirim dari frontend (format YYYY-MM-DD)
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr).trim())) {
    const [y, m, d] = String(dateStr).trim().split("-").map(Number);
    sheet.getRange(P2TL_DATE_CELL).setValue(new Date(y, m - 1, d));
    needFlush = true;
  }

  // 2. Update sel H1 (BEYOND / KPI) jika dikirim & valid
  if (mode && P2TL_ALLOWED_MODES.includes(String(mode).trim().toUpperCase())) {
    sheet.getRange(P2TL_MODE_CELL).setValue(String(mode).trim().toUpperCase());
    needFlush = true;
  }

  if (needFlush) {
    SpreadsheetApp.flush();
  }

  // Baca nilai aktif F1 dan H1 setelah kalkulasi ulang
  const rawF1 = sheet.getRange(P2TL_DATE_CELL).getValue();
  const activeDate =
    rawF1 instanceof Date
      ? Utilities.formatDate(rawF1, tz, "yyyy-MM-dd")
      : String(rawF1 || "");
  const activeMode = String(
    sheet.getRange(P2TL_MODE_CELL).getValue() || "BEYOND",
  )
    .trim()
    .toUpperCase();

  // 3. Ambil hanya nilai dari blok tabel utama & blok tabel harian
  const mainTable = p2tlReadTableBlock(sheet, MAIN_TBL, tz);
  const dailyTable = p2tlReadTableBlock(sheet, DAILY_TBL, tz);

  return p2tlJsonResponse({
    ok: true,
    sheet: P2TL_DATA_SHEET,
    filters: {
      date: activeDate,
      mode: activeMode,
      modes: P2TL_ALLOWED_MODES,
    },
    mainTable,
    dailyTable,
    updatedAt: new Date().toISOString(),
  });
}

function p2tlReadTableBlock(sheet, cfg, tz) {
  const numRows = cfg.endRow - cfg.startRow + 1;
  const numCols = cfg.endCol - cfg.startCol + 1;
  const values = sheet
    .getRange(cfg.startRow, cfg.startCol, numRows, numCols)
    .getValues();

  const headers = values[0].map(
    (h, idx) => String(h ?? "").trim() || `kolom_${idx + 1}`,
  );
  const rows = values
    .slice(1)
    .filter((r) => r.some((c) => c !== "" && c !== null))
    .map((r) => {
      const obj = {};
      headers.forEach((key, i) => {
        const val = r[i];
        obj[key] =
          val instanceof Date
            ? Utilities.formatDate(val, tz, "yyyy-MM-dd")
            : val;
      });
      return obj;
    });

  return { headers, rows };
}

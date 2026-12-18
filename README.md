# tel-dashboard
Dashboard Transaksi Energi UP3 Singkawang — Monitoring P2TL SKW

## 🚀 Quick Start

### Prerequisites
- Google Account (for Apps Script)
- GitHub Account (for Pages hosting)

### 1. Setup Google Apps Script Backend
1. Open [Google Apps Script](https://script.google.com/)
2. Create new project
3. Copy contents of `file_gs/p2tl_api.gs` to `Code.gs`
4. **Update `ALLOWED_ORIGINS`** in the script:
   ```javascript
   const ALLOWED_ORIGINS = [
     'https://YOUR_GITHUB_USERNAME.github.io',  // Your GitHub Pages URL
     'http://localhost:3000',                    // Vite dev server
     'http://127.0.0.1:5500',                    // VS Code Live Server
   ];
   ```
5. Create a Google Spreadsheet, note its ID
6. In Apps Script: `Resources` → `Advanced Google services` → Enable `Google Sheets API`
7. Run `p2tlTambahUser()` once to create admin user (change password!)
8. Deploy → **New deployment** → Type: **Web App** → Execute as: **Me** → Who has access: **Anyone** → Deploy
9. Copy the **Web App URL** (looks like `https://script.google.com/macros/s/AKfycb.../exec`)

### 2. Setup GitHub Repository
1. Push this repo to GitHub
2. Go to **Settings** → **Secrets and variables** → **Actions** → **New repository secret**
   - Name: `GAS_API_URL`
   - Value: Your Apps Script Web App URL from step 1.9
3. Go to **Settings** → **Pages** → Source: **GitHub Actions**
4. Push to `main` branch → GitHub Actions will build & deploy

### 3. Local Development
```bash
# Serve locally (any static server)
npx serve tel-dashboard
# or
cd tel-dashboard && python -m http.server 5500
```
Access at `http://localhost:5500` (allowed in `ALLOWED_ORIGINS` by default)

## 🔐 Security Features Implemented

| Feature | Description |
|---------|-------------|
| **Fail-Closed Auth** | Token verified with backend on every app load; invalid/expired → auto logout |
| **Origin Validation** | GAS rejects requests from non-whitelisted origins |
| **Server-Side Session** | Tokens stored in CacheService (4hr TTL), revocable on logout |
| **Build-Time Secret Injection** | API URL injected via GitHub Actions secrets, not in repo |
| **RBAC** | Sidebar modules filtered by user role (viewer/admin) |
| **Secure Password Hash** | SHA-256 + per-user salt |

## 📁 Project Structure

```
tel-dashboard/
├── .github/workflows/deploy.yml   # GitHub Actions CI/CD
├── file_gs/p2tl_api.gs            # Google Apps Script backend
├── index.html                     # Entry point
└── assets/
    ├── css/                       # Design system (variables, base, layout, components, charts)
    └── js/
        ├── app.js                 # Bootstrap, routing, module loading
        ├── auth.js                # Auth state, login/logout, token verification
        ├── api.js                 # API client (API_URL injected at build)
        ├── router.js              # Hash-based router
        ├── sidebar.js             # Navigation sidebar (role-filtered)
        ├── utils.js               # Helpers
        ├── charts.js              # Chart.js wrappers
        ├── tables.js              # Table rendering
        ├── filters.js             # Filter controls
        └── modules/
            ├── login.js           # Login page (glassmorphism)
            ├── p2tl.js            # P2TL VM Harian dashboard
            ├── harmet.js          # Placeholder
            ├── amr.js             # Placeholder
            └── bpbl.js            # Placeholder
```

## 🔧 Configuration

### Apps Script (`p2tl_api.gs`)
| Constant | Description |
|----------|-------------|
| `P2TL_TOKEN_TTL` | Session expiry (seconds), default 14400 (4hr) |
| `ALLOWED_ORIGINS` | CORS whitelist - **must include your GitHub Pages URL** |
| `P2TL_USER_SHEET` | Sheet name for user credentials |
| `P2TL_DATA_SHEET` | Sheet name for VM Harian data |

### Frontend
- API URL: Injected via `GAS_API_URL` secret at build time
- No runtime config needed

## 🧪 Testing Checklist

- [ ] Unauthenticated access → redirects to `/login`, **sidebar NOT in DOM**
- [ ] Direct `#/p2tl` without login → redirects to `/login`
- [ ] Valid login → token stored, sidebar renders, navigates to `/p2tl`
- [ ] Refresh page (valid session) → seamless restore, no login flash
- [ ] Refresh page (expired session) → auto logout, clean login page
- [ ] Cross-tab logout → other tabs auto redirect to `/login`
- [ ] Wrong credentials → error toast, no token stored
- [ ] Network error / GAS down → fail-closed, shows login
- [ ] Role-based sidebar → viewer sees only allowed modules

## 📝 License
Internal use — PLN UP3 Singkawang

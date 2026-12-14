## Application Workflows

### First-time user flow
1. User opens `http://localhost:5173` → landing page (Hero, Categories, FeaturedProducts, etc.).
2. Clicks "Start Selling" or "Seller Login" → `/artisan/register` (2-step) or `/artisan/login`.
3. Artisan completes registration → `console.log` + alert (no server call yet).

### Registration & login flow
1. **Register**: frontend validates form, posts to `POST /api/auth/register` with `{fullName, email, phone, password, confirmPassword, accountType?, agreeTerms}`.
2. Backend validates, checks duplicate email, creates `User` (bcrypt hash), returns 201 with JWT + user payload.
3. Frontend stores token/user in `localStorage` and routes to `/login` (signup) or `/` (login).
4. **Login**: frontend posts to `POST /api/auth/login`; server compares password; returns JWT; frontend navigates to role-appropriate dashboard.

### Main dashboard flow
- For a customer: `/` shows landing content; `/wishlist` shows saved items (client-side only).
- Example user journey: search in Navbar → `/discover?q=...` → (broken stub) → no results.
- Example artisan journey: `/artisan/dashboard` → "Artisan Dashboard - Coming Soon".

### Data creation / modification
- Registration and login are the only data operations that work against the database today.
- Products, artisans, reviews, verifications, wishlist entries, orders, and interactions are all **client-only placeholders or static arrays**; no server-side mutation endpoints exist.

### Admin workflow
- Placeholder: `/admin/dashboard` → "Admin Dashboard - Coming Soon".
- No admin routes exist, no admin models wired, no admin authorization middleware.

### Logout flow
1. Click "Logout" in Navbar → removes `token`/`user` from `localStorage`, sets `isLoggedIn=false`, navigates to `/login`.

---

## External Integrations

| Integration | Technology | Status |
|---|---|---|
| Cloudinary | `cloudinary@^2.2.0` | Installed; no controller/route wired; no upload API |
| Multer | `multer@^1.4.5-lts.1` | Installed; `uploads/` dir exists; no controller/service uses it |
| MongoDB / Mongoose | `mongoose@^8.3.0` | Connected at startup; only `User` model implemented |
| AI/ML | `@tensorflow/tfjs@^4.22.0` | Dependency present; no actual TF model or endpoint; SwadeshiAssistant is static keyword matching |
| Leaflet / react-leaflet | `leaflet@^1.9.4`, `react-leaflet@^5.0.0` | Used in `SwadeshiMap`; map is a static region card (no real map tiles rendered) |
| Axios | `axios@^1.7.2` | Installed; not used anywhere in frontend source |

### Third-party services (to be configured via `.env`)
- Cloudinary Cloud Name / API Key / API Secret (for image upload)
- MongoDB `MONGO_URI`
- JWT `JWT_SECRET` and `JWT_EXPIRES_IN`
- Payment gateway (not present in code — mentioned only as a missing feature)

---

## Environment Configuration

Variable **names only** (no values):
- `PORT` — backend server port
- `MONGO_URI` — MongoDB connection string (required; server exits if missing)
- `JWT_SECRET` — JWT signing secret
- `JWT_EXPIRES_IN` — JWT lifetime (default `"7d"`)
- `CLOUDINARY_CLOUD_NAME` (or equivalent Cloudinary env keys) — image hosting
- Client-side: `VITE_API_URL` or inline `http://localhost:5000/api/auth/...` in service files (hardcoded; no `.env` consumed in frontend)

> `.env` files are **not present** in the repository at inspection time. They should be created at root of `backend/` (and optionally `frontend/`).

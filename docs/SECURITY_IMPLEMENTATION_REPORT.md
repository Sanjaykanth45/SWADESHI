# SWADESHI — Phase A Security Implementation Report

*Prepared after direct code inspection, security hardening, and automated HTTP integration verification on `D:\SWADESHI\SWADESHI`.*

---

## 1. Security Issues Discovered (Verified Against Source Code)

1. **Weak / Placeholder JWT Secret in Local `.env` & Unvalidated Startup**:
   - Local `backend/.env` contained a predictable `JWT_SECRET` string matching placeholder/project patterns (`has_placeholder_word: true`) and omitted `JWT_REFRESH_SECRET` and `CORS_ORIGIN`.
   - `backend/utils/generateToken.js` contained a hardcoded fallback access secret string in non-production environments, and `backend/server.js` did not validate secret strength at startup.
2. **Insecure Token Storage in Frontend (`localStorage`)**:
   - `frontend/src/context/AuthContext.jsx`, `frontend/src/services/api.js`, and `frontend/src/pages/admin/Verifications.jsx` stored/read `token` (and `user`) in `localStorage` and injected `Authorization: Bearer` headers, creating XSS token-theft exposure despite the backend issuing `HttpOnly` cookies.
3. **Middleware Naming & Role Boundary Gaps**:
   - Customer commerce routes (`/api/v1/cart/*`, `/api/v1/wishlist/*`, `/api/v1/addresses/*`, `/api/v1/orders/*`, `/api/v1/payments/*`) checked authentication (`protect`) without restricting role-specific endpoints to `customer` (or `customer`/`admin` for `GET /orders/:id`), and `optionalAuth` did not load `req.artisan`.
   - `backend/middleware/authMiddleware.js` lacked standardized aliases/helpers (`verifyJWT`, `requireAuth`, `requireRole`, `requireAdmin`, `requireArtisan`, `requireOwnership`).
4. **Mass Assignment in Admin Content Update Controllers**:
   - `couponController.updateCoupon` and `bannerController.updateBanner` passed `req.body` directly into `findByIdAndUpdate()`.
5. **Development Token Exposure & Missing Type Validation on Login/Register**:
   - `authController.js` previously included `emailVerificationToken` / `resetTokenPreview` whenever `NODE_ENV !== "production"` (including `development`), and `loginUser` coerced non-string object payloads (`{ $gt: "" }`) via `String()` instead of rejecting non-string types with HTTP `400`.
6. **Self-Review Gap & Upload Signature Validation**:
   - Artisans were not explicitly blocked from reviewing their own products.
   - `uploadMiddleware.js` validated MIME types, extensions, and sizes, but did not inspect file magic bytes to reject spoofed file uploads.
7. **Incomplete Helmet Headers, CORS Guard, Prototype Pollution Keys & `.gitignore` Gaps**:
   - `app.js` lacked explicit `contentSecurityPolicy`, `crossOriginOpenerPolicy`, `referrerPolicy`, and `x-powered-by` removal.
   - `sanitizeValue` stripped `$` and `.` keys, but did not explicitly strip `__proto__`, `constructor`, and `prototype`.
   - Root `.gitignore` did not explicitly list `.env.*` / `backend/.env` / `frontend/.env` patterns, and `frontend/.env.example` did not exist.

---

## 2. Security Fixes Implemented

- **Fail-Safe JWT Secret & Startup Validation (`backend/utils/generateToken.js`, `backend/server.js`)**:
  - Removed all hardcoded fallback JWT secrets.
  - Added `validateSecurityEnv()` called in `server.js` prior to connecting to MongoDB or binding the HTTP port.
  - Enforces minimum 32-character `JWT_SECRET` in all environments; in `production`, also rejects placeholder/predictable patterns, enforces a distinct >=32-char `JWT_REFRESH_SECRET`, and requires explicit non-wildcard `CORS_ORIGIN`.
  - Standardized `rememberMe` refresh cookie lifetime (30 days vs 24 hours) and preserved refresh token rotation + revocation on refresh and logout.
- **Hardened Authentication, RBAC & Ownership Middleware (`backend/middleware/authMiddleware.js`, `backend/middleware/adminMiddleware.js`)**:
  - Added/exported `verifyJWT` (`requireAuth`, `protect`), `optionalAuth` (also hydrating `req.artisan`), `requireRole` (`authorize`), `requireAdmin`, `requireArtisan`, and `requireOwnership`.
  - Reads `HttpOnly` `accessToken` cookie first, with `Authorization: Bearer` header support for API/automated clients.
  - Distinguishes expired vs malformed tokens cleanly (`401`), enforces `isActive` and `!isSuspended` (`403`), and attaches sanitized `req.user` (never password or refreshTokens).
- **Controller & Input Hardening**:
  - `authController.js`: Validates string types for login/registration fields (`400`), restricts test-only token previews strictly to `NODE_ENV === "test"`, blocks `admin` self-registration (`403`), and honors `rememberMe`.
  - `couponController.js` & `bannerController.js`: Replaced `findByIdAndUpdate(id, req.body)` with explicit field whitelisting.
  - `reviewController.js`: Prevents artisans from reviewing their own products (`403`).
  - `productController.js`: Verifies ownership via both `createdBy` and `req.artisan._id` for unpublished products and enforces cross-artisan `403` on edits/deletes.
  - `verificationController.js`: Validates private filename pattern (`^[a-zA-Z0-9._-]+$`) in addition to `path.basename` and owner-or-admin authorization.
- **Upload Magic-Byte Verification & Security Middleware (`backend/middleware/uploadMiddleware.js`, `backend/middleware/securityMiddleware.js`, `backend/app.js`)**:
  - Added `verifyUploadedFileSignatures` checking JPEG, PNG, WEBP, and PDF magic bytes after Multer memory parsing.
  - Added prototype-pollution keys (`__proto__`, `constructor`, `prototype`) to `sanitizeValue`.
  - Added scoped `sensitiveLimiter` on uploads, verification uploads, avatar uploads, AI assistant, enquiries, and newsletter routes, alongside `authLimiter` and `apiLimiter`.
  - Configured Helmet with explicit `contentSecurityPolicy`, `crossOriginOpenerPolicy`, `referrerPolicy`, and disabled `x-powered-by`.
  - Configured explicit `CORS_ORIGIN` validation (never allows `*` with `credentials: true`; returns `403` for disallowed origins).
- **Frontend `HttpOnly` Cookie Authentication (`frontend/src/services/api.js`, `frontend/src/context/AuthContext.jsx`, `Login.jsx`, `ArtisanLogin.jsx`, `Signup.jsx`, `ArtisanRegister.jsx`, `admin/Verifications.jsx`)**:
  - Removed all `localStorage` `token` and `user` storage, lookup, and `Authorization` header injection.
  - Hydrates session state on mount via `GET /api/v1/auth/me` with `withCredentials: true`.
  - Prevents refresh loops by skipping 401 refresh retries on `/auth/login`, `/auth/register`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, and `/auth/reset-password`.
  - `Verifications.jsx` fetches private verification documents using Axios `withCredentials: true` (`responseType: "blob"`).
- **Environment & Git Hygiene (`.gitignore`, `frontend/.env.example`)**:
  - Updated `.gitignore` to ignore `.env`, `.env.*`, `backend/.env*`, `frontend/.env*`, and `backend/uploads/*` while keeping `!.env.example` tracked.
  - Added `frontend/.env.example` documenting `VITE_API_URL` without secrets.

---

## 3. Middleware & Route Changes

| Route Group | Middleware Applied | Access Classification |
|---|---|---|
| `/api/v1/health`, `/api/v1/public/*`, `/api/v1/banners` (GET), `/api/v1/categories` (GET), `/api/v1/coupons/active` | Public + `optionalAuth` where admin preview applies | Public |
| `/api/v1/auth/register`, `/login`, `/forgot-password`, `/reset-password` | `authLimiter` | Public (rate-limited) |
| `/api/v1/auth/refresh`, `/logout`, `/verify-email` | Cookie / token validation | Public / Session |
| `/api/v1/auth/me`, `/change-password` | `verifyJWT` | Authenticated (any active role) |
| `/api/v1/users/profile`, `/avatar`, `/deletion-request` | `verifyJWT` (+ `sensitiveLimiter` & signature check on `/avatar`) | Authenticated (own user) |
| `/api/v1/users/saved-artisans*` | `verifyJWT`, `requireRole("customer")` | Customer only |
| `/api/v1/cart/preview` | `optionalAuth` | Public / Guest |
| `/api/v1/cart/*`, `/api/v1/wishlist/*`, `/api/v1/addresses/*` | `verifyJWT`, `requireRole("customer")` | Customer only (owner-scoped) |
| `/api/v1/orders` (`POST`, `GET`, `/:id/cancel`, `/:id/return`) | `verifyJWT`, `requireRole("customer")` | Customer only (owner-scoped) |
| `/api/v1/orders/:id` (`GET`) | `verifyJWT`, `requireRole("customer", "admin")` + owner check | Customer owner or Admin |
| `/api/v1/payments/config`, `/razorpay/webhook` | Public config / Raw body + HMAC-SHA256 webhook signature | Public / Razorpay Webhook |
| `/api/v1/payments/my`, `/razorpay/create-order`, `/verify`, `/failed` | `verifyJWT`, `requireRole("customer")` + owner check | Customer only |
| `/api/v1/reviews/product/:productId` | Public | Public |
| `/api/v1/reviews/my`, `POST /reviews` | `verifyJWT`, `requireRole("customer")` + blocks self-review | Customer only |
| `/api/v1/reviews/:id` (`DELETE`) | `verifyJWT`, `requireRole("customer", "admin")` + owner check | Owner or Admin |
| `/api/v1/products` (`GET`), `/products/:idOrSlug` (`GET`) | Public / `optionalAuth` (unpublished restricted to owner/admin) | Public |
| `/api/v1/products/artisan/mine`, `POST/PUT/DELETE /products` | `verifyJWT`, `requireRole("artisan", "admin")` + ownership check + upload signature check | Artisan owner or Admin |
| `/api/v1/products/:id/report` | `verifyJWT` | Authenticated user |
| `/api/v1/artisans` (`GET`), `/regions`, `/:idOrSlug` | Public | Public |
| `/api/v1/artisans/me/*` | `verifyJWT`, `requireArtisan` (+ upload signature check on profile media) | Artisan only (owner-scoped) |
| `/api/v1/verifications/me*` | `verifyJWT`, `requireArtisan` (+ `sensitiveLimiter` & upload signature check) | Artisan only |
| `/api/v1/verifications/files/:fileName` | `verifyJWT`, `requireRole("artisan", "admin")` + owner/admin check | Owning Artisan or Admin |
| `/api/v1/uploads/images` | `verifyJWT`, `requireRole("artisan", "admin")`, `sensitiveLimiter`, upload signature check | Artisan or Admin |
| `/api/v1/admin/*`, `POST/PUT/PATCH /categories`, `POST/PUT/DELETE /banners`, `GET/POST/PUT/DELETE /coupons` | `verifyJWT`, `requireAdmin` | Admin only |
| `/api/v1/notifications/*` | `verifyJWT` | Authenticated (owner-scoped) |
| `/api/v1/enquiries` (`POST`), `/newsletter/*`, `/ai/assistant` | `sensitiveLimiter` (+ `optionalAuth`) | Public (rate-limited) |
| `/api/v1/enquiries` (`GET`), `/:id/reply` (`PATCH`) | `verifyJWT` / `requireRole("artisan", "admin")` + ownership check | Scoped to role/owner |

---

## 4. Authentication Flow

1. **Sign Up / Sign In**: Client submits credentials to `/api/v1/auth/register` or `/api/v1/auth/login` with `withCredentials: true`.
2. **Cookie Issuance**: Backend hashes password with bcrypt (12 rounds), verifies credentials and account status (`isActive`, `!isSuspended`), issues a signed JWT `accessToken` and `refreshToken` stored as `HttpOnly` cookies (`SameSite=Lax` in dev, `SameSite=None; Secure` in production), and persists a SHA-256 hash of the refresh token on `User.refreshTokens` (max 5 active sessions).
3. **Session Hydration**: On app load, `AuthContext` calls `GET /api/v1/auth/me` (`withCredentials: true`) and stores only non-sensitive user/artisan profile state in React memory (never JWTs in `localStorage`).
4. **Token Refresh & Rotation**: When an authenticated API call returns `401`, Axios (`api.js`) performs a single deduplicated `POST /api/v1/auth/refresh` request. Backend validates the refresh token hash, removes the used token, issues a new rotated access + refresh cookie pair, and rejects any replay of the old refresh token.
5. **Logout**: Client calls `POST /api/v1/auth/logout`, backend revokes the refresh token hash from `User.refreshTokens` and clears both `HttpOnly` cookies, and `AuthContext` resets state.

---

## 5. Role Authorization Matrix

| Capability | Guest | Customer | Artisan | Admin |
|---|---|---|---|---|
| Browse approved products, categories, public artisan studios | Allowed | Allowed | Allowed | Allowed |
| Access cart, wishlist, addresses, checkout, own orders | Denied (`401`) | Allowed (own) | Denied (`403`) | Denied (`403`) on cart/wishlist; `GET /orders/:id` allowed |
| Manage own artisan profile, own products, own order items, private verification docs | Denied (`401`) | Denied (`403`) | Allowed (own only) | Product moderation/deletion allowed; `GET /verifications/files/*` allowed |
| Modify another artisan's products or orders | Denied (`401`) | Denied (`403`) | Denied (`403`/`404`) | Allowed on admin endpoints |
| Approve/reject artisans, moderate products, manage users/payouts/reports | Denied (`401`) | Denied (`403`) | Denied (`403`) | Allowed |

---

## 6. Environment Variables Required

### Backend (`backend/.env`)
- `PORT` — API server port (e.g. `5000`).
- `NODE_ENV` — `development`, `test`, or `production`.
- `CORS_ORIGIN` — Comma-separated allowed frontend origins (required non-wildcard in production).
- `CLIENT_URL` — Frontend base URL used for password reset links.
- `MONGO_URI` — MongoDB connection URI.
- `JWT_SECRET` — Cryptographically random secret (>= 32 chars; 64+ hex chars recommended).
- `JWT_REFRESH_SECRET` — Separate cryptographically random secret (>= 32 chars; required & distinct in production).
- `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` — Token TTLs (e.g., `1d`, `30d`).
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Optional Cloudinary media storage credentials.
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` — Razorpay test/live API & webhook secrets.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` — Optional SMTP provider config.
- `GST_RATE_PERCENT`, `FREE_SHIPPING_THRESHOLD_INR`, `STANDARD_SHIPPING_INR`, `EXPRESS_SHIPPING_INR`, `COD_FEE_INR`, `COD_MAX_ORDER_INR`, `PLATFORM_COMMISSION_PERCENT`, `REQUIRE_PRODUCT_APPROVAL` — Business rules configuration.
- `LLM_API_KEY`, `LLM_API_URL`, `LLM_MODEL` — Optional external LLM API configuration (never exposed to frontend).

### Frontend (`frontend/.env`)
- `VITE_API_URL` — Public backend API base URL (e.g., `http://localhost:5000/api/v1`). No secrets allowed.

---

## 7. Test Cases Executed and Actual Results

- **Backend Integration & Security Suites (`npm test` inside `backend/`)**:
  - `tests/api.test.js`: **11/11 passed** (health, admin self-registration block, strong password check, customer register/login/me/cookies, artisan registration + role isolation, category + private verification doc + admin approval, product creation + IDOR + moderation, wishlist/cart stock validation + backend totals, COD order + idempotency + fulfillment + review, Razorpay HMAC verification + duplicate callback idempotency, admin dashboard & CSV export).
  - `tests/security.test.js`: **21/21 passed** across 4 suites (missing/invalid/expired tokens, HttpOnly cookie auth without Bearer header, refresh token rotation & logout revocation, startup secret validator, customer/artisan/admin role boundaries, privilege escalation prevention, cross-user order/address/product/verification IDOR protection, zero leaked hashes/secrets, NoSQL operator sanitization + non-string rejection, upload magic-byte verification, CORS origin rejection, auth rate-limit 429, production stack masking).
  - **Total Backend Result**: **32 passed, 0 failed, 0 skipped** (Node.js test runner + Supertest against MongoDB test databases).
- **Frontend Production Build (`npm run build` inside `frontend/`)**:
  - Verified Vite 8.3.5 production build succeeded cleanly (`dist/` generated).
- **Frontend ESLint (`npm run lint` inside `frontend/`)**:
  - Phase A modified auth/API files verified lint-clean; pre-existing React 19 `react-hooks/set-state-in-effect` / `react-hooks/purity` lint items in non-Phase-A UI pages remain to be addressed in the upcoming frontend phases.

---

## 8. Remaining Security Risks

1. **Local `backend/.env` Still Holds Weak `JWT_SECRET` Until Owner Updates It**: Per project rules, `.env` was not overwritten automatically. The project owner must generate and replace `JWT_SECRET` and `JWT_REFRESH_SECRET` locally before staging or production deployment.
2. **External Credentials Not Configured Locally**: `CLOUDINARY_*`, `RAZORPAY_*`, `SMTP_*`, and `LLM_API_KEY` remain unconfigured in local `.env`; local fallback storage is active for uploads, and Razorpay checkout requires real test/live credentials.
3. **Standalone MongoDB Without Replica Set**: Local MongoDB runs as a single instance, so inventory reservation relies on atomic conditional `findOneAndUpdate` + compensation rollback rather than multi-document ACID transactions. A replica-set MongoDB deployment (e.g., MongoDB Atlas) is recommended for production.
4. **CSP & Image Hosts**: External product image hosts (`images.unsplash.com`, `i.pinimg.com`, `res.cloudinary.com`) are permitted in Helmet CSP `imgSrc`; if additional CDN domains are added later, `app.js` CSP must be updated.
5. **No Git Repository Initialized**: `D:\SWADESHI\SWADESHI` currently has no `.git` directory, so history/diff auditing via Git is unavailable until initialized by the owner.

---

## 9. Manual Configuration Steps Required From the Project Owner

1. Generate two independent 256-bit (64-hex-character) random secrets locally using Node.js:
   ```powershell
   node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex')); console.log('JWT_REFRESH_SECRET=' + require('crypto').randomBytes(32).toString('hex'));"
   ```
2. Open `backend/.env` locally and replace `JWT_SECRET` and add `JWT_REFRESH_SECRET` and `CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173`.
3. When deploying to production, set `NODE_ENV=production`, a production MongoDB Atlas URI, exact HTTPS frontend origin(s) in `CORS_ORIGIN`, Razorpay keys + webhook secret, Cloudinary credentials, and SMTP credentials.

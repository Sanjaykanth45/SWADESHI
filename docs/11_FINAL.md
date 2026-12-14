## Security Audit

### Confirmed secure
1. **Password hashing** — `bcryptjs` (12 rounds) in `User.pre("save")`.
2. **Email uniqueness** — backend duplicate check + `unique: true` index.
3. **Server-side validation** — authController validates fields, formats email/phone, enforces password length and terms (only for registration).
4. **CORS** — allowlisted origins (`localhost:5173`, `127.0.0.1:5173`), credentials allowed, explicit methods + headers.
5. **Rate limiting** — **none**. Login endpoint has no brute-force protection.
6. **Authorization middleware** — **none** on protected routes. All authorization is client-side only.
7. **Input sanitization** — minimal; no dedicated sanitization library.
8. **File upload security** — `multer` + Cloudinary configured but **never wired** to a controller; if wired later, need file-type validation, size limits, and Cloudinary secure URLs.

### Potential risks / to fix (confirmed not production-ready)
1. **JWT stored in localStorage** — vulnerable to XSS theft. Better: httpOnly secure cookie (or a hardened token storage approach).
2. **No backend authorization middleware** — any role can reach admin/artisan endpoints because no middleware exists to check `role` on protected routes.
3. **No rate limiting** on `/api/auth/login` → brute-force risk.
4. **No input sanitization/validation** beyond auth — future endpoints (products, artisans, uploads) are unvalidated.
5. **Hardcoded API base URL** (`http://localhost:5000/api/auth/...`) in frontend service/page files — no environment-flexible config.
6. **No HTTPS/Cookie security flags** configured in CORS or cookie config (because tokens are in localStorage there are no secure cookie flags yet).
7. **Missing logout endpoint** — stateless JWT means "logout" is only client-side; tokens remain valid until expiry.
8. **No PII minimization** — phone and full name returned on login/register; acceptable for MVP but consider returning only needed fields + server-derived info.

### Sensitive data
- `.env` values were **not printed**. Only variable names are listed.

---

## Recommendations

### Immediate (backlog)
1. Implement `Product`, `Artisan`, `Category`, `Brand`, `Review`, `Wishlist`, `Verification`, `Interaction` models with proper Mongoose schemas, indexes, and relationships.
2. Implement backend services/controllers for products, artisans, reviews, verifications, interactions, and reports. Wire `productRoutes`, `artisanRoutes`, `verificationRoutes`, `adminRoutes`, `aiRoutes` to real handlers.
3. Add JWT authorization middleware (`authenticateJWT` + role check) for all protected endpoints.
4. Replace hardcoded `http://localhost:5000` URLs with an env-configured `API_BASE_URL`.
5. Implement a `/api/auth/me` endpoint and a proper logout (clear `Authorization` header or invalidate token server-side).
6. Add rate limiting (e.g., `express-rate-limit`) on `/api/auth/login`.
7. Implement proper file upload flow (multer → Cloudinary) with validation and secure URL handling.

### Medium term
8. Build out the product catalog and category pages (`/discover`, `ProductDetails`).
9. Build artisan dashboard, `MyProducts`, `AddProduct`, and enquiries management.
10. Build admin dashboard, user management, and verification queue.
11. Implement search with MongoDB `$text`/aggregation and wire the `/discover?q=` route.
12. Implement cart, orders, and a payment-gateway integration.
13. Implement forgot/reset password flow (`/api/auth/forgot-password`, `/reset-password`).
14. Add authentication tests (Supertest + Mongoose) and frontend component tests.

### Long term
15. Move to httpOnly secure cookies for JWT if security hardening is a priority.
16. Add a real AI/ML layer (LLM API or TensorFlow model) behind `/api/ai/...`.
17. Add a seed script (MongoDB) so the UI has meaningful data.
18. Introduce Storybook for component inventory and automated a11y tests.

---

## Overall Project Status

**Overall: An incomplete UI/UX prototype with a working authentication core and extensively stubbed-out remainder.**

| Area | Status |
|---|---|
| Project concept/design | ✅ Done (landing, branding, sections) |
| Authentication (register/login) | ✅ Done (frontend + backend) |
| Frontend UI | 🔶 Mostly present; several pages are empty stubs |
| Backend API (auth only) | ✅ Done |
| Backend API (products/arts/admin/etc.) | ❌ Stubbed/empty |
| Database models | ⚠️ `User` implemented; all others are stubs |
| Real data storage | ❌ No collections beyond local JS arrays |
| Testing | ❌ None |
| Build | ✅ Vite config ready (not executed) |

**Key conclusion:** The project is **not yet a working marketplace**. It is a design prototype whose visual layer and registration/login flow are functional, but the core business features (products, artisans, admin, verification, orders, payments) are unimplemented, and the backend route files are largely empty stubs. The next phase should focus on completing the backend models/services/controllers and wiring the existing frontend routes to them.

---

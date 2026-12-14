## Authentication and Authorization

### Registration
- Frontend (`Signup.jsx`) + Backend (`registerUser`) both validate email, 10-digit phone, password ≥ 8, matching confirmation password, and `agreeTerms`.
- Default `accountType` = `customer`. AccountType ∈ {customer, artisan}. (admin is not settable via registration.)
- Backend queries for existing email (case-insensitive), returns 409 on duplicate. `mongoose` unique index on `email` is the backstop.

### Login
- Backend finds user by lowercase email, then `comparePassword`. Returns 401 if not found or password mismatch.
- Frontend validates role ∈ {customer, artisan, admin} and navigates accordingly.

### Logout
- Frontend removes `localStorage` keys `token` and `user`, sets `setUser(null)`.
- **Backend has no logout endpoint** — logout is purely client-side (token is stateless JWT).

### Token Management
- `JWT_SECRET` required in `.env`; `JWT_EXPIRES_IN` defaults to `"7d"`.
- Token stored in `localStorage`:
  - Pros: simple, works across tabs via `storage` events (Navbar watches it).
  - Cons: XSS risk; token accessible to any script.

### Role-Based Access Control
- Frontend `ProtectedRoute` guards by `user.role` (derived from backend `accountType`).
- Backend has no route-level authorization middleware — only authController exists.

### Password Hashing
- `bcryptjs` with 12 salt rounds, in a `pre("save")` hook. Confirmed secure.

### Security Observations
- **Confirmed:** bcrypt hashing, email uniqueness, server-side validation, CORS allowlist, JSON body parsing with a global error handler.
- **Potential risks/risks-to-fix:** localStorage token storage (XSS exposure), missing backend authorization middleware, missing rate limiting, no file-upload sanitization (multer exists but no controller uses it), no input sanitization/XSS protection layer on backend, no schema validation library.

---

## Feature Inventory

| # | Feature | Frontend Status | Backend Status | Database Status | Overall Status |
|---|---|---|---|---|---|
| 1 | User registration | Implemented | Implemented | Implemented (User model) | Fully implemented |
| 2 | User login | Implemented | Implemented | — | Fully implemented |
| 3 | Logout | Implemented (client-side) | Missing | — | Frontend only |
| 4 | JWT auth + role guard | Implemented (ProtectedRoute) | Missing (no middleware) | — | Partially implemented |
| 5 | Wishlist (add/remove/clear) | Implemented (client-only localStorage) | Missing | Stubbed (Wishlist model) | Partially implemented |
| 6 | Product catalog (browse/discover) | Representative UI only; `/discover` is empty | Missing (Product model stub, productRoutes empty) | Missing | Not implemented |
| 7 | Product details | `ProductDetails.jsx` is a stub | Missing | Missing | Not implemented |
| 8 | Category listing | Categories component implements | Missing | Stubbed | Partially implemented |
| 9 | Artisan onboarding (register) | 2-step form, frontend-only | Missing (artisanRoutes/stub) | Stubbed (Artisan model) | Partially implemented |
| 10 | Artisan login | Implemented | Missing | — | Frontend only |
| 11 | Artisan dashboard | "Coming Soon" placeholder | Missing | Stubbed | Not implemented |
| 12 | Artisan products management | `AddProduct` stub, `MyProducts` stub | Missing | Stubbed | Not implemented |
| 13 | Enquiries management | Implemented UI stub | Missing | Stubbed | Not implemented |
| 14 | Admin dashboard | "Coming Soon" placeholder | Missing (adminRoutes empty) | Stubbed | Not implemented |
| 15 | User management (admin) | `Users.jsx` stub | Missing | Stubbed | Not implemented |
| 16 | Product verification | `SwadeshiVerifier` (local static DB) | Missing (verificationRoutes empty) | Stubbed | Partially implemented |
| 17 | AI assistant | `SwadeshiAssistant` (static KB + TFJS dep) | Missing (aiRoutes empty) | Stubbed | Partially implemented |
| 18 | Search | Navbar search → `/discover?q=` (broken) | Missing | Missing | Not implemented |
| 19 | Cart | "Coming Soon" placeholder | Missing | Missing | Not implemented |
| 20 | Order management | Missing | Missing | Missing | Not implemented |
| 21 | Payments | Missing | Missing | Missing | Not implemented |
| 22 | Profile management | `Profile.jsx` stubs (user & artisan) | Missing | Stubbed | Not implemented |
| 23 | Forgot/reset password | `ForgotPassword` present, wiring missing | Missing | Missing | Not implemented |
| 24 | Map/region discover | `SwadeshiMap` implemented | Missing | Missing | Partially implemented |
| 25 | Footer, brand sections (impact, promise, story) | Implemented | Missing | — | Fully implemented |

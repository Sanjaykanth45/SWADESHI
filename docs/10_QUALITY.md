## Code Quality Audit

### Duplicates
- `ProtectedRoute.jsx` exists in two locations: `src/ProtectedRoute.jsx` and `src/routes/ProtectedRoute.jsx` (both same guard; the root one is actually used, the routes one is an empty duplicate).
- `AppRoutes.jsx` (routes folder) is a stub, while the actual route definitions are in `App.jsx` — inconsistent.
- `context/auth-context.js` and `context/AuthContext.jsx`; `context/wishlist-context.js` and `context/WishlistContext.jsx` — context export duplicated.

### Unused / dead code
- `api.js` (services) — empty stub.
- `authService.js`, `artisanService.js`, `productService.js`, `verificationService.js` (services) — empty stubs.
- `ThemeContext.jsx` — empty stub, never imported.
- `routes/AppRoutes.jsx`, `routes/RoleRoute.jsx` — empty stubs.
- `utils/apiResponse.js`, `utils/generateToken.js` — empty stubs (authController implements its own `generateToken`).
- `backend/services/authService.js` — does not exist.
- Utility `Footer.jsx` imported by nothing inspected.

### Structural / naming issues
- Frontend folder uses namespaced components: `components/common`, `components/navbar`, etc. Consistent enough.
- Backend routes/controllers/services are flat; `adminRoutes`, `verificationRoutes`, `aiRoutes` are all empty — dead stubs.
- File `frontend/src/pages/public/VeifyProduct.jsx` **does not exist** (correct name is `VerifyProduct.jsx`) — typo in path referenced nowhere, but verify naming.
- Models `Product`, `Artisan`, `Category`, `Brand`, `Review`, `Verification`, `Wishlist`, `Interaction` are stubs — broken/incomplete.

### Missing error handling
- Backend services: none (stub files).
- Frontend pages: many pages are single-line comments — no rendering, no error states (they'd render nothing).

### Hardcoded values
- Frontend inline `http://localhost:5000/api/auth/login` and `.../register` in `Login.jsx`, `Signup.jsx`, `ArtisanLogin.jsx`.
- Static demo data (`products.js`, `MeetArtisans` artisans array, `FeaturedProducts` products array, Verifier static product DB).

### Incomplete functions
- `Frontend/AdminLayout`, `ArtisanLayout`, `MainLayout`, `UserLayout` — empty stubs.
- `UseTheme` not wired.

### TODO / FIXME / high-level missing
- No explicit `TODO` comments found, but numerous "Coming Soon" and "Backend integration is the next step" placeholders.

---

## Missing Features

1. **Product catalog** — no `Product` model or CRUD; `/discover` page is a stub; FeaturedProducts renders static local data only.
2. **Artisan onboarding** — registration is frontend-only; dashboard, product management, and enquiries are all stubs.
3. **Admin panel** — all admin pages are stubs; routes empty; no admin authorization middleware.
4. **User profile / order / cart / payments** — not implemented.
5. **Verification workflow** — client-side static demo only; no backend verification queue or admin verification status.
6. **AI assistant** — keyword-matched static content; no ML model or AI API call.
7. **Forgot/reset password** — component present, endpoint missing.
8. **Search** — `/discover?q=` navigation is broken because the search results page is an empty stub.
9. **File upload** — multer/Cloudinary wired but unused.
10. **Map marker interactivity** — `SwadeshiMap` uses a static region card, not real Leaflet markers.
11. **Mobile-responsive state** — Navbar has a mobile menu but no accessible focus states/ARIA on some interactive elements (minor accessibility).
12. **Testing** — no unit/integration/e2e tests.

---

## Known Bugs and Issues

1. **`/discover` route is broken** — `Discover.jsx` is a comment-only stub; Navbar search navigates to it but it renders nothing.
2. **`ProductDetails.jsx` is empty** — no product-details implementation.
3. **Duplicate route guard** — `src/ProtectedRoute.jsx` and `src/routes/ProtectedRoute.jsx` both exist; the routes one is unused; App.jsx does not import it.
4. **`routes/AppRoutes.jsx` is an empty stub** that never gets imported — duplicate definitions live in `App.jsx` only.
5. **Wishlist is client-only** — list disappears on logout/refresh and across devices.
6. **Artisan registration is a dead-end** — `console.log` + `alert`, no server call; a registered artisan via this form cannot log in to a functioning dashboard.
7. **Admin/artisan dashboard pages** are placeholders; navigating there shows only "Coming Soon".
8. **No backend error boundary for 404** — unknown API routes return 404 JSON but no descriptive payload beyond `{success: false, message: "API route not found"}` (acceptable).
9. **Frontend `Home.css` import** — `Home.jsx` does not `import "./Home.css"` (it's loaded nowhere); CSS may not apply to Home sections.
10. **Static images** — many components use external Unsplash/Pinimg URLs; broken image URLs will show broken `<img>` (some have `onError` fallback, some do not).
11. **`forgot-password` route** exists but `ForgotPassword` component has no submit wiring in `App.jsx` (component file exists but only partial code was shown).

---

## Technical Debt

1. **No model/service/controller layering** beyond `authController`. Adding features requires creating many new files without a consistent structure.
2. **Backend is 70%+ stubs** — the work to reach MVP is heavily front-end-only currently.
3. **Duplicate contexts and route guards** — multiple copies of the same module.
4. **No API abstraction layer** — `fetch` inline in 3+ pages; a dedicated `api.js` service exists but is empty.
5. **Hardcoded backend URL** across auth pages.
6. **No tests** anywhere.
7. **No design tokens/UI-component library** centralized (custom CSS variables, inline styles mixed).
8. **No seed data** — database starts empty; demo content is static JS arrays, not MongoDB seeds.
9. **Admin/artisan routes not wired** — dead route files.
10. **No env-based API base URL** for frontend.

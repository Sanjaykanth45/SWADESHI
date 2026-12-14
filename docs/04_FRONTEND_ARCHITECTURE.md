## Frontend Architecture

### Entry and Bootstrapping
- `frontend/src/main.jsx` renders `<React.StrictMode>` → `<BrowserRouter>` → `<AuthProvider>` → `<WishlistProvider>` → `<App />`.
- `index.css` loads Tailwind (`@import "tailwindcss"`), Google fonts (DM Sans + Playfair Display), and a design token system (CSS custom properties: `--primary`, `--secondary`, `--gold`, etc.).

### Routing and Layouts
- `App.jsx` is the central route registry. It defines:
  - Public routes: `/`, `/login`, `/signup`, `/forgot-password`
  - Customer routes: `/wishlist` (ProtectedRoute by `["customer"]`)
  - Cart placeholder: `/cart` → "Customer Cart - Coming Soon"
  - Artisan routes: `/artisan`, `/become-artisan`, `/artisan/register`, `/artisan/login`, `/artisan/dashboard` (ProtectedRoute `["artisan"]`)
  - Admin routes: `/admin/dashboard` (ProtectedRoute `["admin"]`)
  - `PageNotFound` for `*`
- `ProtectedRoute.jsx` checks `user` (from `useAuth`) and optional `allowedRoles`. If `loading`, it renders a plain "Loading SWADESHI..." div (no spinner/UX). If not logged in, redirects to `/login` (or `/artisan/login` for artisan paths). If role mismatch, renders an inline "Access Denied" block.

### State Management
- `AuthContext` + `useAuth()`: holds `user`, `token`, `login`, `logout`, `updateUser`; reads `localStorage` keys `token` and `user` on mount. Token is stored **in localStorage** (not httpOnly cookie) — a known security concern (documented in Security Audit).
- `WishlistContext` + `WishlistProvider`: holds a `wishlist` array persisted to `localStorage` under a key containing the user id (`swadeshi_wishlist_<id>`). Note: this is a **client-side only** wishlist; there is no backend `/wishlist` CRUD, so wishlist state is lost on logout/refresh across devices.

### Session / Auth Flow (frontend)
1. User submits `/login` → `fetch('http://localhost:5000/api/auth/login')`.
2. Server returns `{ success, token, user: { id, fullName, email, phone, accountType } }`.
3. Frontend `login()` normalizes `accountType` → `role`, stores `token` + JSON-stringified `user` in `localStorage`.
4. `ProtectedRoute` reads `user.role` for role guarding.

### Key Implemented Features (Frontend)
- Navigation bar with search, account dropdown, mobile menu (local state).
- Public landing page sections: Hero, Categories, FeaturedProducts, SwadeshiPromise, MeetArtisans, SwadeshiImpact, SwadeshiMap, SwadeshiAssistant, SwadeshiVerifier.
- Auth pages: Login, Signup, (ForgotPassword component present but no routing/method wiring).
- Artisan registration (2-step: account details → business details) — frontend-only; saves to `console.log` and `alert()`.
- Artisan login with role guard.
- Customer wishlist with add/remove/clear and empty state.
- Product verification component (local static demo database, no API).

### Proof-of-Concept / "Coming Soon" Placeholders
- `/cart` → "Customer Cart - Coming Soon"
- `/artisan/dashboard` → "Artisan Dashboard - Coming Soon"
- `/admin/dashboard` → "Admin Dashboard - Coming Soon"
- `AddProduct.jsx`, `ProductDetails.jsx`, `Discover.jsx`, `ExploreIndia.jsx`, `ArtisanDetails.jsx`, `Stories.jsx`, `MeetTheMaker.jsx`, `SwadeshiAI.jsx`, and all admin page files are present but contain only a comment (no render logic).

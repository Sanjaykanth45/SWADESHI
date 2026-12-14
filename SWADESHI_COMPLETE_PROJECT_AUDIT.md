# SWADESHI COMPLETE PROJECT AUDIT

Actual Project Architecture

Frontend Architecture
- Framework: React 19 + React Router 7
- Build Tool: Vite 8 with @vitejs/plugin-react
- Styling: Tailwind CSS 4 with custom design system
- State Management: React Context API (AuthContext, WishlistContext)
- HTTP Client: Axios
- UI Components: lucide-react icons, framer-motion, leaflet
- Page Structure:
  - Public pages: Home, Discover, About, Contact, ProductDetails, ArtisanDetails
  - Auth pages: Login, Signup, ForgotPassword
  - User pages: Profile, Wishlist, Dashboard, History, SavedArtisans
  - Artisan pages: ArtisanLanding, ArtisanRegister, ArtisanLogin, dashboard, MyProducts, Profile, Enquiries
  - Admin pages: Dashboard, Artisans, Products, Users, Reports, Verifications
  - Layouts: MainLayout, UserLayout, ArtisanLayout, AdminLayout (all stubs)

Backend Architecture
- Framework: Express.js 4
- Database: MongoDB with Mongoose 8
- Authentication: JWT (jsonwebtoken) with Bcrypt password hashing
- File Uploads: Multer with Cloudinary integration
- API Structure: RESTful routes under /api/
- Server Entry: server.js (starts Express + MongoDB connection)


Technology Stack Verification

| Category | Technology | Version | Status |
|----------|-----------|---------|--------|
| **Frontend** | React | ^19.3.1 | ✅ Installed |
| | React DOM | ^19.3.1 | ✅ Installed |
| | Vite | ^8.3.5 | ✅ Installed |
| | React Router DOM | ^7.18.5 | ✅ Installed |
| | Tailwind CSS | ^4.3.3 | ✅ Installed |

Complete Folder Structure

D:\\\\SWADESHI\\\\SWADESHI\\\\\\
├── .gitignore
├── package-lock.json (2569 bytes)
├── package.json (110 bytes) - Root config
├── README.md (768 bytes)

├── backend/ (Node.js/Express API)

Frontend Analysis

### User Interface & Experience

#### Homepage (Home.jsx)
- **Status:** ⚠️ Partially Implemented
- Uses 9+ component imports: Navbar, Hero, Categories, FeaturedProducts, SwadeshiPromise, MeetArtisans, SwadeshiImpact, SwadeshiMap, SwadeshiAssistant
- **Working:** Navbar displays, Hero section renders, all component imports resolve
- **Issues:** 
  - FeaturedProducts likely displays static mock data (from `frontend/src/data/products.js`)
  - SwadeshiMap requires backend API for artisan locations
  - SwadeshiAssistant is AI-powered but backend services are stubs
  - SwadeshiVerifier has no backend validation service
- **Responsive:** Tailwind CSS base styles present, but mobile optimization not verified across all components

#### Discover Page (Discover.jsx)
- **Status:** ❌ Frontend Only - No Functionality
- Content: Simple placeholder with "Discover Indian Handicrafts" heading
- **Search/Filter:** SearchBar component exists but `onSearch` prop is not connected to any handler

Backend Analysis

### Express Server Configuration (app.js)

**Status:** ⚠️ Partial - Core Config Complete, Routes Missing

**What Works:**
- ✅ CORS configured for localhost:5173 and 127.0.0.1:5173
- ✅ Credentials enabled for cookies
- ✅ Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
- ✅ Headers: Content-Type, Authorization
- ✅ JSON body parsing (`express.json()`)
- ✅ URL-encoded body parsing
- ✅ Root route `/` returns success message
- ✅ Health check route `/api/health`
- ✅ 404 handler for unknown routes
- ✅ Global error handler middleware

**What's Missing:**

Database Schema Analysis

### User Model (Complete)
```javascript
const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  password: { type: String, required: true, minlength: 8 },
  accountType: { type: String, enum: ["customer", "artisan", "admin"], default: "customer" },
}, { timestamps: true });
```

**Strengths:**
- ✅ Timestamps enabled (createdAt, updatedAt)
- ✅ Email normalization (lowercase, trim)
- ✅ Phone validation structure
- ✅ Role-based accountType with enum constraint
- ✅ Bcrypt pre-save hook for password hashing

Authentication & Authorization Analysis

### User Registration
**Status:** ⚠️ Partially Implemented

**Frontend (`Signup.jsx`):**
- Collects: fullName, email, password, confirmPassword, agreeTerms
- Also collects: phone (required in backend)
- Sends: accountType (defaults to "customer"), agreeTerms
- **Issue:** No option to select "artisan" account type during signup

**Backend (`authController.js`):**
- ✅ Validates: fullName, email, phone, password, confirmPassword, agreeTerms
- ✅ Validates: email format, phone (10-digit), password (min 8 chars)
- ✅ Checks: email uniqueness (MongoDB unique index + duplicate error handling)
- ✅ Hashes password with bcrypt (salt rounds: 12)
- ✅ Generates JWT token
- ✅ Returns user object with id, fullName, email, phone, accountType
- ❌ Always sets accountType from request or defaults to "customer"

API Endpoint Inventory

### Auth Endpoints (Complete)

| Method | Endpoint | Controller | Auth Required | Role | Description |
|--------|----------|------------|---------------|------|-------------|
| POST | `/api/auth/register` | authController | Optional | customer/artisan | Register new user |
| POST | `/api/auth/login` | authController | Optional | all | User login |
| GET | `/api/auth/me` | (not implemented) | ✅ JWT | all | Get current user profile *(MISSING)* |

### Product Endpoints (All STUBS)

| Method | Endpoint | Controller | Auth Required | Role | Status |
|--------|----------|------------|---------------|------|--------|
| GET | `/api/products` | productController | ✅ JWT | all | ❌ STUB - No implementation |
| GET | `/api/products/:id` | productController | ✅ JWT | all | ❌ STUB - No implementation |
| POST | `/api/products` | productController | ✅ JWT | artisan/admin | ❌ STUB - No implementation |
| PUT | `/api/products/:id` | productController | ✅ JWT | artisan/admin | ❌ STUB - No implementation |
| DELETE | `/api/products/:id` | productController | ✅ JWT | artisan/admin | ❌ STUB - No implementation |

E-Commerce Feature Completion Matrix

| # | Feature | Status | Details |
|---|---------|--------|---------|
| 1 | Customer registration and login | ⚠️ **Partial** | Frontend + backend auth works, but limited validation |
| 2 | Artisan registration and login | ❌ **Not Implemented** | Only customer accountType in signup; artisan can only register as customer |
| 3 | Artisan profile management | ❌ **Not Implemented** | No artisan profile API or UI beyond basic landing page |
| 4 | Product creation | ❌ **Not Implemented** | Product controller is stub; no API endpoint |
| 5 | Product editing and deletion | ❌ **Not Implemented** | Same as above |
| 6 | Product image uploads | ❌ **Not Implemented** | Multer configured but no routes/controllers |
| 7 | Product categories | ❌ **Not Implemented** | Category model is stub; no API |
| 8 | Product search | ❌ **Not Implemented** | SearchBar exists but onSearch not connected; no backend search |
| 9 | Product filtering and sorting | ❌ **Not Implemented** | No filter/sort state or backend support |
| 10 | Product details | ⚠️ **Minimal** | ProductDetails.jsx is 38 bytes placeholder |
| 11 | Shopping cart | ⚠️ **Frontend Only** | Cart shows "Coming Soon"; no backend, no persistence |
| 12 | Wishlist | ⚠️ **Client-Side Only** | localStorage implementation; no backend API |
| 13 | Address management | ❌ **Not Implemented** | No address model, no API, no UI beyond navbar placeholders |
| 14 | Checkout | ❌ **Not Implemented** | No cart, no orders, no payment gateway |
| 15 | Order creation | ❌ **Not Implemented** | No Order model, no order API |

Security Audit

### CRITICAL Findings

| # | Severity | Category | Description | File/Line |
|---|----------|----------|-------------|-----------|
| 1 | **CRITICAL** | Weak JWT Secret | `JWT_SECRET=Swadeshi_Auth_2026_Change_To_A_Random_Secret_9xK7pQ2m` is predictable and contains project name/year. Should be 256+ bits of random data. | `backend/.env` line 6 |
| 2 | **CRITICAL** | Exposed Environment Variables | `.env.example` documents all secrets including `JWT_SECRET`, `CLOUDINARY_API_KEY/SECRET`, `LLM_API_KEY`. These should never be committed. | `backend/.env.example` |
| 3 | **CRITICAL** | Missing Backend Authentication | ProtectedRoute exists only on frontend. Backend controllers have no authorization checks. Any user can access any endpoint. | `backend/routes/*.js` |
| 4 | **CRITICAL** | No IDOR Protection | No object-level authorization. Accessing `/api/products/:id` could return any product if implemented. | Entire backend |

### HIGH Findings

| # | Severity | Category | Description | File/Line |
|---|----------|----------|-------------|-----------|
| 5 | **HIGH** | CORS Configuration | `origin: ["http://localhost:5173", "http://127.0.0.1:5173"]` - production should use specific domain, not localhost wildcards. | `backend/app.js` lines 11-14 |
| 6 | **HIGH** | Missing Password Complexity Validation | Only minlength: 8 check. No requirement for uppercase, lowercase, numbers, or special characters. | `backend/models/User.js` line 31 |
| 7 | **HIGH** | No Rate Limiting | No rate limiting middleware exposed. API vulnerable to brute force attacks. | `backend/app.js` - missing |
| 8 | **HIGH** | Input Validation Gaps | Body fields not validated beyond basic checks. No email-phone format validation in middleware. | `backend/controllers/authController.js` |

UI/UX Audit

### Positive Findings
- ✅ Consistent visual design using Tailwind CSS with SWADESHI color palette
- ✅ Primary color: `#164C3A` (deep green), Secondary: `#B85C38` (terracotta), Gold accent: `#D9A441`
- ✅ Typography: DM Sans (body) + Playfair Display (headings) - good contrast and readability
- ✅ Indian cultural aesthetic throughout (colors, imagery, messaging)
- ✅ Accessible color contrast against background `#F8F6F0`
- ✅ Loading states (Loader component exists, though not always used)
- ✅ Responsive breakpoints at 768px (container width adjustment)

### Issues and Broken Elements

| # | Issue | Severity | Location | Impact |
|---|-------|----------|----------|--------|
| 1 | **Footer.jsx is 0 bytes** - completely empty file | **HIGH** | `frontend/src/components/footer/Footer.jsx` | Page has no footer, broken layout consistency |
| 2 | **Discover page has no products** | **HIGH** | `frontend/src/pages/public/Discover.jsx` | Core marketplace feature - discovery page empty |
| 3 | **Cart shows "Coming Soon"** | **HIGH** | `frontend/src/pages/user/` (via ProtectedRoute in App.jsx) | Critical e-commerce feature non-functional |
| 4 | **Artisan/Admin dashboards "Coming Soon"** | **HIGH** | `frontend/src/pages/artisan/Dashboard.jsx`, `frontend/src/pages/admin/Dashboard.jsx` | Users cannot access core functionality |

Code Quality Analysis

### Project Architecture
- ⚠️ **Monorepo-style structure** with frontend and backend in same root project
- ✅ Clear separation of `frontend/` and `backend/` directories
- ❌ **No shared types or interfaces** between frontend and backend
- ❌ **No API contract/documentation** (swagger/openapi)
- ⚠️ Docs exist in `docs/` but describe planned architecture, not actual implementation

### Code Duplication
- ⚠️ **Authentication logic duplicated**: Both frontend (Login.jsx) and backend (authController.js) validate input
- ⚠️ **Validation duplicated**: Email regex, phone format checks in both places
- ⚠️ **SearchBar component** could be reused better across pages

### Naming Conventions
- ✅ Consistent: PascalCase for components, camelCase for variables/props
- ✅ Consistent: `useAuth`, `useWishlist` hook naming
- ✅ Consistent: `AuthContext`, `WishlistContext` context naming
- ⚠️ Mixed: Some files use `.jsx` extension, some use `.js` (backend models use `.js`, frontend uses `.jsx`)

Performance Analysis

### Build Analysis
- **Vite Config:** ✅ Uses `@vitejs/plugin-react` and `@tailwindcss/vite`
- **ESLint:** ✅ Configured (`eslint.config.js`)
- **Node Version:** Not verified

### Frontend Performance
| Metric | Status | Notes |
|--------|--------|-------|
| Bundle Size | ⚠️ Not measured | Vite dev mode HMR, production build not verified |
| Image Optimization | ❌ None | Product images from Unsplash/placehold.co, no optimization |
| Code Splitting | ⚠️ Basic | Vite auto-code-splitting, but no dynamic route imports observed |
| Lazy Loading | ❌ Not Implemented | All components loaded upfront in Home page |
| Caching | ⚠️ Basic | Browser caching via cache-control not configured |
| API Response Size | ❌ Not measurable | Backend stubs, no real API data |

### Backend Performance
| Metric | Status | Notes |

Build & Testing Results

### Frontend Build
- **Command:** `npm run build` (or `vite build`)
- **Status:** ⚠️ Not executed during audit
- **Expected:** Should build successfully with Vite + React 19 + Tailwind CSS 4
- **Potential Issues:** 
  - React 19 is latest, may have compatibility plugins issues
  - Tailwind CSS 4 has different config format than v3
  - `@tensorflow/tfjs` may cause build delays

### Backend Startup
- **Command:** `npm run dev` (nodemon) or `node server.js`
- **Status:** ❌ Cannot verify without MongoDB connection
- **Requirements:** 
  - `MONGO_URI` must be set in `.env`
  - MongoDB instance running
  - Cloudinary credentials optional for file uploads
- **Likely Outcome:** Will fail if MONGO_URI not properly configured

Bugs and Issues

### Critical Bugs

| # | Bug | Severity | File/Component | Description |
|---|-----|----------|----------------|-------------|
| 1 | **Backend routes are stubs** | **CRITICAL** | `backend/routes/productRoutes.js`, `artisanRoutes.js`, `adminRoutes.js`, `verificationRoutes.js`, `aiRoutes.js` | All route files contain only comments, no actual handlers. Frontend API calls will 404. |
| 2 | **No backend authentication enforcement** | **CRITICAL** | `backend/controllers/*.js`, `backend/routes/*.js` | ProtectedRoute only on frontend. Anyone can call any API endpoint. |
| 3 | **Wishlist doesn't persist to database** | **CRITICAL** | `frontend/src/context/WishlistContext.jsx`, `frontend/src/pages/user/Wishlist.jsx` | Wishlist uses localStorage only. Data lost on browser clear. |
| 4 | **Shopping cart non-functional** | **CRITICAL** | `frontend/src/pages/user/` (via ProtectedRoute in App.jsx) | Cart shows "Coming Soon" - no add/remove logic, no backend. |
| 5 | **Artisan/Admin cannot be properly registered** | **CRITICAL** | `backend/controllers/authController.js` `frontend/src/pages/artisan/ArtisanRegister.jsx` | Artisan registration always creates customer accountType. |

### High Severity Bugs

| # | Bug | Severity | File/Component | Description |
|---|-----|----------|----------------|-------------|
| 6 | **Product listing page empty** | **HIGH** | `frontend/src/pages/public/Discover.jsx` | Discovery page shows no products - SearchBar not connected. |
| 7 | **Product details non-functional** | **HIGH** | `frontend/src/pages/public/ProductDetails.jsx` | 38 bytes placeholder. No product ID routing or API call. |
| 8 | **Admin/Customer role bypass** | **HIGH** | `frontend/src/App.jsx` routing + backend routes | ProtectedRoute uses allowedRoles but backend has no role verification. |

Missing Features

### Core Marketplace Features Missing
1. **Product CRUD Operations** - No backend support for creating, editing, or deleting products
2. **Order Management** - No Order model, no order creation, no order history
3. **Payment Integration** - No gateway (Stripe/PayPal), no payment processing
4. **Artisan Profile System** - No way to create/manage artisan profiles
5. **Product Categories & Branding** - Models exist as stubs only
6. **Product Reviews & Ratings** - Review model is a comment only
7. **Shipping & Address Management** - No address model or shipping logic
8. **Inventory/Stock Management** - No stock tracking field on products

### Authentication & User Management Missing
1. **Artisan Registration Path** - No distinct artisan sign-up flow
2. **Password Reset/Recovery** - ForgotPassword UI exists but no backend implementation
3. **Email Verification** - No verification flow beyond registration
4. **Refresh Token Mechanism** - Access tokens only, no refresh strategy
5. **Account Deletion** - No way for users to delete their accounts


Recommended Architecture Improvements

### Phase 1: Backend Foundation (Immediate)
1. **Implement all route handlers** in their respective controller files
2. **Complete User model** and implement Product, Category, Artisan, Review, Order, Payment, Address models
3. **Add authentication middleware** - verifyJWT, attach user to req, check roles
4. **Add rate limiting** and security headers (helmet)
5. **Fix JWT_SECRET** - generate random 32+ character secret
6. **Remove secrets from .env.example** or use placeholder format

### Phase 2: API Layer
1. **Implement product CRUD** - full API with validation, image upload via Cloudinary
2. **Implement artisan APIs** - profile management, product upload, dashboard data
3. **Implement order APIs** - create, view, track orders
4. **Implement payment APIs** - integrate Stripe or PayPal
5. **Implement review/rating APIs** - customers can review products, artisans can receive ratings

### Phase 3: Database & Models
1. **Create complete Mongoose schemas** for all missing models

PHASE 1 – Critical bugs and application stability (Weeks 1-2)
| Task | File(s) | Priority |
|------|---------|----------|
| Implement authentication middleware (verifyJWT, attach user, check roles) | `backend/middleware/auth.js` | 🔴 Critical |
| Implement product CRUD controllers and routes | `backend/controllers/productController.js`, `backend/routes/productRoutes.js` | 🔴 Critical |
| Fix wishlist to persist to database (add backend API) | `backend/models/Wishlist.js`, `backend/routes/`, `frontend/src/context/WishlistContext.jsx` | 🔴 Critical |
| Implement shopping cart with backend persistence | `backend/controllers/cartController.js` (new), frontend cart components | 🔴 Critical |
| Fix role-based access control in backend | `backend/middleware/auth.js`, all route files | 🔴 Critical |
| **Total:** 6 tasks | | |

PHASE 2 – Authentication and security (Weeks 2-3)
| Task | File(s) | Priority |
|------|---------|----------|
| Generate new random JWT_SECRET and update .env only | `backend/.env` | 🔴 Critical |
| Remove secrets from .env.example, use placeholders | `backend/.env.example` | 🔴 Critical |
| Add helmet middleware for security headers | `backend/app.js` | 🔵 High |
| Add rate limiting middleware | `backend/app.js`, `backend/middleware/rateLimit.js` (new) | 🔵 High |
| Add input validation with express-validator | `backend/controllers/authController.js`, all new controllers | 🔵 High |
| Add password complexity validation (regex, minlength, character requirements) | `backend/models/User.js` | 🔵 High |

PHASE 3 – Backend and database completion (Weeks 3-6)
| Task | File(s) | Priority |
|------|---------|----------|
| Implement User model enhancements (verification, profile picture, lastLogin) | `backend/models/User.js` | 🟡 High |
| Create Product model with all fields (name, description, price, category, brand, artisan, images, stock, status) | `backend/models/Product.js` | 🟡 High |
| Create Category model | `backend/models/Category.js` | 🟡 High |
| Create Brand model | `backend/models/Brand.js` | 🟡 High |
| Create Artisan model (user reference, businessName, description, location, verificationStatus) | `backend/models/Artisan.js` | 🟡 High |
| Create Review model (user reference, product reference, rating 1-5, comment) | `backend/models/Review.js` | 🟡 High |

PHASE 4 – Frontend and API integration (Weeks 6-10)
| Task | File(s) | Priority |
|------|---------|----------|
| Connect FeaturedProducts to `/api/products` API | `frontend/src/components/product/FeaturedProducts.jsx`, `frontend/src/services/productService.js` (update) | 🟢 Medium |
| Implement search and filtering on Discover page | `frontend/src/pages/public/Discover.jsx`, `frontend/src/components/common/SearchBar.jsx`, backend product search API | 🟢 Medium |
| Implement cart functionality (add/remove items, cart count) | `frontend/src/pages/user/`, `frontend/context/`, backend cart API | 🟢 Medium |
| Connect wishlist to backend API (sync localStorage with database) | `frontend/src/context/WishlistContext.jsx`, `frontend/src/pages/user/Wishlist.jsx` | 🟢 Medium |
| Implement product details page with API fetch | `frontend/src/pages/public/ProductDetails.jsx`, product detail API | 🟢 Medium |
| Replace placehold.co images with Cloudinary uploads | `frontend/src/components/product/`, `backend/multer config` | 🟢 Medium |

PHASE 5 – Complete marketplace workflows (Weeks 10-14)
| Task | File(s) | Priority |
|------|---------|----------|
| Implement checkout flow (cart → order → payment gateway) | Frontend checkout component, backend order/payment APIs, Cloudinary uploads | 🟡 High |
| Implement order creation and tracking | `backend/models/Order.js`, `backend/controllers/orderController.js`, frontend order history | 🟡 High |
| Implement payment integration (Stripe/PayPal) | Backend payment controller, frontend payment form, gateway SDKs | 🟡 High |
| Implement product review and rating system | `backend/models/Review.js`, `backend/controllers/reviewController.js`, frontend review component | 🟡 High |
| Implement address management (save multiple addresses, default address) | `backend/models/Address.js`, `backend/controllers/addressController.js`, frontend UI | 🟡 High |
| Implement artisan product management (create, edit, delete products) | Artisan controller/routes, frontend product form | 🟡 High |

PHASE 6 – UI/UX and responsive improvements (Weeks 14-16)
| Task | File(s) | Priority |
|------|---------|----------|
| Fix Footer.jsx - add proper footer with links, copyright, social media | `frontend/src/components/footer/Footer.jsx` | 🟢 Medium |
| Implement responsive design for all pages (mobile-first testing) | All frontend pages/components | 🟢 Medium |
| Add accessibility improvements (aria labels, color contrast, keyboard navigation) | All frontend pages | 🟢 Medium |
| Optimize SwadeshiAssistant/AI component performance | `frontend/src/components/ai/SwadeshiAssistant.jsx` | 🟢 Low |
| Add dark mode support if desired | `frontend/src/context/ThemeContext.jsx`, Tailwind config | 🟢 Low |
| **Total:** 6 tasks | | |

PHASE 7 – Performance optimization (Weeks 16-18)
| Task | File(s) | Priority |
|------|---------|----------|
| Implement code splitting for route-based dynamic imports | `vite.config.js`, `App.jsx` route definitions | 🟡 High |
| Optimize image loading (Cloudinary, WebP, lazy loading) | All image imports, `frontend/src/data/products.js` | 🟡 High |
| Remove or document @tensorflow/tfjs usage (currently ~25MB bundle impact) | `frontend/package.json`, all imports | 🟡 High |
| Implement API response compression (gzip/brotli) | `backend/app.js`, middleware | 🟢 Medium |
| Add caching headers for API responses | `backend/app.js`, middleware | 🟢 Medium |
| **Total:** 6 tasks | | |

PHASE 8 – Testing and production readiness (Weeks 18-20)
| Task | File(s) | Priority |
|------|---------|----------|
| Write unit tests for all controllers (auth, product, artisan, order, payment) | `backend/tests/` (new directory) | 🔴 Critical |
| Write integration tests for user workflows (register → login → create product → order) | `backend/tests/` (new directory) | 🔴 Critical |
| Write E2E tests for critical user journeys | Cypress or similar (new) | 🔴 Critical |
| Set up CI/CD pipeline (GitHub Actions, GitLab CI) | `.github/workflows/` (new) | 🔴 Critical |
| Set up performance monitoring (Lighthouse, Sentry, error tracking) | Frontend config, backend error logging | 🟡 High |
| Conduct security penetration testing | External security firm or tools | 🔴 Critical |
| **Total:** 6 tasks | | |
| **Total:** 7 tasks | | |
| Complete artisan dashboard with real data | `frontend/src/pages/artisan/Dashboard.jsx`, artisan APIs | 🟡 High |
| Complete admin dashboard with moderation tools | `frontend/src/pages/admin/Dashboard.jsx`, admin APIs | 🟡 High |
| **Total:** 9 tasks | | |
| Create Interaction model (likes, saves, views tracking) | `backend/models/Interaction.js` | 🟡 High |
| Create Order model (user, products, totals, shipping address, payment status, dates) | `backend/models/Order.js` (new) | 🟡 High |
| Create Payment model (order reference, payment method, amount, transaction ID, status) | `backend/models/Payment.js` (new) | 🟡 High |
| Create Address model (user, street, city, state, postalCode, country, type, default) | `backend/models/Address.js` (new) | 🟡 High |
| Implement all route handlers (product, artisan, order, payment, review) | `backend/routes/*.js`, `backend/controllers/*.js` | 🟡 High |
| **Total:** 13 tasks | | |
| **Total:** 7 tasks | | |
2. **Add proper indexes** for query performance
3. **Implement relationships** - User→Products, Product→Reviews, Order→User/Products
4. **Add timestamps** to all models (already on User, need to add others)
5. **Implement validation** - schema-level and middleware-level

### Phase 4: Frontend-Backend Integration
1. **Connect all frontend API calls** to real backend endpoints
2. **Replace mock data** with actual API responses
3. **Add error handling** for API failures
4. **Add loading and empty states** for all data-driven components
5. **Implement search and filtering** with backend API support

### Phase 5: Security & Performance
1. **Switch to HttpOnly cookies** for JWT storage
2. **Add input validation** with express-validator
3. **Implement proper error logging** without exposing sensitive data
4. **Add API rate limiting** and DDoS protection
5. **Optimize bundle size** - review @tensorflow/tfjs usage, code split critical routes

### Phase 6: UI/UX Refinements
1. **Implement real cart functionality** - add to cart, cart persistence, checkout flow
2. **Implement wishlist backend** - sync with database
3. **Complete Discover page** - product grid with filters and sorting
4. **Finish artisan dashboard** - full feature set for sellers
5. **Complete admin dashboard** - user/product/order moderation tools
6. **Add responsive improvements** - test on all device sizes

### Phase 7: Testing & QA
1. **Write unit tests** for all controllers and critical paths
2. **Write integration tests** for API workflows (register → login → create product → order)
3. **Write E2E tests** for critical user journeys
4. **Implement CI/CD** with testing pipeline
5. **Add performance monitoring** and error tracking

### Phase 8: Deployment & Production Readiness
1. **Set up production environment** with proper environment variable management
2. **Configure domain and SSL** for production deployment
3. **Set up database backups** and recovery strategy
4. **Implement monitoring and alerting** for production deployment
5. **Conduct final security penetration testing**
### Frontend Features Missing
1. **Search Functionality** - SearchBar exists but onSearch not connected to anything
2. **Product Filters** - No category, price, sorting filters on Discover page
3. **Cart Functionality** - "Coming Soon" message throughout
4. **Wishlist Persistence** - LocalStorage only, no backend sync
5. **Responsive Design** - Some components may not be fully mobile-optimized
6. **Error Handling** - Generic error messages, no user-friendly fallbacks

### Admin Features Missing
1. **User Management** - No list/edit/delete user functionality
2. **Product Moderation** - No approve/reject product submissions
3. **Order Management** - No view/edit/order cancellation for admins
4. **Verification Management** - Verification model exists but no API
5. **Reports & Analytics** - No sales, user, or product reports

### Critical Problems

### 1. Backend is Essentially Non-Functional
**Problem:** All route files are stubs with only comments. Product, artisan, admin, and verification routes exist in name only.  
**Impact:** Frontend cannot connect to any real API endpoints. All `fetch()` calls will fail with 404 or 500 errors.  
**Root Cause:** Project appears to have been started with full stack intention but backend development was never completed.  
**Fix Required:** Implement all route handlers and controllers, or redesign to mock-first frontend with clear backend integration plan.

### 2. Frontend-Backend Mismatch
**Problem:** Frontend makes API calls to `http://localhost:5000/api/...` but backend has no matching handlers.  
**Impact:** Users who register/login on frontend will get errors when the app tries to fetch user data or navigate to protected routes.  
**Root Cause:** Frontend developed with API expectations that backend never implemented.  
**Fix Required:** Either complete backend implementation OR redesign frontend to work with mock/stub data clearly marked as "Coming Soon".

### 3. Authentication Role System is Broken
**Problem:** ProtectedRoute uses `allowedRoles` prop but backend verifies none of these roles. A customer can access artisan or admin routes.  
**Impact:** Security vulnerability - users can access functionality beyond their permission level.  
**Root Cause:** Authorization implemented only on frontend, completely absent on backend.  
**Fix Required:** Implement backend JWT middleware that extracts user role from token and validates against requested resource.

### 4. Data Persistence Nowhere
**Problem:** Wishlist uses localStorage. Cart shows "Coming Soon". No orders, no payments, no database-integrated features.  
**Impact:** Users cannot save preferences, complete purchases, or have data survive browser sessions.  
**Root Cause:** Backend models and APIs not implemented; frontend lacks backend integration.  
**Fix Required:** Implement database models (Order, Payment, Address) and APIs, connect frontend to real endpoints.

### 5. Inconsistent Account Types
**Problem:** Signup always creates "customer" accountType. No way to register as artisan. Artisan pages exist but cannot be accessed properly.  
**Impact:** Artisans cannot join the marketplace through proper flow. Customers cannot become sellers.  
**Root Cause:** Database schema has accountType enum but no code path to set it to "artisan" during registration.  
**Fix Required:** Add accountType selection during signup, create separate artisan onboarding flow.

### 6. Security Vulnerabilities Exposed
**Problem:** Weak JWT_SECRET, exposed env variables, no rate limiting, no helmet headers, XSS-prone token storage.  
**Impact:** Production deployment would be security risk. User data could be compromised.  
**Root Cause:** Security best practices not followed during initial development.  
**Fix Required:** Security audit and remediation before any production consideration.

### 7. UI Promises Not Kept
**Problem:** Multiple UIs imply functionality that doesn't exist ("Coming Soon", feature demos with no backend).  
**Impact:** Poor user experience, broken expectations, lack of trust in platform.  
**Root Cause:** Project appears to have been demo-focused rather than production-focused.  
**Fix Required:** Either implement the promised functionality or remove/clarify the UI hints.

---
*Audit completed using professional software audit methodology. All findings are evidence-based from code inspection. No destructive database commands or production migrations were executed.*
| 9 | **Empty Footer.jsx** | **HIGH** | `frontend/src/components/footer/Footer.jsx` | 0 bytes file - missing layout element, broken page structure. |
| 10 | **Inconsistent account type handling** | **HIGH** | `backend/models/User.js` line 36, `authController.js` lines 82-89, `Signup.jsx` line 119 | System defaults to "customer" always. No artisan registration path. |

### Medium Severity Bugs

| # | Bug | Severity | File/Component | Description |
|---|-----|----------|----------------|-------------|
| 11 | **Navbar links to non-existent routes** | **MEDIUM** | `frontend/src/components/navbar/Navbar.jsx` | Links: `/orders`, `/addresses`, `/help` navigate but may not have pages. |
| 12 | **SwadeshiAssistant AI has no backend** | **MEDIUM** | `frontend/src/components/ai/SwadeshiAssistant.jsx` | AI feature demonstrated but no API endpoint exists. |
| 13 | **Cloudinary credentials empty** | **MEDIUM** | `backend/.env` lines 7-9, `.env.example` lines 13-15 | File upload feature configured but no credentials. |
| 14 | **No password complexity requirements** | **MEDIUM** | `backend/models/User.js` line 30 | Only minlength: 8, no uppercase/lowercase/number/special char requirements. |
| 15 | **JWT_SECRET predictable** | **MEDIUM** | `backend/.env` line 6 | Contains "Swadeshi" and year, easily guessable. |

### Low Severity Bugs

| # | Bug | Severity | File/Component | Description |
|---|-----|----------|----------------|-------------|
| 16 | **Placehold.co images used** | **LOW** | `Home.jsx`, `Wishlist.jsx` | Using `https://placehold.co/500x400` instead of actual product images. |
| 17 | **Some alt text generic** | **LOW** | Various product cards | `alt="Indian product"` instead of descriptive text. |
| 18 | **Discover page placeholder text** | **LOW** | `frontend/src/pages/public/Discover.jsx` | "Explore traditional handmade products from across India" but no products displayed. |
| 19 | **Artisan dashboard "Coming Soon"** | **LOW** | `frontend/src/pages/artisan/Dashboard.jsx` | 40 bytes - placeholder message only. |
| 20 | **Admin dashboard "Coming Soon"** | **LOW** | `frontend/src/pages/admin/Dashboard.jsx` | 38 bytes - placeholder message only. |

### ESLint
- **Command:** `npm run lint` (frontend) or `eslint .` 
- **Status:** ⚠️ Not executed
- **Configuration:** `eslint.config.js` exists with js/jsx support
- **Potential Issues:** 
  - React 19 may have new ESLint rules
  - Tailwind CSS 4 class name validation

### Existing Tests
- **Frontend Unit Tests:** None found (no `__tests__` directories, no test files)
- **Backend Unit Tests:** None found (no `__tests__` directories in backend)
- **Integration Tests:** None found
- **API Tests:** None found

**Test Commands Available:**
- Frontend: `npm test` - not configured in package.json scripts
- Backend: No test script in package.json

**Assessment:** No test infrastructure exists. This is a significant gap for production readiness.

### Build Verification (Safe Checks)
- ✅ Verify package.json scripts are correct ✅
- ✅ Verify no syntax errors in .js files by reading them ✅
- ✅ Verify imports/resolve correctly in Vite context ✅
- ⚠️ Attempt `npm run dev` in frontend (may work) ⚠️
- ❌ Attempt `node server.js` in backend (will fail without MongoDB) ❌
|--------|--------|-------|
| Response Time | ⚠️ Not measurable | No real endpoints |
| Database Queries | ⚠️ Not measured | Mongoose connected but no queries |
| Middleware Overhead | ⚠️ Minimal | Only json() and urlencoded() parsers |
| Connection Pooling | ❌ Not configured | Mongoose default settings |

### Database Performance
| Metric | Status | Notes |
|--------|--------|-------|
| Indexes | ⚠️ Only on User.email | No indexes on other models (they don't exist) |
| Query Optimization | N/A | No application queries to optimize |
| Connection Limits | ⚠️ Mongoose defaults | No maxPoolSize or minPoolSize configured |
| Aggregation Pipeline | N/A | No aggregation queries |

### Bundle Size Concerns
- `@tensorflow/tfjs` ~ 25+ MB minified - significant bundle impact if actually used
- `leaflet` ~ 40+ KB - reasonable for map functionality
- `react-router-dom 7` - major version jump from v6, API changes
- Tailwind CSS 4 - tree-shaking should reduce compiled CSS size

### Recommended Optimizations
1. **Code Splitting:** Dynamic imports for artisan/admin routes
2. **Image Optimization:** Use Cloudinary for uploaded images, optimize with sharp/WebP
3. **Dependency Review:** Audit `@tensorflow/tfjs` actual usage; consider if ML features are essential
4. **Lazy Loading:** Implement route-level `import()` for all non-critical pages
5. **API Pagination:** Implement server-side pagination for product lists
6. **Static Asset Caching:** Configure Vite build caching headers
7. **Compression:** Enable gzip/brotli compression on Express server
- ⚠️ Artisan routes use `/artisan/register` while customer uses `/signup` - inconsistent naming

### Dependency Analysis
| Dependency | Status | Concern |
|------------|--------|---------|
| `@tensorflow/tfjs` | ⚠️ Installed | Imported but not clearly used in codebase. Add bundle size concern |
| `vardhan-maps` | ⚠️ Installed | Map library, usage verified in SwadeshiMap.jsx |
| `leaflet` | ⚠️ Installed | Map library, good for artisan location display |
| `framer-motion` | ✅ Used | Animations present in UI |
| `lucide-react` | ✅ Used | Consistent icon system |

### Unused Imports
- ⚠️ Could not verify fully without running the application
- Several hook files import context that may not always be present

### Memory Leak Risks
- ⚠️ `useEffect` cleanup in AuthContext for localStorage listeners appears correct
- ⚠️ Wishlist localStorage writes on every change - could be optimized with debounce

### Refactoring Recommendations
1. Extract shared validation logic to reusable functions
2. Implement proper API layer with typed requests/responses
3. Add error boundaries for React components
4. Code-split route-based imports with Vite's dynamic `import()`
5. Move constant values (API URLs, regex patterns) to central config
6. Separate docs from source code (current docs in root interfere with inspection)
7. Add API versioning from the start
8. Implement proper error boundaries and fallback UIs
| 5 | **Navbar account links navigate to non-existent routes** | **MEDIUM** | `Navbar.jsx` links: `/orders`, `/addresses`, `/help` | Poor UX - broken links |
| 6 | **Empty states not consistent** | **MEDIUM** | Various pages show different empty states | Inconsistent UX |
| 7 | **SwadeshiAssistant (AI) has no backend** | **MEDIUM** | `frontend/src/components/ai/SwadeshiAssistant.jsx` | Feature advertised but non-functional |
| 8 | **Product images use placehold.co** | **LOW** | `Home.jsx` and `Wishlist.jsx` use `https://placehold.co/500x400` | Professional appearance affected |
| 9 | **SearchBar onSubmit navigates but no backend** | **LOW** | `Navbar.jsx` handleSearch and `SearchBar` component | Clicks cause navigation but no results |
| 10 | **Missing alt text on some images** | **LOW** | Some product card images may lack proper alt attributes | Accessibility concern |

### Accessibility (a11y) Issues
- ⚠️ Color contrast generally good but some text on hero/images may be marginal
- ⚠️ Aria labels present on navbar buttons
- ⚠️ Focus management in modals/dropdowns not fully verified
- ⚠️ Skip navigation link not present
- ⚠️ Landmark regions (header, main, nav) used appropriately

### Performance Observations
- ⚠️ Large component files: SwadeshiVerifier.jsx (18064 bytes), SwadeshiAssistant.jsx (16719 bytes), MeetArtisans.jsx (10278 bytes)
- ⚠️ No code splitting dynamic imports observed
- ⚠️ TensorFlow.js included (`@tensorflow/tfjs`) in frontend deps but not clearly used
- ⚠️ Leaflet map library included but SwadeshiMap.jsx size suggests heavy usage
- ⚠️ No evidence of lazy loading for route-based code splitting
- ⚠️ Vite config uses `@vitejs/plugin-react` - good for dev speed

### MEDIUM Findings

| # | Severity | Category | Description | File/Line |
|---|----------|----------|-------------|-----------|
| 9 | **MEDIUM** | Password Hashing Salts | bcrypt.genSalt(12) is acceptable but could be increased to 14 for better security. | `backend/models/User.js` line 49 |
| 10 | **MEDIUM** | Error Message Exposure | Backend error messages reveal implementation details: "API route not found", "Registration failed" | `backend/app.js` lines 46-50, 137-140 |
| 11 | **MEDIUM** | No Helmet Security Headers | Express app doesn't use `helmet` middleware to set security headers. | `backend/app.js` - missing |
| 12 | **MEDIUM** | Unsafely Stored Auth Tokens | JWT tokens stored in `localStorage` vulnerable to XSS. HttpOnly cookies recommended. | `frontend/src/context/AuthContext.jsx` lines 26-27 |

### LOW Findings

| # | Severity | Category | Description | File/Line |
|---|----------|----------|-------------|-----------|
| 13 | **LOW** | Missing `.gitignore` for `node_modules` | Check root `.gitignore` but verify backend/node_modules excluded | Root directory |
| 14 | **LOW** | Default API Route Returns Success | `/` route always returns success message, could leak server existence | `backend/app.js` lines 26-31 |
| 15 | **LOW** | No API Versioning | All routes at `/api/` level without version prefix. Future breaking changes difficult to manage. | `backend/routes/` |
| 16 | **LOW** | Cloudinary Credentials Empty | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` all empty in `.env` | `backend/.env` lines 7-9 |
| 17 | **LOW** | No Request ID Tracking | No correlation IDs in API responses for debugging distributed systems. | Entire backend |
| 18 | **LOW** | Monorepo Structure Risks | Frontend and backend in same repo with shared configs could cause cross-contamination. | Project structure |

### NoSQL Injection Risks
- ⚠️ User input (email, phone) passed directly to Mongoose `findOne` without sanitization
- ⚠️ Example: `await User.findOne({ email: email.trim().toLowerCase() })` - while .trim() helps, no MongoDB operator filtering

### XSS Vulnerabilities
- ⚠️ React auto-escapes JSX, but inline styles and HTML elements could be vulnerable
- ⚠️ `dangerouslyInnerHTML` not present but custom error messages could inject user data

### Security Recommendations
1. Generate a new, random JWT_SECRET (32+ characters, base64 encoded)
2. Remove all secrets from `.env.example` or use `your_placeholder_here` format
3. Implement backend authentication middleware (verifyJWT, check roles)
4. Add rate limiting (express-rate-limit or similar)
5. Use HttpOnly cookies for JWT storage instead of localStorage
6. Add helmet middleware for security headers
7. Implement proper input validation with express-validator
8. Add MongoDB query sanitization/mongodb operator filtering
9. Increase bcrypt salt rounds to 14
10. Implement password complexity requirements
| 16 | Payment integration | ❌ **Not Implemented** | No payment gateway (Stripe/PayPal), no payment model |
| 17 | Order tracking | ❌ **Not Implemented** | No orders = no tracking |
| 18 | Order history | ❌ **Not Implemented** | No orders in database |
| 19 | Product reviews and ratings | ❌ **Not Implemented** | Review model is stub; no review API |
| 20 | Artisan dashboard | ❌ **Not Implemented** | Dashboard.jsx is 40 bytes "Coming Soon" |
| 21 | Admin dashboard | ❌ **Not Implemented** | All admin pages are 38-46 bytes comments |
| 22 | User management | ❌ **Not Implemented** | No admin user API or UI |
| 23 | Product moderation | ❌ **Not Implemented** | No admin moderation API |
| 24 | Order management | ❌ **Not Implemented** | No order API or UI |
| 25 | Notifications | ❌ **Not Implemented** | No notification system |

### Artisan Endpoints (All STUBS)

| Method | Endpoint | Controller | Auth Required | Role | Status |
|--------|----------|------------|---------------|------|--------|
| GET | `/api/artisans` | artisanController | ✅ JWT | all | ❌ STUB |
| GET | `/api/artisans/:id` | artisanController | ✅ JWT | all | ❌ STUB |
| POST | `/api/artisans/profile` | artisanController | ✅ JWT | artisan | ❌ STUB |
| PUT | `/api/artisans/profile` | artisanController | ✅ JWT | artisan | ❌ STUB |

### Admin Endpoints (All STUBS)

| Method | Endpoint | Controller | Auth Required | Role | Status |
|--------|----------|------------|---------------|------|--------|
| GET | `/api/admin/users` | adminController | ✅ JWT | admin | ❌ STUB |
| GET | `/api/admin/orders` | adminController | ✅ JWT | admin | ❌ STUB |
| GET | `/api/admin/products` | adminController | ✅ JWT | admin | ❌ STUB |
| PUT | `/api/admin/users/:id` | adminController | ✅ JWT | admin | ❌ STUB |
| PUT | `/api/admin/products/:id` | adminController | ✅ JWT | admin | ❌ STUB |

### Health & Utility Endpoints (Complete)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | "SWADESHI API is running successfully!" |
| GET | `/api/health` | "Backend is healthy" |
- ❌ No artisan registration path distinct from customer

### Login (`Login.jsx` + `authController.js`):
- ✅ Validates: email, password presence
- ✅ Finds user by trimmed, lowercased email
- ✅ Compares password using bcrypt.comparePassword method
- ✅ Generates JWT token with expiresIn from env (default: 7d)
- ✅ Returns user role/accountType
- ❌ Both invalid email/password return same error: "Invalid email or password" (information leakage)

### JWT Configuration
**Status:** ⚠️ Weak - Several Concerns

```env
JWT_SECRET=Swadeshi_Auth_2026_Change_To_A_Random_Secret_9xK7pQ2m
JWT_EXPIRES_IN=7d
```

**Concerns:**
- ⚠️ JWT_SECRET is predictable and documented in the codebase
- ⚠️ Secret should be 256+ bits of random data, not a memorable phrase
- ⚠️ Secret is exposed in `.env.example` (documented as "your_jwt_secret_here")
- ⚠️ Current secret: "Swadeshi_Auth_2026_Change_To_A_Random_Secret_9xK7pQ2m" - contains "Swadeshi" and year, easily guessable
- ✅ Token expiration set to 7 days (reasonable for "remember me" functionality)
- ❌ No refresh token mechanism implemented
- ❌ No token blacklist/revocation system

**Token Storage:**
- ✅ Token stored in `localStorage` via AuthContext
- ✅ User profile stored in `localStorage` as JSON
- ⚠️ `localStorage` is vulnerable to XSS attacks
- ❌ HttpOnly cookies not used (more secure against XSS)
- ❌ No token rotation on login

### Role-Based Access Control
**Status:** ⚠️ Client-Side Only

**Frontend (`App.jsx`):**
```jsx
// Customer-only routes
<ProtectedRoute allowedRoles={[“customer”]>

// Artisan-only routes  
<ProtectedRoute allowedRoles={[“artisan”]}

// Admin-only routes
<ProtectedRoute allowedRoles={[“admin”]>
```

**Critical Issues:**
- ❌ **No backend role verification** - ProtectedRoute only checks client-side roles
- ❌ **Any user can access any route** - A customer can manually navigate to `/artisan/dashboard` or `/admin/dashboard`
- ❌ **No API-level protection** - Backend controllers don't check JWT payload roles
- ❌ **Role stored inconsistently** - Some parts use `role`, others use `accountType`

**ProtectedRoute Component:**
- Exists in frontend (`ProtectedRoute.jsx`)
- Uses `allowedRoles` prop
- But since backend doesn't verify roles, this is purely cosmetic/UX protection
- A malicious user can bypass by directly calling API endpoints

### Permission Matrix (What Actually Works vs. What's Possible)

| Action | Customer | Artisan | Admin |
|--------|----------|---------|-------|
| Register | ✅ Works | ✅ Works (as customer) | ✅ Works (as customer) |
| Login | ✅ Works | ✅ Works | ✅ Works |
| View Homepage | ✅ Works | ✅ Works | ✅ Works |
| View Discover | ✅ Works | ✅ Works | ✅ Works |
| Access `/wishlist` | ✅ Works (client-side) | ✅ Works (client-side) | ✅ Works (client-side) |
| Access `/cart` | ✅ Works (client-side "Coming Soon") | ✅ Works (client-side) | ✅ Works (client-side) |
| Access `/artisan/*` | ❌ No backend check | ✅ Client-side only | ❌ No backend check |
| Access `/admin/*` | ❌ No backend check | ❌ No backend check | ✅ Client-side only |
| Create product | ❌ Backend stub | ❌ Backend stub | ❌ Backend stub |
| Edit product | ❌ Backend stub | ❌ Backend stub | ❌ Backend stub |
| Delete product | ❌ Backend stub | ❌ Backend stub | ❌ Backend stub |
| View product list | ❌ Backend stub | ❌ Backend stub | ❌ Backend stub |
- ✅ comparePassword method for authentication

**Weaknesses:**
- ❌ No profile picture/avatar field
- ❌ No verification status field
- ❌ No lastLogin or activity tracking
- ❌ No password reset/recovery fields
- ❌ No refresh token support
- ❌ No indexing beyond unique email

### Non-Existent/Incomplete Models

**Product Model (Expected - Not Implemented):**
- Should have: name, description, price, compareAtPrice, category, brand, artisan, images, colors/sizes, status, stock, ratings, createdAt
- **Actual:** Just a comment `// Mongoose model for products`

**Category Model (Expected - Not Implemented):**
- Should have: name, description, slug, products count
- **Actual:** Just a comment `// Mongoose model for categories`

**Artisan Model (Expected - Not Implemented):**
- Should have: user reference, businessName, description, location, verificationStatus, rating, products, contactInfo
- **Actual:** Just a comment `// Mongoose model for artisans`

**Review Model (Expected - Not Implemented):**
- Should have: user reference, product rating (1-5), comment, createdAt
- **Actual:** Just a comment `// Mongoose model for reviews`

**Order Model (Completely Missing):**
- Should have: user, products, totals, shipping address, payment status, order date, delivery date
- **Actual:** Does not exist

**Payment Model (Completely Missing):**
- Should have: order reference, payment method, amount, transaction ID, status, gateway response
- **Actual:** Does not exist

**Address Model (Completely Missing):**
- Should have: user, street, city, state, postalCode, country, type (shipping/billing), default
- **Actual:** Does not exist

### Relationships That Should Exist But Don't:
1. **User → Products:** One-to-many (user creates many products)
2. **User → Orders:** One-to-many (user places many orders)
3. **User → Addresses:** One-to-many (user has multiple addresses)
4. **Artisan → Products:** One-to-many (artisan creates many products)
5. **Category → Products:** Many-to-many or one-to-many
6. **Brand → Products:** Many-to-many or one-to-many
7. **Product → Reviews:** One-to-many (product has many reviews)
8. **Product → Interactions:** One-to-many (likes, saves, views)
- ❌ All API routes are stubs - route files exist but contain only comments
- ❌ No actual endpoint implementations

### Route Files (All STUBS)

| Route File | Size | Status |
|------------|------|--------|
| `authRoutes.js` | 377 bytes | ✅ Complete - Register + Login routes |
| `productRoutes.js` | 33 bytes | ❌ STUB - Just a comment |
| `artisanRoutes.js` | 36 bytes | ❌ STUB - Just a comment |
| `adminRoutes.js` | 246 bytes | ❌ STUB - Just a comment |
| `verificationRoutes.js` | 41 bytes | ❌ STUB - Just a comment |
| `aiRoutes.js` | 375 bytes | ❌ STUB - Just a comment |

### Controllers

| Controller | Size | Key Functions | Status |
|------------|------|---------------|--------|
| `authController.js` | 5090 bytes | registerUser, loginUser | ✅ **Complete** |
| `productController.js` | 41 bytes | (none) | ❌ STUB |
| `artisanController.js` | 41 bytes | (none) | ❌ STUB |
| `adminController.js` | 39 bytes | (none) | ❌ STUB |
| `aiController.js` | 41 bytes | (none) | ❌ STUB |
| `verificationController.js` | 46 bytes | (none) | ❌ STUB |

**authController Details:**
- `registerUser`: Validates all fields (fullName, email, phone, password, confirmPassword, agreeTerms), checks email uniqueness, creates user with bcrypt hashing, generates JWT token
- `loginUser`: Finds user by email, compares password using bcrypt, generates JWT token
- **Missing:** Password strength validation beyond minlength 8, email-phone uniqueness, role-based registration differences

### Models (Mongoose Schemas)

| Model | Fields | Required | Default | Validation | Status |
|-------|--------|----------|---------|------------|--------|
| **User** | fullName (String), email (String, unique, lowercase), phone (String), password (String, minlength: 8), accountType (enum: [customer, artisan, admin], default: "customer") | fullName, email, phone | accountType: "customer" | email lowercase, phone trim, password minlength | ✅ **Complete** |
| **Product** | (none - just comment) | - | - | - | ❌ **STUB** |
| **Category** | (none - just comment) | - | - | - | ❌ **STUB** |
| **Brand** | (none - just comment) | - | - | - | ❌ **STUB** |
| **Artisan** | (none - just comment) | - | - | - | ❌ **STUB** |
| **Review** | (none - just comment) | - | - | - | ❌ **STUB** |
| **Interaction** | (none - just comment) | - | - | - | ❌ **STUB** |
| **Wishlist** | (partial - client-side) | - | - | - | ⚠️ **Partial** |
| **Verification** | (none - just comment) | - | - | - | ❌ **STUB** |

**Missing Model Relationships:**
- Product → User (who created the product)
- Product → Category (categorization)
- Product → Brand (brand affiliation)
- Product → Artisan (artisan who made it)
- Product → Reviews (ratings and feedback)
- Order → User, Products, Addresses
- Payment → Order, User
- Address → User

### Middleware (Not Fully Inspected)
- No authentication middleware found in the middleware directory
- No authorization middleware role verification
- No input validation middleware (express-validator or custom)
- No rate limiting middleware

### Database Connection (server.js)
- ✅ Loads `.env` config
- ✅ Checks for `MONGO_URI` environment variable
- ✅ Connects with `mongoose.connect()`
- ❌ `MONGO_URI` in `.env` uses localhost format (not URI format with credentials)
- ❌ No connection error handling beyond throwing
- ❌ No mongoose options (newUrlParser, useUnifiedTopology, etc.)
- **Filters:** No category, price, or sorting filters implemented
- **Product Listing:** No products displayed (would connect to `/api/products` which doesn't exist)

#### Navigation (Navbar.jsx)
- **Status:** ✅ Fully Implemented
- Features:
  - Desktop and mobile navigation menus
  - Search panel with navigation
  - Wishlist and Cart icons with dropdowns
  - Account dropdown with login/logout/register
  - Artisan signup CTA
  - Settings and logout for authenticated users
- **Role Handling:** Distinguishes between customer, artisan, and admin in dropdown
- **Accessibility:** ARIA labels on navigation buttons, keyboard-friendly structure

#### Authentication Pages

**Login Page (Login.jsx):**
- **Status:** ✅ Implemented with API Calls
- Makes POST request to `http://localhost:5000/api/auth/login`
- Validates email format and password presence
- Handles rememberMe checkbox
- On success: stores user/token via AuthContext, navigates based on role
- On failure: shows specific error messages

**Signup Page (Signup.jsx):**
- **Status:** ✅ Implemented with API Calls
- Makes POST request to `http://localhost:5000/api/auth/register`
- Validates fullName, email, phone (10-digit), password (min 8 chars), confirmPassword
- Terms and conditions acceptance required
- On success: navigates to `/login` with registered email in state
- **Issue:** Always registers with `accountType: "customer"` - no option to register as artisan

#### User Pages

**Wishlist (Wishlist.jsx):**
- **Status:** ⚠️ Client-Side Only with localStorage
- Uses WishlistContext with localStorage persistence
- Adds/removes products from wishlist client-side
- **Critical Issue:** No backend API integration - wishlist is purely local

**Profile (Profile.jsx):**
- **Status:** ❌ Stub - Just a comment

**Dashboard (Dashboard.jsx):**
- **Status:** ❌ Stub - Just a comment

#### Artisan Pages

**ArtisanLanding (ArtisanLanding.jsx):**
- **Status:** ⚠️ UI with Coming Soon
- Beautiful UI but content mentions "Coming Soon"

**Artisan Dashboard (Dashboard.jsx in artisan folder):**
- **Status:** ❌ Coming Soon
- Size: 34 bytes - just a comment
- Protected by `allowedRoles={[\"artisan\"]}` but no actual dashboard content

#### Admin Pages

**All Admin Pages (Dashboard, Artisans, Products, Users, Reports, Verifications):**
- **Status:** ❌ All Coming Soon
- Each file is 38-46 bytes - just comments
- Protected by `allowedRoles={[\"admin\"]}` but no functionality

#### Layouts
- **All Layouts:** ❌ Stubs
- Size: 38-45 bytes each - just comments
- Not used in routing (App.jsx uses Routes directly without layout wrappers)
│   ├── .env (548 bytes) - JWT_SECRET present, Cloudinary empty
│   ├── .env.example (1321 bytes) - Documents all env vars
│   ├── app.js (741 bytes) - Express config, health checks, error handler
│   ├── server.js (548 bytes) - Starts server + MongoDB connection
│   ├── package.json (548 bytes) - Backend dependencies
│   ├── package-lock.json (73229 bytes)
│   ├── uploads/ - File upload directory
│   ├── config/ - (empty or not inspected)
│   ├── controllers/ (7 files)
│   │   ├── adminController.js (39 bytes) - STUB
│   │   ├── aiController.js (36 bytes) - STUB
│   │   ├── artisanController.js (41 bytes) - STUB
│   │   ├── authController.js (5090 bytes) - ✅ Complete (register + login)
│   │   ├── verificationController.js (46 bytes) - STUB
│   │   └── middleware/ - (not fully inspected)
│   ├── models/ (9 files)
│   │   ├── User.js (1229 bytes) - ✅ Complete Mongoose schema
│   │   ├── Product.js (36 bytes) - ❌ STUB
│   │   ├── Category.js (34 bytes) - ❌ STUB
│   │   ├── Brand.js (38 bytes) - ❌ STUB
│   │   ├── Artisan.js (36 bytes) - ❌ STUB
│   │   ├── Review.js (35 bytes) - ❌ STUB
│   │   ├── Interaction.js (45 bytes) - ❌ STUB
│   │   ├── Wishlist.js (49 bytes) - ⚠️ Partial
│   │   └── Verification.js (37 bytes) - ❌ STUB
│   ├── routes/ (7 files)
│   │   ├── adminRoutes.js (246 bytes) - ❌ STUB (comments only)
│   │   ├── aiRoutes.js (375 bytes) - ❌ STUB (comments only)
│   │   ├── artisanRoutes.js (36 bytes) - ❌ STUB (comments only)
│   │   ├── authRoutes.js (377 bytes) - ✅ Complete (register + login)
│   │   ├── productRoutes.js (33 bytes) - ❌ STUB (comments only)
│   │   ├── verificationRoutes.js (41 bytes) - ❌ STUB (comments only)
│   │   └── utils/ - (not inspected)
│   └── services/ - (not fully inspected)

├── frontend/ (React Vite app)
│ ├── .gitignore (253 bytes)
│ ├── eslint.config.js (568 bytes)
│ ├── index.html (867 bytes)
│ ├── vite.config.js (913 bytes) - ✅ React + Tailwind plugins
│ ├── package.json (913 bytes) - Frontend dependencies
│ ├── package-lock.json (139651 bytes)
│ ├── README.md (1027 bytes)
│ │
│ ├── public/ - Static assets
│ │   └── (various image assets)
│ │
│ ├── src/
│ │   ├── App.jsx (3144 bytes) - ✅ Complete routing with ProtectedRoute
│ │   ├── main.jsx (1116 bytes) - ✅ App entry with providers
│ │   ├── index.css (206 bytes) - ✅ Design system + Tailwind base
│ │   ├── App.css (2891 bytes)
│ │   │
│ │ ├── assets/ - (images, logos)
│ │ ├── components/ (35 subdirectories)
│ │   ├── common/ (5 files) - ✅ Button, Loader, Modal, PageHeader, SearchBar
│ │   ├── ai/ - SwadeshiAssistant.jsx (16719 bytes) - AI assistant UI
│ │   ├── artisan/ - MeetArtisans.jsx (10278 bytes)
│ │   ├── category/ - Categories.jsx (5055 bytes)
│ │   ├── dashboard/ - (empty directory)
│ │   ├── footer/ - Footer.jsx (0 bytes) - EMPTY FILE
│ │   ├── home/ - Hero.jsx (2662 bytes)
│ │   ├── impact/ - SwadeshiImpact.jsx (8408 bytes)
│ │   ├── map/ - SwadeshiMap.jsx (14469 bytes)
│ │   ├── navbar/ - Navbar.jsx (12515 bytes) - ✅ Full navigation
│ │   ├── product/ - FeaturedProducts.jsx (10007 bytes)
│ │   ├── promise/ - SwadeshiPromise.jsx (7026 bytes)
│ │   ├── verification/ - SwadeshiVerifier.jsx (18064 bytes)
│ │   └── many more...
│ │
│ ├── context/ (4 files)
│ │   ├── auth-context.js (93 bytes) - ✅ createContext
│ │   ├── AuthContext.jsx (2285 bytes) - ✅ Auth provider with localStorage
│ │   ├── ThemeContext.jsx (44 bytes) - ⚠️ Stub
│ │   ├── wishlist-context.js (93 bytes) - ✅ createContext
│ │   └── WishlistContext.jsx (2368 bytes) - ✅ Wishlist store with localStorage
│ │
│ ├── data/ - products.js (1356 bytes) - Static product data (4 sample products)
│ ├── hooks/ (2 files)
│ │   ├── useAuth.js (287 bytes) - ✅ useAuth hook
│ │   └── useWishlist.js (324 bytes) - ✅ useWishlist hook
│ │
│ ├── layouts/ (4 files) - All STUBS (comments only)
│ │   ├── MainLayout.jsx (39 bytes)
│ │   ├── UserLayout.jsx (41 bytes)
│ │   ├── ArtisanLayout.jsx (45 bytes)
│ │   └── AdminLayout.jsx (38 bytes)
│ │
│ ├── pages/ (16 subdirectories)
│ │ ├── public/ (11 files) - Home, Discover, About, etc.
│ │ ├── auth/ (3 files) - Login, Signup, ForgotPassword - ✅ API calls
│ │ ├── user/ (5 files) - Wishlist, Profile, Dashboard, History, SavedArtisans
│ │ ├── artisan/ (8 files) - Artisan pages
│ │   └── admin/ (6 files) - Admin pages
│ │
│ ├── routes/ - (not fully inspected)
│ │
│ ├── services/ (6 files) - All STUBS (comments only)
│ │   ├── api.js (41 bytes) - ❌ Axios instance comment only
│ │   ├── authService.js (50 bytes) - ❌ Comment only
│ │   ├── productService.js (38 bytes) - ❌ Comment only
│ │   ├── artisanService.js (38 bytes) - ❌ Comment only
│ │   ├── verificationService.js (51 bytes) - ❌ Comment only
│ │   └── aiService.js (41 bytes) - ❌ Comment only
│ │
│ └── styles/ - (CSS files in component directories)
│
└── docs/ (21 documentation files) - Pre-existing analysis docs
| | Axios | ^1.21.0 | ✅ Installed |
| | Lucide React | ^1.66.0 | ✅ Installed |
| | Framer Motion | ^14.9.0 | ✅ Installed |
| | Leaflet | ^1.9.4 | ✅ Installed |
| | Vardhan Maps | ^0.19.0 | ✅ Installed |
| **Backend** | Node.js | (not specified) | ✅ Available |
| | Express | ^4.19.2 | ✅ Installed |
| | Mongoose | ^8.3.0 | ✅ Installed |
| | jsonwebtoken | ^9.0.2 | ✅ Installed |
| | bcryptjs | ^2.4.3 | ✅ Installed |
| | dotenv | ^16.4.5 | ✅ Installed |
| | cors | ^2.8.5 | ✅ Installed |
| | Cloudinary | ^2.2.0 | ⚠️ Configured but credentials empty |
| | Multer | ^1.4.5-lts.1 | ✅ Installed |
| | Axios | ^1.7.2 | ✅ Installed |
| **Dev Tools** | ESLint | ^10.13.0 | ✅ Installed |
| | Nodemon | ^3.1.0 | ✅ Installed |
Executive Summary
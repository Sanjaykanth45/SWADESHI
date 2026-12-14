### Database
- **Type:** MongoDB (document store)
- **Driver/ODM:** Mongoose 8
- **Connection:** `mongoose.connect(process.env.MONGO_URI)` in `server.js`

---

## 3. Complete Folder Structure

```
SWADESHI/
├── backend/                       # Node.js + Express API
│   ├── app.js                     # Express app setup, middleware, routes, error handler
│   ├── server.js                  # Entry point; connects MongoDB, starts server on PORT
│   ├── package.json
│   ├── package-lock.json
│   ├── routes/                    # Route modules (several are EMPTY STUBS)
│   │   ├── adminRoutes.js         # EMPTY
│   │   ├── aiRoutes.js            # EMPTY
│   │   ├── artisanRoutes.js       # EMPTY
│   │   ├── authRoutes.js          # Implemented (POST /register, POST /login)
│   │   ├── productRoutes.js       # EMPTY
│   │   └── verificationRoutes.js  # EMPTY
│   ├── controllers/               # Controllers (only authController implemented)
│   │   └── authController.js      # registerUser, loginUser (full implementation)
│   ├── services/                  # Business logic (ALL EMPTY STUBS)
│   │   ├── artisanService.js
│   │   ├── productService.js
│   │   └── verificationService.js
│   ├── models/                    # Mongoose models (ALL EMPTY STUBS)
│   │   ├── Artisan.js
│   │   ├── Brand.js
│   │   ├── Category.js
│   │   ├── Interaction.js
│   │   ├── Product.js
│   │   ├── Review.js
│   │   ├── User.js                # FULLY IMPLEMENTED
│   │   ├── Verification.js
│   │   └── Wishlist.js
│   ├── utils/
│   │   ├── apiResponse.js         # EMPTY STUB
│   │   └── generateToken.js       # EMPTY STUB (authController defines its own local one)
│   ├── uploads/                   # (empty at inspection)
│   └── tests/                     # (empty)
│
├── frontend/                      # React + Vite SPA
│   ├── package.json
│   ├── vite.config.js             # plugins: react + @tailwindcss/vite
│   ├── public/                    # static assets (favicon, icons, India_outline.svg)
│   └── src/
│       ├── App.jsx                # Routes definitions (ROUTES) — see APP
│       ├── main.jsx               # entry: BrowserRouter + AuthProvider + WishlistProvider
│       ├── App.css                # (mostly unused demo CSS)
│       ├── index.css              # Tailwind import + design tokens (CSS custom properties)
│       ├── ProtectedRoute.jsx     # route guard by role
│       ├── routes/
│       │   ├── AppRoutes.jsx      # EMPTY STUB (duplicate definitions in App.jsx)
│       │   ├── ProtectedRoute.jsx # exported (duplicate of root ProtectedRoute.jsx)
│       │   └── RoleRoute.jsx      # EMPTY STUB
│       ├── context/
│       │   ├── AuthContext.jsx    # full provider (login/logout/update)
│       │   ├── auth-context.js    # context export (duplicate)
│       │   ├── ThemeContext.jsx   # EMPTY STUB
│       │   └── wishlist-context.js# context export (duplicate)
│       ├── data/
│       │   └── products.js        # static demo product array
│       ├── hooks/
│       │   ├── useAuth.js
│       │   └── useWishlist.js
│       ├── services/
│       │   ├── api.js             # EMPTY STUB
│       │   ├── authService.js     # EMPTY STUB
│       │   ├── artisanService.js  # EMPTY STUB
│       │   ├── productService.js  # EMPTY STUB
│       │   └── verificationService.js  # EMPTY STUB
│       ├── components/            # reusable UI + page sections
│       │   ├── ai/SwadeshiAssistant.jsx
│       │   ├── artisan/MeetArtisans.jsx
│       │   ├── category/Categories.jsx
│       │   ├── common/Button.jsx, Loader.jsx, Modal.jsx, PageHeader.jsx, SearchBar.jsx
│       │   ├── dashboard/ (dir, contents not inspected)
│       │   ├── footer/Footer.jsx
│       │   ├── home/Hero.jsx
│       │   ├── impact/SwadeshiImpact.jsx
│       │   ├── map/SwadeshiMap.jsx
│       │   ├── navbar/Navbar.jsx
│       │   ├── product/FeaturedProducts.jsx
│       │   ├── promise/SwadeshiPromise.jsx
│       │   └── verification/SwadeshiVerifier.jsx
│       ├── layouts/               # (AdminLayout, ArtisanLayout, MainLayout, UserLayout — all EMPTY STUBS)
│       ├── pages/
│       │   ├── admin/             # Artisans, Dashboard, Products, Reports, Users, Verifications — all EMPTY
│       │   ├── artisan/           # ArtisanLanding, ArtisanRegister (2-step), ArtisanLogin, Dashboard, Enquiries, MyProducts, Profile
│       │   ├── auth/              # Login, Signup, ForgotPassword (component files present)
│       │   ├── public/            # Home, ProductDetails, VerifyProduct, About, Contact, Discover, ExploreIndia, MeetTheMaker, Stories, SwadeshiAI
│       │   │   (→ many single-line "comment only" stubs)
│       │   └── user/              # Dashboard, History, Profile, SavedArtisans, Wishlist (Wishlist implemented)
│       └── images/                # hero image.jpg
│
├── docs/                          # Project documentation (5 stub files + this analysis)
│   ├── PROJECT_OVERVIEW.md
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_SCHEMA.md
│   └── AI_ML_DOCUMENTATION.md
│
└── node_modules/ (frontend + backend)
```

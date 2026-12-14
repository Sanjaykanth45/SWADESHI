## Backend Architecture

### Entry Points
- `server.js`: loads `.env`, requires `./app`, connects to MongoDB via `mongoose.connect(process.env.MONGO_URI)`, then starts Express on `process.env.PORT || 5000`.
- `app.js`: configures CORS, JSON/urlencoded body parsers, a root GET `/`, a health check `/api/health`, mounts `/api/auth`, and a catch-all 404 + a global error handler.

### Request Lifecycle
```
Frontend fetch() → Express route → (middleware) → Controller → Service → Model → DB
```

### Routing
- **Confirmed routes:** `POST /api/auth/register`, `POST /api/auth/login` (from `authRoutes.js`).
- **Stub/empty route files:** `adminRoutes.js`, `aiRoutes.js`, `artisanRoutes.js`, `productRoutes.js`, `verificationRoutes.js`. These define no endpoints. The routes exist but have no handlers wired.

### App Middleware Stack
1. `cors` (origin allowlisted to `http://localhost:5173` and `http://127.0.0.1:5173`, `credentials: true`, methods GET/POST/PUT/PATCH/DELETE/OPTIONS, headers Content-Type + Authorization).
2. `express.json()`
3. `express.urlencoded({ extended: true })`
4. Root GET `/`, health check `/api/health`
5. `app.use("/api/auth", authRoutes)`
6. 404 handler
7. Global error handler `=> (err, req, res, next) => {...}`

### Authentication / Authorization on Backend
- JWT `generateToken` (local to `authController`): signs `{ id: userId }` with `process.env.JWT_SECRET`, `expiresIn: process.env.JWT_EXPIRES_IN || "7d"`.
- `User` model has `pre("save")` hook that hashes password with `bcryptjs` (salt rounds 12) before save, and a `comparePassword` instance method.
- **No global auth middleware** exists that protects other routes (there are no other routes to protect).

### Input Validation
- `authController.registerUser` performs inline validation: required fields, email regex, 10-digit phone, password ≥ 8, confirm-password match, `agreeTerms === true`, and accountType ∈ {customer, artisan} (default customer).
- `authController.loginUser` performs minimal validation (email + password present).
- No schema-based validation elsewhere (no Joi/Zod/BCE). No validation on other controllers (none exist).

### Error Handling
- `authController` handles `error.code === 11000` (duplicate key) as 409.
- Global error handler returns `{ success, message }` with `err.status || 500`.
- Controllers do **not** wrap everything in try/catch safely — they rely on async/await with try/catch (acceptable pattern).

## Database Architecture

### Database Type
- **MongoDB** (document database), accessed via **Mongoose 8**.

### Models (confirmed)
| Model file | Schema implemented? | Notes |
|---|---|---|
| `User.js` | ✅ | full schema + `pre("save")` hash + `comparePassword` |
| `Product.js` | ❌ stub | only comment |
| `Artisan.js` | ❌ stub | only comment |
| `Brand.js` | ❌ stub | only comment |
| `Category.js` | ❌ stub | only comment |
| `Review.js` | ❌ stub | only comment |
| `Verification.js` | ❌ stub | only comment |
| `Wishlist.js` | ❌ stub | only comment |
| `Interaction.js` | ❌ stub | only comment |

### User Model (only implemented model)
- `fullName` (String, required, trim)
- `email` (String, required, unique, lowercase, trim)
- `phone` (String, required, trim)
- `password` (String, required, minlength 8)
- `accountType` (String, enum [customer, artisan, admin], default customer)
- `timestamps: true`
- Pre-save: `bcrypt.genSalt(12)` → `bcrypt.hash` on password modification.
- `comparePassword` instance method.

### Relationships
Because all other models are stubs, **no relationships/foreign keys/indexes can be confirmed**. Based on the planned domain:
- `User` ↔ `Product` (one-to-many if an artisan sells products)
- `User` ↔ `Verification` (one-to-one)
- `User` ↔ `Wishlist`, `Review`, `Interaction`
- `Artisan` ↔ `Product`

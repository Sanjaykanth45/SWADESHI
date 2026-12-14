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

---

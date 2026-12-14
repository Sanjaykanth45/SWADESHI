## Database ER Diagram

```mermaid
erDiagram
    User {
        string id PK
        string fullName
        string email UK
        string phone
        string password
        string accountType
        datetime createdAt
        datetime updatedAt
    }
    Product {
        string id PK
        string name
        string description
        string price
        string imageUrl
        string categoryId FK
        string artisanId FK
        datetime createdAt
    }
    Artisan {
        string id PK
        string userId FK
        string businessName
        string address
        string state
        string pincode
        string description
        datetime createdAt
    }
    Category {
        string id PK
        string name
        string slug
        datetime createdAt
    }
    Review {
        string id PK
        string userId FK
        string productId FK
        string rating
        string comment
        datetime createdAt
    }
    Verification {
        string id PK
        string productId FK
        string status
        string evidence
        datetime verifiedAt
    }
    Wishlist {
        string id PK
        string userId FK
        string productId FK
        datetime createdAt
    }
    Interaction {
        string id PK
        string userId FK
        string productId FK
        string type
        datetime createdAt
    }

    User ||--o{ Product : sells
    User ||--o{ Review : writes
    User ||--o{ Wishlist : maintains
    User ||--o{ Interaction : triggers
    Artisan ||--o| Product : owns
    Category ||--o{ Product : classifies
    Product ||--o| Verification : subject of
    Product ||--o{ Review : receives
    Product ||--o{ Wishlist : added to
```

> **Note:** This ER diagram is **inferred from the planned domain** because the non-User models are empty stubs and exist only as code placeholders — the actual collections do not exist in MongoDB yet and no FK/index declarations are defined.

---

## API Documentation

### Confirmed Endpoints (from route files)
| Method | URL | Controller | Description |
|---|---|---|---|
| POST | `/api/auth/register` | `authController.registerUser` | Register a new customer or artisan |
| POST | `/api/auth/login` | `authController.loginUser` | Login and return JWT |

### Responses
**Register** (201)
```json
{
  "success": true,
  "message": "Your Swadeshi account has been created successfully!",
  "token": "jwt...",
  "user": { "id": "...", "fullName": "...", "email": "...", "phone": "...", "accountType": "customer" }
}
```
**Login** (200): same shape as register.
**Errors**: 400 (validation), 401 (invalid credentials), 409 (duplicate email), 500 (server), 404 (unknown route).

### Endpoints NOT yet implemented
- `POST /api/auth/forgot-password`, `PUT /api/auth/reset-password`
- `GET /api/auth/me` (profile fetch)
- Any admin/artisan/product/verification routes: `GET/POST/PUT/DELETE /api/products`, `/api/artisans`, `/api/brands`, `/api/categories`, `/api/reviews`, `/api/verifications`, `/api/interactions`, `/api/wishlists`, `/api/uploads`, `/api/ai/...`
- `adminRoutes.js`, `artisanRoutes.js`, `productRoutes.js`, `verificationRoutes.js`, `aiRoutes.js` are all empty.

### Service layer
- `services/authService.js` **does not exist** in the backend.
- `services/artisanService.js`, `services/productService.js`, `services/verificationService.js` exist but contain only comments (no logic).

---

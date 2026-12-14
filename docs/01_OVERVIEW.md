# Swadeshi — Complete Project Analysis

**Project:** Swadeshi (Indian Handicrafts / Artisan Marketplace)
**Analysis Date:** 2026-11-10
**Frontend:** React 19 + Vite + React Router 7 + Tailwind CSS 4
**Backend:** Node.js + Express 4 + MongoDB (Mongoose 8) + Cloudinary + Multer + JWT + Bcrypt
**Database:** MongoDB (NoSQL document store)

> **Status snapshot:** This is a **frontend-heavy MVP / UI prototype**. The backend Express server is mostly **route stubs and empty controller/service logic**. Only the authentication (register/login) controller is implemented; every other controller, service, and Mongoose model is either a stub or missing. The frontend renders sample/demo data from local arrays and `/discover` is a broken empty component.

---

## 1. Project Overview

**Swadeshi** is a concept marketplace that connects Indian artisans/creators with customers who want to buy authentic, handmade, and locally-made Indian products. The word *Swadeshi* means "of one's own country" and the platform is themed around celebrating Indian craftsmanship, preserving heritage, and supporting local makers.

**Problem it solves:**
- Customers cannot easily find verified, authentic Indian handmade products and the artisans who make them.
- Artisans/businesses lack a centralized storefront to showcase products, tell their story, and reach customers across India.
- Buyers lack reliable information about product origin, authenticity, and the maker behind each item.

**Intended users:**
1. **Customers (end users)** — browse, discover, verify, and collect Indian products; manage a wishlist.
2. **Artisans/Sellers** — register, manage products/store, view enquiries.
3. **Admin** — manage users, artisans, products, verifications, reports, and platform configuration.

---

## 2. Technology Stack

### Frontend
| Category | Technology |
|---|---|
| Framework / Library | React 19 (via `react@^19.3.1`, `react-dom`) |
| Build Tool | Vite 8 (`vite@^8.3.5`) with `@vitejs/plugin-react` |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`) + custom CSS variables design system |
| Routing | React Router DOM 7 (`react-router-dom@^7.18.5`) |
| State Management | React Context API (`AuthContext`, `WishlistContext`) + local state |
| HTTP Client | `fetch` API (axios listed, not used in source) |
| UI/Icons | `lucide-react`, inline SVG |
| Animations | `framer-motion` |
| Maps | `leaflet` + `react-leaflet` (imported in map component) |
| ML/AI | `@tensorflow/tfjs` (dependency only; not wired) |

### Backend
| Category | Technology |
|---|---|
| Runtime / Framework | Node.js + Express 4 (`express@^4.19.2`) |
| Database ORM | Mongoose 8 (`mongoose@^8.3.0`) — MongoDB |
| Authentication | `jsonwebtoken` (`^9.0.2`) + `bcryptjs` (`^2.4.3`) |
| Env config | `dotenv` (`^16.4.5`) |
| CORS | `cors` (`^2.8.5`) |
| File upload | `multer` (`^1.4.5-lts.1`) + Cloudinary (`^2.2.0`) |
| HTTP client | `axios` (`^1.7.2`, unused in source) |

### Database
- **Type:** MongoDB (document store)
- **Driver/ODM:** Mongoose 8
- **Connection:** `mongoose.connect(process.env.MONGO_URI)` in `server.js`

// Main Express application setup with hardened security headers, strict CORS, and /api/v1 REST routes.

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const cookieParser = require("cookie-parser");

const { PUBLIC_UPLOAD_DIR } = require("./config/cloudinary");
const { sanitizeRequest, apiLimiter } = require("./middleware/securityMiddleware");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");
const artisanRoutes = require("./routes/artisanRoutes");
const verificationRoutes = require("./routes/verificationRoutes");
const cartRoutes = require("./routes/cartRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const addressRoutes = require("./routes/addressRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const couponRoutes = require("./routes/couponRoutes");
const bannerRoutes = require("./routes/bannerRoutes");
const enquiryRoutes = require("./routes/enquiryRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const newsletterRoutes = require("./routes/newsletterRoutes");
const aiRoutes = require("./routes/aiRoutes");
const adminRoutes = require("./routes/adminRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const publicRoutes = require("./routes/publicRoutes");

const app = express();

const parseAllowedOrigins = () => {
  const raw = process.env.CORS_ORIGIN;
  if (raw && raw.trim()) {
    return raw
      .split(",")
      .map((o) => o.trim())
      .filter((o) => o && o !== "*");
  }
  if (process.env.NODE_ENV === "production") {
    return [];
  }
  return ["http://localhost:5173", "http://127.0.0.1:5173"];
};

const allowedOrigins = parseAllowedOrigins();

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        imgSrc: [
          "'self'",
          "data:",
          "blob:",
          "https://res.cloudinary.com",
          "https://images.unsplash.com",
          "https://i.pinimg.com",
        ],
        scriptSrc: ["'self'", "https://checkout.razorpay.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        connectSrc: [
          "'self'",
          ...allowedOrigins,
          "https://api.razorpay.com",
          "https://lumberjack.razorpay.com",
        ],
        frameSrc: ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com"],
      },
    },
  })
);

app.use(compression());
app.use(cookieParser());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser server-to-server / supertest requests without Origin header
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsErr = new Error("CORS policy: Origin not allowed.");
      corsErr.statusCode = 403;
      return callback(corsErr);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

// Preserve raw body for Razorpay webhook signature verification before JSON parsing
app.use(
  "/api/v1/payments/razorpay/webhook",
  express.raw({ type: "application/json", limit: "512kb" })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(sanitizeRequest);

// Serve only public media assets (private verification documents live in uploads/private and require auth)
app.use("/uploads/public", express.static(PUBLIC_UPLOAD_DIR));

// Health checks
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "SWADESHI API v1 is running",
    data: { version: "1.0.0" },
  });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is healthy",
    data: { status: "ok", timestamp: new Date().toISOString() },
  });
});

app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend v1 is healthy",
    data: { status: "ok", timestamp: new Date().toISOString() },
  });
});

// Rate-limited API v1 routes
app.use("/api/v1", apiLimiter);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/artisans", artisanRoutes);
app.use("/api/v1/verifications", verificationRoutes);
app.use("/api/v1/cart", cartRoutes);
app.use("/api/v1/wishlist", wishlistRoutes);
app.use("/api/v1/addresses", addressRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/payments", paymentRoutes);
app.use("/api/v1/reviews", reviewRoutes);
app.use("/api/v1/coupons", couponRoutes);
app.use("/api/v1/banners", bannerRoutes);
app.use("/api/v1/enquiries", enquiryRoutes);
app.use("/api/v1/notifications", notificationRoutes);
app.use("/api/v1/newsletter", newsletterRoutes);
app.use("/api/v1/ai", aiRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/uploads", uploadRoutes);
app.use("/api/v1/public", publicRoutes);

// Backward-compatible auth alias
app.use("/api/auth", authRoutes);

// 404 & global error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

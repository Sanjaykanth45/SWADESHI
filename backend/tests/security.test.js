// Comprehensive Backend Security, RBAC, IDOR, Cookie Auth, Upload, and Hardening Tests.

process.env.NODE_ENV = "test";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-only-access-secret-9f2a4c6e8b1d3f5a7c9e0b2d4f6a8c1e";
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || "test-only-refresh-secret-1a3c5e7b9d0f2a4c6e8b0d2f4a6c8e0b";
process.env.CORS_ORIGIN = "http://localhost:5173,http://127.0.0.1:5173";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const request = require("supertest");

const app = require("../app");
const User = require("../models/User");
const Artisan = require("../models/Artisan");
const Category = require("../models/Category");
const Product = require("../models/Product");
const Address = require("../models/Address");
const Order = require("../models/Order");
const { validateSecurityEnv } = require("../utils/generateToken");

const TEST_DB_URI = process.env.TEST_MONGO_URI || "mongodb://localhost:27017/swadeshi_security_test";
const STRONG_PASS = "Swadeshi@Sec1";

const extractCookies = (res) => {
  const raw = res.headers["set-cookie"] || [];
  return raw.map((c) => c.split(";")[0]).join("; ");
};

describe("SWADESHI Phase A Security & Authorization Suite", () => {
  let customerACookies;
  let customerAToken;
  let customerBCookies;
  let customerBToken;
  let artisanACookies;
  let artisanAToken;
  let artisanBCookies;
  let artisanBToken;
  let adminCookies;
  let adminToken;

  let categoryId;
  let artisanAProductId;
  let customerAAddressId;
  let customerAOrderId;
  let verificationId;
  let privateDocFileName;

  before(async () => {
    await mongoose.connect(TEST_DB_URI);
    await mongoose.connection.dropDatabase();

    // Register Customer A
    const cA = await request(app).post("/api/v1/auth/register").send({
      fullName: "Customer Alpha",
      email: "custA@sec.test",
      phone: "9811111111",
      password: STRONG_PASS,
      confirmPassword: STRONG_PASS,
      agreeTerms: true,
    });
    customerAToken = cA.body.token;
    customerACookies = extractCookies(cA);

    // Register Customer B
    const cB = await request(app).post("/api/v1/auth/register").send({
      fullName: "Customer Beta",
      email: "custB@sec.test",
      phone: "9822222222",
      password: STRONG_PASS,
      confirmPassword: STRONG_PASS,
      agreeTerms: true,
    });
    customerBToken = cB.body.token;
    customerBCookies = extractCookies(cB);

    // Register Artisan A
    const aA = await request(app).post("/api/v1/auth/register").send({
      fullName: "Artisan Alpha",
      email: "artA@sec.test",
      phone: "9833333333",
      password: STRONG_PASS,
      confirmPassword: STRONG_PASS,
      accountType: "artisan",
      agreeTerms: true,
      businessName: "Alpha Looms",
      craftSpecialization: "Handloom",
      state: "Tamil Nadu",
      address: "10 Weaver St",
      pincode: "631501",
    });
    artisanAToken = aA.body.token;
    artisanACookies = extractCookies(aA);

    // Register Artisan B
    const aB = await request(app).post("/api/v1/auth/register").send({
      fullName: "Artisan Beta",
      email: "artB@sec.test",
      phone: "9844444444",
      password: STRONG_PASS,
      confirmPassword: STRONG_PASS,
      accountType: "artisan",
      agreeTerms: true,
      businessName: "Beta Pottery",
      craftSpecialization: "Pottery",
      state: "Rajasthan",
      address: "22 Clay Rd",
      pincode: "302001",
    });
    artisanBToken = aB.body.token;
    artisanBCookies = extractCookies(aB);

    // Create Admin directly in DB (never via public registration)
    await User.create({
      fullName: "Platform Admin",
      email: "admin@sec.test",
      phone: "9855555555",
      password: STRONG_PASS,
      accountType: "admin",
      isEmailVerified: true,
    });
    const admLogin = await request(app).post("/api/v1/auth/login").send({
      email: "admin@sec.test",
      password: STRONG_PASS,
    });
    adminToken = admLogin.body.token;
    adminCookies = extractCookies(admLogin);

    // Seed category & Artisan A product
    const catRes = await request(app)
      .post("/api/v1/categories")
      .set("Cookie", adminCookies)
      .send({ name: "Handloom Textiles" });
    categoryId = catRes.body.data._id;

    const prodRes = await request(app)
      .post("/api/v1/products")
      .set("Cookie", artisanACookies)
      .send({
        title: "Alpha Silk Saree",
        description: "Authentic handwoven mulberry silk saree.",
        category: categoryId,
        price: 2500,
        stock: 5,
        originState: "Tamil Nadu",
      });
    artisanAProductId = prodRes.body.data._id;

    await request(app)
      .patch(`/api/v1/admin/products/${artisanAProductId}/moderate`)
      .set("Cookie", adminCookies)
      .send({ status: "approved" });

    // Customer A creates address & order
    const addrRes = await request(app)
      .post("/api/v1/addresses")
      .set("Cookie", customerACookies)
      .send({
        fullName: "Customer Alpha",
        phone: "9811111111",
        line1: "100 Main Road",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600001",
      });
    customerAAddressId = addrRes.body.data._id;

    await request(app)
      .post("/api/v1/cart/items")
      .set("Cookie", customerACookies)
      .send({ productId: artisanAProductId, quantity: 1 });

    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Cookie", customerACookies)
      .send({
        addressId: customerAAddressId,
        shippingMethod: "standard",
        paymentMethod: "cod",
      });
    customerAOrderId = orderRes.body.data._id;
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  describe("1. Authentication & JWT Security", () => {
    it("rejects missing token with 401", async () => {
      const res = await request(app).get("/api/v1/auth/me");
      assert.equal(res.status, 401);
    });

    it("rejects invalid/tampered token with 401", async () => {
      const res = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", "Bearer invalid.jwt.token");
      assert.equal(res.status, 401);
    });

    it("rejects expired token with 401", async () => {
      const expired = jwt.sign(
        { id: new mongoose.Types.ObjectId().toString(), role: "customer", type: "access" },
        process.env.JWT_SECRET,
        { expiresIn: "-10s" }
      );
      const res = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${expired}`);
      assert.equal(res.status, 401);
      assert.match(res.body.message, /expired/i);
    });

    it("authenticates cleanly via HttpOnly cookie without Bearer header", async () => {
      const res = await request(app)
        .get("/api/v1/auth/me")
        .set("Cookie", customerACookies);
      assert.equal(res.status, 200);
      assert.equal(res.body.data.user.email, "custa@sec.test");
    });

    it("rotates refresh token and revokes old refresh token on refresh & logout", async () => {
      const loginRes = await request(app).post("/api/v1/auth/login").send({
        email: "custA@sec.test",
        password: STRONG_PASS,
      });
      const initialCookies = extractCookies(loginRes);

      // Refresh once -> should succeed & rotate
      const ref1 = await request(app)
        .post("/api/v1/auth/refresh")
        .set("Cookie", initialCookies);
      assert.equal(ref1.status, 200);
      const rotatedCookies = extractCookies(ref1);

      // Replaying old refresh token must fail with 401
      const replay = await request(app)
        .post("/api/v1/auth/refresh")
        .set("Cookie", initialCookies);
      assert.equal(replay.status, 401);

      // Logout invalidates rotated refresh token
      const out = await request(app)
        .post("/api/v1/auth/logout")
        .set("Cookie", rotatedCookies);
      assert.equal(out.status, 200);

      const afterLogoutRefresh = await request(app)
        .post("/api/v1/auth/refresh")
        .set("Cookie", rotatedCookies);
      assert.equal(afterLogoutRefresh.status, 401);
    });

    it("startup secret validator rejects missing or placeholder production secrets", () => {
      const origEnv = process.env.NODE_ENV;
      const origJwt = process.env.JWT_SECRET;
      try {
        process.env.NODE_ENV = "production";
        process.env.JWT_SECRET = "Swadeshi_Auth_2026_Change_To_A_Random_Secret";
        assert.throws(() => validateSecurityEnv(), /placeholder|predictable/i);

        process.env.JWT_SECRET = "too_short";
        assert.throws(() => validateSecurityEnv(), /at least 32/i);
      } finally {
        process.env.NODE_ENV = origEnv;
        process.env.JWT_SECRET = origJwt;
      }
    });
  });

  describe("2. Role Authorization & Privilege Escalation Prevention", () => {
    it("blocks customer from all admin endpoints", async () => {
      const r1 = await request(app).get("/api/v1/admin/dashboard").set("Cookie", customerACookies);
      const r2 = await request(app).get("/api/v1/admin/users").set("Cookie", customerACookies);
      const r3 = await request(app).post("/api/v1/categories").set("Cookie", customerACookies).send({ name: "Hack" });
      assert.equal(r1.status, 403);
      assert.equal(r2.status, 403);
      assert.equal(r3.status, 403);
    });

    it("blocks customer from artisan-only endpoints", async () => {
      const r1 = await request(app).get("/api/v1/artisans/me/dashboard").set("Cookie", customerACookies);
      const r2 = await request(app).get("/api/v1/artisans/me/orders").set("Cookie", customerACookies);
      const r3 = await request(app).get("/api/v1/verifications/me").set("Cookie", customerACookies);
      const r4 = await request(app)
        .post("/api/v1/products")
        .set("Cookie", customerACookies)
        .send({ title: "Unauthorized Product" });
      assert.equal(r1.status, 403);
      assert.equal(r2.status, 403);
      assert.equal(r3.status, 403);
      assert.equal(r4.status, 403);
    });

    it("blocks artisan from admin endpoints and customer-only commerce routes", async () => {
      const a1 = await request(app).get("/api/v1/admin/dashboard").set("Cookie", artisanACookies);
      const a2 = await request(app)
        .patch(`/api/v1/admin/products/${artisanAProductId}/moderate`)
        .set("Cookie", artisanACookies)
        .send({ status: "approved" });
      const c1 = await request(app).get("/api/v1/cart").set("Cookie", artisanACookies);
      const c2 = await request(app).get("/api/v1/wishlist").set("Cookie", artisanACookies);
      assert.equal(a1.status, 403);
      assert.equal(a2.status, 403);
      assert.equal(c1.status, 403);
      assert.equal(c2.status, 403);
    });

    it("blocks role escalation via registration or profile update", async () => {
      const regAdmin = await request(app).post("/api/v1/auth/register").send({
        fullName: "Fake Admin",
        email: "fakeadmin@sec.test",
        phone: "9899999999",
        password: STRONG_PASS,
        confirmPassword: STRONG_PASS,
        accountType: "admin",
        agreeTerms: true,
      });
      assert.equal(regAdmin.status, 403);

      const updProfile = await request(app)
        .put("/api/v1/users/profile")
        .set("Cookie", customerACookies)
        .send({ fullName: "Customer Alpha", accountType: "admin", isSuspended: false });
      assert.equal(updProfile.status, 200);
      assert.equal(updProfile.body.data.accountType, "customer");
    });

    it("allows admin to access permitted admin endpoints", async () => {
      const res = await request(app)
        .get("/api/v1/admin/dashboard")
        .set("Cookie", adminCookies);
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
    });
  });

  describe("3. Object-Level Authorization (IDOR) Prevention", () => {
    it("prevents Customer B from accessing or cancelling Customer A's order", async () => {
      const viewRes = await request(app)
        .get(`/api/v1/orders/${customerAOrderId}`)
        .set("Cookie", customerBCookies);
      assert.equal(viewRes.status, 403);

      const cancelRes = await request(app)
        .post(`/api/v1/orders/${customerAOrderId}/cancel`)
        .set("Cookie", customerBCookies)
        .send({ reason: "IDOR attempt" });
      assert.equal(cancelRes.status, 404);
    });

    it("prevents Customer B from modifying Customer A's address", async () => {
      const res = await request(app)
        .put(`/api/v1/addresses/${customerAAddressId}`)
        .set("Cookie", customerBCookies)
        .send({ city: "Hijacked" });
      assert.equal(res.status, 404);
    });

    it("prevents Artisan B from editing or deleting Artisan A's product", async () => {
      const editRes = await request(app)
        .put(`/api/v1/products/${artisanAProductId}`)
        .set("Cookie", artisanBCookies)
        .send({ title: "Hijacked Craft" });
      assert.equal(editRes.status, 403);

      const delRes = await request(app)
        .delete(`/api/v1/products/${artisanAProductId}`)
        .set("Cookie", artisanBCookies);
      assert.equal(delRes.status, 403);
    });

    it("rejects unauthorized verification updates and private document access", async () => {
      // Valid PNG magic bytes upload by Artisan A
      const validPngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
      const upRes = await request(app)
        .post("/api/v1/verifications/me/documents")
        .set("Cookie", artisanACookies)
        .field("documentType", "artisan_id")
        .attach("document", validPngHeader, {
          filename: "id-card.png",
          contentType: "image/png",
        });
      assert.equal(upRes.status, 201);
      verificationId = upRes.body.data._id;
      privateDocFileName = upRes.body.data.documents[0].publicId;

      // Artisan B & Customer A cannot view Artisan A's private verification file
      const artBDoc = await request(app)
        .get(`/api/v1/verifications/files/${privateDocFileName}`)
        .set("Cookie", artisanBCookies);
      assert.equal(artBDoc.status, 403);

      const custADoc = await request(app)
        .get(`/api/v1/verifications/files/${privateDocFileName}`)
        .set("Cookie", customerACookies);
      assert.equal(custADoc.status, 403);

      // Artisan A cannot approve their own verification via admin route
      const selfApprove = await request(app)
        .patch(`/api/v1/admin/verifications/${verificationId}`)
        .set("Cookie", artisanACookies)
        .send({ status: "approved" });
      assert.equal(selfApprove.status, 403);

      // Admin CAN view private doc and approve
      const adminDoc = await request(app)
        .get(`/api/v1/verifications/files/${privateDocFileName}`)
        .set("Cookie", adminCookies);
      assert.equal(adminDoc.status, 200);
    });
  });

  describe("4. Input Validation, Upload Magic-Byte Checks, Rate Limiting, CORS & Error Hardening", () => {
    it("never exposes password hashes, refreshTokens, or env secrets in responses", async () => {
      const me = await request(app).get("/api/v1/auth/me").set("Cookie", customerACookies);
      const users = await request(app).get("/api/v1/admin/users").set("Cookie", adminCookies);
      const bodyStr = JSON.stringify({ me: me.body, users: users.body });

      assert.equal(bodyStr.includes("refreshTokens"), false);
      assert.equal(bodyStr.includes(process.env.JWT_SECRET), false);
      assert.equal(me.body.data.user.password, undefined);
      assert.equal(users.body.data[0].password, undefined);
    });

    it("sanitizes NoSQL injection operators in request body and query", async () => {
      const res = await request(app).post("/api/v1/auth/login").send({
        email: { $gt: "" },
        password: { $ne: "" },
      });
      assert.equal(res.status, 400);
    });

    it("rejects spoofed file uploads failing magic-byte verification", async () => {
      const spoofedExe = Buffer.from("MZ<html><script>alert(1)</script></html>");
      const res = await request(app)
        .post("/api/v1/verifications/me/documents")
        .set("Cookie", artisanACookies)
        .field("documentType", "artisan_id")
        .attach("document", spoofedExe, {
          filename: "malicious.jpg",
          contentType: "image/jpeg",
        });
      assert.equal(res.status, 400);
      assert.match(res.body.message, /signature verification/i);
    });

    it("rejects untrusted CORS origins with 403", async () => {
      const res = await request(app)
        .get("/api/v1/products")
        .set("Origin", "https://evil-attacker.example");
      assert.equal(res.status, 403);
    });

    it("enforces authentication rate limiting (429 after burst)", async () => {
      let hit429 = false;
      for (let i = 0; i < 7; i += 1) {
        const res = await request(app)
          .post("/api/v1/auth/login")
          .set("X-Test-RateLimit", "true")
          .send({ email: "custA@sec.test", password: "WrongPassword@1" });
        if (res.status === 429) {
          hit429 = true;
          break;
        }
      }
      assert.equal(hit429, true);
    });

    it("masks internal stack traces in production error responses", async () => {
      const origEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = "production";
      try {
        // Trigger unexpected error via invalid objectId/malformed JSON or cast vs 500
        const res = await request(app)
          .post("/api/v1/auth/login")
          .set("Content-Type", "application/json")
          .send("{invalid_json");
        assert.ok(res.status >= 400);
        assert.equal(res.body.stack, undefined);
      } finally {
        process.env.NODE_ENV = origEnv;
      }
    });
  });
});

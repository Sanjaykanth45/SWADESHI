// Automated backend API & security integration tests using Node's built-in test runner + Supertest.

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-only-swadeshi-secret-key-32-chars-min";
process.env.RAZORPAY_KEY_ID = "rzp_test_demo123";
process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret_456";
process.env.RAZORPAY_WEBHOOK_SECRET = "rzp_webhook_secret_789";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const request = require("supertest");

const app = require("../app");
const User = require("../models/User");
const Artisan = require("../models/Artisan");
const Category = require("../models/Category");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const Wishlist = require("../models/Wishlist");
const Address = require("../models/Address");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const Review = require("../models/Review");
const Verification = require("../models/Verification");
const AuditLog = require("../models/AuditLog");

const TEST_DB_URI = process.env.TEST_MONGO_URI || "mongodb://localhost:27017/swadeshi_test";
const STRONG_PASS = "Swadeshi@Test1";

describe("SWADESHI Backend API & Security Integration Suite", () => {
  let customerToken;
  let customerUser;
  let artisanToken;
  let artisanProfile;
  let otherArtisanToken;
  let adminToken;
  let categoryId;
  let productId;
  let addressId;
  let codOrderId;
  let razorpayOrderDocId;
  let razorpayGatewayOrderId;

  before(async () => {
    await mongoose.connect(TEST_DB_URI);
    await mongoose.connection.dropDatabase();
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  it("1. Health check works", async () => {
    const res = await request(app).get("/api/v1/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it("2. Blocks public registration as admin", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      fullName: "Sneaky Admin",
      email: "sneaky@test.com",
      phone: "9876543210",
      password: STRONG_PASS,
      confirmPassword: STRONG_PASS,
      accountType: "admin",
      agreeTerms: true,
    });
    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it("3. Enforces strong password complexity on registration", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      fullName: "Weak Pass User",
      email: "weak@test.com",
      phone: "9876543210",
      password: "password123",
      confirmPassword: "password123",
      agreeTerms: true,
    });
    assert.equal(res.status, 400);
  });

  it("4. Customer registration, login, /me, and HttpOnly cookie auth work", async () => {
    const reg = await request(app).post("/api/v1/auth/register").send({
      fullName: "Kavya Menon",
      email: "kavya@test.com",
      phone: "9845012345",
      password: STRONG_PASS,
      confirmPassword: STRONG_PASS,
      agreeTerms: true,
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
    assert.equal(reg.body.user.accountType, "customer");
    assert.equal(reg.body.user.password, undefined);

    const cookies = reg.headers["set-cookie"] || [];
    assert.ok(cookies.some((c) => c.startsWith("accessToken=")));

    const login = await request(app).post("/api/v1/auth/login").send({
      email: "kavya@test.com",
      password: STRONG_PASS,
    });
    assert.equal(login.status, 200);
    customerToken = login.body.token;
    customerUser = login.body.user;

    const me = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${customerToken}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, "kavya@test.com");
  });

  it("5. Artisan registration creates pending Artisan + Verification, and Customer cannot access Admin/Artisan APIs", async () => {
    const regArt = await request(app).post("/api/v1/auth/register").send({
      fullName: "Ramesh Artisan",
      email: "ramesh@test.com",
      phone: "9829012345",
      password: STRONG_PASS,
      confirmPassword: STRONG_PASS,
      accountType: "artisan",
      agreeTerms: true,
      businessName: "Jaipur Blue Art",
      craftSpecialization: "Blue Pottery",
      state: "Rajasthan",
      district: "Jaipur",
      address: "10 Craft Lane",
      pincode: "302001",
    });
    assert.equal(regArt.status, 201);
    artisanToken = regArt.body.token;
    artisanProfile = regArt.body.artisan;
    assert.equal(artisanProfile.verificationStatus, "pending");

    // Second artisan for IDOR testing
    const regOther = await request(app).post("/api/v1/auth/register").send({
      fullName: "Other Artisan",
      email: "other@test.com",
      phone: "9829099999",
      password: STRONG_PASS,
      confirmPassword: STRONG_PASS,
      accountType: "artisan",
      agreeTerms: true,
      businessName: "Other Looms",
      craftSpecialization: "Handloom",
      state: "Tamil Nadu",
      address: "5 Loom St",
      pincode: "631501",
    });
    assert.equal(regOther.status, 201);
    otherArtisanToken = regOther.body.token;

    // Customer forbidden on admin & artisan endpoints
    const custOnAdmin = await request(app)
      .get("/api/v1/admin/dashboard")
      .set("Authorization", `Bearer ${customerToken}`);
    assert.equal(custOnAdmin.status, 403);

    const custOnArtisan = await request(app)
      .get("/api/v1/artisans/me/dashboard")
      .set("Authorization", `Bearer ${customerToken}`);
    assert.equal(custOnArtisan.status, 403);
  });

  it("6. Admin creates category & approves artisan verification", async () => {
    const adminUser = await User.create({
      fullName: "Test Admin",
      email: "admin@test.com",
      phone: "9999900000",
      password: STRONG_PASS,
      accountType: "admin",
    });
    const adminLogin = await request(app).post("/api/v1/auth/login").send({
      email: adminUser.email,
      password: STRONG_PASS,
    });
    adminToken = adminLogin.body.token;

    const catRes = await request(app)
      .post("/api/v1/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Pottery and Ceramics",
        subtitle: "EARTH CRAFT",
        isFeatured: true,
      });
    assert.equal(catRes.status, 201);
    categoryId = catRes.body.data._id;

    // Upload private verification doc as artisan
    const docUpload = await request(app)
      .post("/api/v1/verifications/me/documents")
      .set("Authorization", `Bearer ${artisanToken}`)
      .field("documentType", "artisan_id")
      .attach("document", Buffer.from("%PDF-1.4\nfake-pdf-content"), {
        filename: "artisan-id.pdf",
        contentType: "application/pdf",
      });
    assert.equal(docUpload.status, 201);
    const verificationId = docUpload.body.data._id;
    const privateFileName = docUpload.body.data.documents[0].publicId;

    // Other artisan or customer MUST NOT access private verification file
    const forbiddenDoc = await request(app)
      .get(`/api/v1/verifications/files/${privateFileName}`)
      .set("Authorization", `Bearer ${otherArtisanToken}`);
    assert.equal(forbiddenDoc.status, 403);

    // Admin approves verification
    const approveVer = await request(app)
      .patch(`/api/v1/admin/verifications/${verificationId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "approved", notes: "Verified in test" });
    assert.equal(approveVer.status, 200);
    assert.equal(approveVer.body.data.status, "approved");
  });

  it("7. Artisan product creation -> IDOR protection -> Admin approval -> Public discovery", async () => {
    const createProd = await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${artisanToken}`)
      .send({
        title: "Blue Pottery Lotus Vase",
        description: "Hand-painted Jaipur blue pottery vase with floral lotus motif.",
        category: categoryId,
        price: 1200,
        stock: 3,
        originState: "Rajasthan",
        craftingTechnique: "Quartz Glazed Pottery",
        images: ["https://example.com/vase.jpg"],
      });
    assert.equal(createProd.status, 201);
    productId = createProd.body.data._id;
    assert.equal(createProd.body.data.status, "pending");
    assert.equal(createProd.body.data.pricePaise, 120000);

    // Other artisan cannot modify first artisan's product
    const idorUpdate = await request(app)
      .put(`/api/v1/products/${productId}`)
      .set("Authorization", `Bearer ${otherArtisanToken}`)
      .send({ title: "Hijacked Title" });
    assert.equal(idorUpdate.status, 403);

    // Pending product is hidden from public listing
    const beforeApprove = await request(app).get("/api/v1/products");
    assert.equal(beforeApprove.body.data.length, 0);

    // Admin approves product
    const modRes = await request(app)
      .patch(`/api/v1/admin/products/${productId}/moderate`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "approved", isFeatured: true });
    assert.equal(modRes.status, 200);
    assert.equal(modRes.body.data.status, "approved");

    const afterApprove = await request(app).get("/api/v1/products?state=Rajasthan");
    assert.equal(afterApprove.status, 200);
    assert.equal(afterApprove.body.data.length, 1);
  });

  it("8. Wishlist & Cart stock validation + backend-calculated totals", async () => {
    const wishAdd = await request(app)
      .post(`/api/v1/wishlist/${productId}`)
      .set("Authorization", `Bearer ${customerToken}`);
    assert.equal(wishAdd.status, 201);
    assert.equal(wishAdd.body.data.length, 1);

    // Exceeding stock fails with 409
    const overStock = await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ productId, quantity: 10 });
    assert.equal(overStock.status, 409);

    const addCart = await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ productId, quantity: 2 });
    assert.equal(addCart.status, 201);
    assert.equal(addCart.body.data.summary.subtotalPaise, 240000);
  });

  it("9. Checkout, Address, COD Order, Inventory deduction, and Artisan fulfillment", async () => {
    const addrRes = await request(app)
      .post("/api/v1/addresses")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        fullName: "Kavya Menon",
        phone: "9845012345",
        line1: "12 MG Road",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560001",
      });
    assert.equal(addrRes.status, 201);
    addressId = addrRes.body.data._id;

    // COD Order with idempotency key
    const idemKey = "checkout-test-key-1";
    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        addressId,
        shippingMethod: "standard",
        paymentMethod: "cod",
        idempotencyKey: idemKey,
      });
    assert.equal(orderRes.status, 201);
    codOrderId = orderRes.body.data._id;
    const itemId = orderRes.body.data.items[0]._id;

    // Duplicate idempotent request returns same order without double-deducting stock
    const dupOrderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        addressId,
        shippingMethod: "standard",
        paymentMethod: "cod",
        idempotencyKey: idemKey,
      });
    assert.equal(dupOrderRes.status, 200);
    assert.equal(dupOrderRes.body.data._id, codOrderId);

    const prodAfter = await Product.findById(productId);
    assert.equal(prodAfter.stock, 1); // 3 - 2 = 1

    // Other artisan cannot update this order item
    const idorFulfill = await request(app)
      .patch(`/api/v1/artisans/me/orders/${codOrderId}/items/${itemId}`)
      .set("Authorization", `Bearer ${otherArtisanToken}`)
      .send({ fulfillmentStatus: "Processing" });
    assert.equal(idorFulfill.status, 404);

    // Owning artisan progresses order to Delivered
    await request(app)
      .patch(`/api/v1/artisans/me/orders/${codOrderId}/items/${itemId}`)
      .set("Authorization", `Bearer ${artisanToken}`)
      .send({ fulfillmentStatus: "Processing" });
    await request(app)
      .patch(`/api/v1/artisans/me/orders/${codOrderId}/items/${itemId}`)
      .set("Authorization", `Bearer ${artisanToken}`)
      .send({ fulfillmentStatus: "Shipped", trackingNumber: "IND123456", carrier: "India Post" });
    const delivered = await request(app)
      .patch(`/api/v1/artisans/me/orders/${codOrderId}/items/${itemId}`)
      .set("Authorization", `Bearer ${artisanToken}`)
      .send({ fulfillmentStatus: "Delivered" });
    assert.equal(delivered.status, 200);
    assert.equal(delivered.body.data.orderStatus, "Delivered");

    // Verified purchase review
    const revRes = await request(app)
      .post("/api/v1/reviews")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        productId,
        rating: 5,
        title: "Authentic craft",
        comment: "Beautiful glaze and carefully packaged!",
      });
    assert.equal(revRes.status, 201);
    assert.equal(revRes.body.data.isVerifiedPurchase, true);
  });

  it("10. Razorpay signature verification rejects tampered signature and handles valid + duplicate callbacks idempotently", async () => {
    // Add remaining 1 unit to cart
    await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ productId, quantity: 1 });

    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        addressId,
        shippingMethod: "standard",
        paymentMethod: "razorpay",
      });
    assert.equal(orderRes.status, 201);
    razorpayOrderDocId = orderRes.body.data._id;
    razorpayGatewayOrderId = "order_test_rp_001";

    // Seed Payment session matching a created Razorpay order for signature verification testing
    await Payment.create({
      order: razorpayOrderDocId,
      user: customerUser._id,
      gateway: "razorpay",
      razorpayOrderId: razorpayGatewayOrderId,
      amountPaise: orderRes.body.data.totalPaise,
      status: "created",
    });

    // Tampered signature must fail
    const badVerify = await request(app)
      .post("/api/v1/payments/razorpay/verify")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        orderId: razorpayOrderDocId,
        razorpayOrderId: razorpayGatewayOrderId,
        razorpayPaymentId: "pay_test_001",
        razorpaySignature: "invalid_signature",
      });
    assert.equal(badVerify.status, 400);

    // Valid HMAC-SHA256 signature succeeds
    const validSig = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayGatewayOrderId}|pay_test_001`)
      .digest("hex");

    const goodVerify = await request(app)
      .post("/api/v1/payments/razorpay/verify")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        orderId: razorpayOrderDocId,
        razorpayOrderId: razorpayGatewayOrderId,
        razorpayPaymentId: "pay_test_001",
        razorpaySignature: validSig,
      });
    assert.equal(goodVerify.status, 200);
    assert.equal(goodVerify.body.data.order.paymentStatus, "paid");

    // Duplicate callback returns idempotently
    const dupVerify = await request(app)
      .post("/api/v1/payments/razorpay/verify")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        orderId: razorpayOrderDocId,
        razorpayOrderId: razorpayGatewayOrderId,
        razorpayPaymentId: "pay_test_001",
        razorpaySignature: validSig,
      });
    assert.equal(dupVerify.status, 200);
    assert.equal(dupVerify.body.message, "Payment already verified.");
  });

  it("11. Admin dashboard & CSV report reflect real database data", async () => {
    const dash = await request(app)
      .get("/api/v1/admin/dashboard")
      .set("Authorization", `Bearer ${adminToken}`);
    assert.equal(dash.status, 200);
    assert.equal(dash.body.data.stats.totalOrders, 2);
    assert.ok(dash.body.data.stats.totalSalesPaise > 0);

    const csv = await request(app)
      .get("/api/v1/admin/reports/export")
      .set("Authorization", `Bearer ${adminToken}`);
    assert.equal(csv.status, 200);
    assert.ok(csv.text.includes("OrderNumber"));
  });
});

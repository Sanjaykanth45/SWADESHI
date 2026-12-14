// Central business configuration and constants for Swadeshi Marketplace.

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
  "Return Requested",
  "Returned",
  "Refunded",
];

const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "refunded",
  "partially_refunded",
];

const ROLES = {
  CUSTOMER: "customer",
  ARTISAN: "artisan",
  ADMIN: "admin",
};

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

// All financial config stored in integer paise or basis points (1% = 100 bps)
const getBusinessConfig = () => {
  const gstRatePercent = Number(process.env.GST_RATE_PERCENT ?? 5);
  const taxRateBps = Number.isFinite(gstRatePercent) && gstRatePercent >= 0
    ? Math.round(gstRatePercent * 100)
    : 500; // Default configurable 5% handicrafts GST slab

  const freeShippingThresholdPaise = Math.round(
    Number(process.env.FREE_SHIPPING_THRESHOLD_INR ?? 999) * 100
  );
  const standardShippingPaise = Math.round(
    Number(process.env.STANDARD_SHIPPING_INR ?? 79) * 100
  );
  const expressShippingPaise = Math.round(
    Number(process.env.EXPRESS_SHIPPING_INR ?? 179) * 100
  );
  const codFeePaise = Math.round(
    Number(process.env.COD_FEE_INR ?? 30) * 100
  );
  const codMaxOrderPaise = Math.round(
    Number(process.env.COD_MAX_ORDER_INR ?? 25000) * 100
  );
  const defaultCommissionBps = Math.round(
    Number(process.env.PLATFORM_COMMISSION_PERCENT ?? 10) * 100
  );

  return {
    taxRateBps,
    gstRatePercent: taxRateBps / 100,
    freeShippingThresholdPaise,
    standardShippingPaise,
    expressShippingPaise,
    codFeePaise,
    codMaxOrderPaise,
    defaultCommissionBps,
    requireProductApproval: process.env.REQUIRE_PRODUCT_APPROVAL !== "false",
  };
};

module.exports = {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  ROLES,
  INDIAN_STATES,
  getBusinessConfig,
};

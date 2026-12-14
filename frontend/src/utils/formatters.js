// Currency, image URL, and date formatting helpers for Swadeshi frontend.

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
export const BACKEND_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, "");

export function formatINR(paise, { showDecimals = false } = {}) {
  const num = Number(paise || 0);
  const rupees = num / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function resolveMediaUrl(url) {
  if (!url) return "https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=800&auto=format&fit=crop";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${BACKEND_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function formatDate(dateInput) {
  if (!dateInput) return "";
  return new Date(dateInput).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getEffectivePricePaise(product) {
  if (!product) return 0;
  if (
    product.discountPricePaise !== null &&
    product.discountPricePaise !== undefined &&
    product.discountPricePaise > 0 &&
    product.discountPricePaise < product.pricePaise
  ) {
    return product.discountPricePaise;
  }
  return product.pricePaise ?? (product.price ? Math.round(product.price * 100) : 0);
}

export const INDIAN_STATES = [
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

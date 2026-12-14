// Reusable input validation & formatting helpers.

const mongoose = require("mongoose");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9][0-9]{9}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
// At least 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special char
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));

const isValidEmail = (email) => EMAIL_REGEX.test(String(email || "").trim().toLowerCase());

const isValidIndianPhone = (phone) => /^[0-9]{10}$/.test(String(phone || "").trim());

const isValidIndianPincode = (pincode) => PINCODE_REGEX.test(String(pincode || "").trim());

const isStrongPassword = (password) => STRONG_PASSWORD_REGEX.test(String(password || ""));

const slugify = (text) => {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
};

const toPaise = (rupeesOrPaise, { alreadyPaise = false } = {}) => {
  const num = Number(rupeesOrPaise);
  if (!Number.isFinite(num) || num < 0) return null;
  return alreadyPaise ? Math.round(num) : Math.round(num * 100);
};

module.exports = {
  EMAIL_REGEX,
  PHONE_REGEX,
  PINCODE_REGEX,
  STRONG_PASSWORD_REGEX,
  isValidObjectId,
  isValidEmail,
  isValidIndianPhone,
  isValidIndianPincode,
  isStrongPassword,
  slugify,
  toPaise,
};

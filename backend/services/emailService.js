// Configurable email provider service using Nodemailer.

const nodemailer = require("nodemailer");

let cachedTransporter = null;

const isEmailConfigured = () => {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS &&
      !process.env.SMTP_HOST.includes("example.com")
  );
};

const getTransporter = () => {
  if (!isEmailConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return cachedTransporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  const from = process.env.EMAIL_FROM || "Swadeshi Marketplace <no-reply@swadeshi.local>";
  const transporter = getTransporter();

  if (!transporter) {
    if (process.env.NODE_ENV !== "test") {
      console.info(`[Email Preview -> ${to}] Subject: ${subject}`);
    }
    return { sent: false, preview: true };
  }

  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text: text || subject,
    html: html || `<p>${text || subject}</p>`,
  });

  return { sent: true, messageId: info.messageId };
};

module.exports = {
  isEmailConfigured,
  sendEmail,
};

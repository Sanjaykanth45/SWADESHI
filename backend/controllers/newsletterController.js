// Controller for newsletter subscriptions.

const NewsletterSubscriber = require("../models/NewsletterSubscriber");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidEmail } = require("../validators/commonValidators");

// POST /api/v1/newsletter/subscribe
exports.subscribeNewsletter = async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const name = String(req.body?.name || "").trim();
    const source = String(req.body?.source || "homepage_footer").trim();

    if (!isValidEmail(email)) {
      return next(new AppError("Please enter a valid email address.", 400));
    }

    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email },
      { $set: { email, name, status: "subscribed", source } },
      { new: true, upsert: true }
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: "Subscribed to Swadeshi craft stories and updates!",
      data: { email: subscriber.email, status: subscriber.status },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/newsletter/unsubscribe
exports.unsubscribeNewsletter = async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!isValidEmail(email)) {
      return next(new AppError("Please enter a valid email address.", 400));
    }

    await NewsletterSubscriber.updateOne(
      { email },
      { $set: { status: "unsubscribed" } }
    );

    return sendSuccess(res, {
      message: "You have been unsubscribed from the Swadeshi newsletter.",
      data: { email, status: "unsubscribed" },
    });
  } catch (error) {
    return next(error);
  }
};

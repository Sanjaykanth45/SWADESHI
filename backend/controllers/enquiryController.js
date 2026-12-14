// Controller for customer-to-artisan and general marketplace enquiries.

const Enquiry = require("../models/Enquiry");
const Artisan = require("../models/Artisan");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidObjectId, isValidEmail } = require("../validators/commonValidators");
const { createNotification } = require("../services/notificationService");

// POST /api/v1/enquiries (Public / Authenticated)
exports.createEnquiry = async (req, res, next) => {
  try {
    const { artisanId, productId, name, email, phone = "", subject, message } = req.body;
    const cleanName = String(name || req.user?.fullName || "").trim();
    const cleanEmail = String(email || req.user?.email || "").trim().toLowerCase();

    if (!cleanName || !isValidEmail(cleanEmail) || !subject || !message) {
      return next(new AppError("Name, valid email, subject, and message are required.", 400));
    }

    let artisan = null;
    if (artisanId && isValidObjectId(artisanId)) {
      artisan = await Artisan.findById(artisanId);
    }

    const enquiry = await Enquiry.create({
      user: req.user?._id || null,
      artisan: artisan?._id || null,
      product: productId && isValidObjectId(productId) ? productId : null,
      name: cleanName,
      email: cleanEmail,
      phone: String(phone || "").trim(),
      subject: String(subject).trim(),
      message: String(message).trim(),
    });

    if (artisan?.user) {
      await createNotification({
        userId: artisan.user,
        type: "enquiry_reply",
        title: `New Customer Enquiry: ${enquiry.subject}`,
        message: `${cleanName} sent an enquiry: "${enquiry.message.slice(0, 120)}"`,
        link: "/artisan/enquiries",
      });
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: "Your enquiry has been sent successfully.",
      data: enquiry,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/enquiries (Artisan sees own, Admin sees all, Customer sees own)
exports.getEnquiries = async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.accountType === "artisan") {
      const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
      if (!artisan) return next(new AppError("Artisan profile not found.", 404));
      filter.artisan = artisan._id;
    } else if (req.user.accountType === "customer") {
      filter.user = req.user._id;
    }

    const enquiries = await Enquiry.find(filter)
      .populate("artisan", "businessName slug")
      .populate("product", "title slug")
      .sort({ createdAt: -1 });

    return sendSuccess(res, {
      message: "Enquiries fetched successfully.",
      data: enquiries,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/enquiries/:id/reply (Artisan owner or Admin)
exports.replyToEnquiry = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { replyMessage, status = "replied" } = req.body;
    if (!isValidObjectId(id)) return next(new AppError("Invalid enquiry ID.", 400));
    if (!replyMessage || !String(replyMessage).trim()) {
      return next(new AppError("Reply message is required.", 400));
    }

    const enquiry = await Enquiry.findById(id);
    if (!enquiry) return next(new AppError("Enquiry not found.", 404));

    if (req.user.accountType === "artisan") {
      const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
      if (!artisan || String(enquiry.artisan) !== String(artisan._id)) {
        return next(new AppError("Access denied to this enquiry.", 403));
      }
    }

    enquiry.replyMessage = String(replyMessage).trim();
    enquiry.status = ["replied", "closed"].includes(status) ? status : "replied";
    enquiry.repliedAt = new Date();
    enquiry.repliedBy = req.user._id;
    await enquiry.save();

    if (enquiry.user) {
      await createNotification({
        userId: enquiry.user,
        type: "enquiry_reply",
        title: `Reply to your enquiry: ${enquiry.subject}`,
        message: enquiry.replyMessage,
        link: "/profile",
        sendEmailNotification: true,
      });
    }

    return sendSuccess(res, {
      message: "Reply sent successfully.",
      data: enquiry,
    });
  } catch (error) {
    return next(error);
  }
};

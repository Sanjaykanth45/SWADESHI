// Controller for artisan identity & craft verification submissions (private documents).

const fs = require("fs");
const path = require("path");
const Artisan = require("../models/Artisan");
const Verification = require("../models/Verification");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const { isValidObjectId } = require("../validators/commonValidators");
const {
  uploadBuffer,
  deleteAsset,
  getSignedPrivateUrl,
  PRIVATE_UPLOAD_DIR,
} = require("../config/cloudinary");

// GET /api/v1/verifications/me (Artisan)
exports.getMyVerification = async (req, res, next) => {
  try {
    const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    let verification = await Verification.findOne({ artisan: artisan._id });
    if (!verification) {
      verification = await Verification.create({
        artisan: artisan._id,
        user: req.user._id,
        status: artisan.verificationStatus || "pending",
      });
    }

    return sendSuccess(res, {
      message: "Verification status fetched.",
      data: verification,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/verifications/me/documents (Artisan)
exports.uploadVerificationDocument = async (req, res, next) => {
  try {
    const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    if (!req.file) {
      return next(new AppError("Please select a verification document (JPG, PNG, WEBP, or PDF).", 400));
    }

    const { documentType = "artisan_id", documentNumberMasked = "" } = req.body;
    const allowedTypes = [
      "artisan_id",
      "aadhaar_masked",
      "pan_card",
      "craft_certificate",
      "business_registration",
      "workshop_proof",
    ];
    if (!allowedTypes.includes(documentType)) {
      return next(new AppError("Invalid verification document type.", 400));
    }

    const resourceType = req.file.mimetype === "application/pdf" ? "raw" : "image";
    const uploaded = await uploadBuffer(req.file.buffer, {
      folder: "swadeshi/private-verifications",
      originalName: req.file.originalname,
      isPrivate: true,
      resourceType,
    });

    let verification = await Verification.findOne({ artisan: artisan._id });
    if (!verification) {
      verification = new Verification({
        artisan: artisan._id,
        user: req.user._id,
      });
    }

    verification.documents.push({
      documentType,
      documentNumberMasked: String(documentNumberMasked || "").trim(),
      fileName: req.file.originalname,
      url: uploaded.url,
      publicId: uploaded.publicId,
      storage: uploaded.storage,
      isPrivate: true,
    });

    if (["more_info_required", "rejected"].includes(verification.status)) {
      verification.status = "under_review";
      artisan.verificationStatus = "under_review";
      await artisan.save();
    }

    verification.history.push({
      status: verification.status,
      notes: `Uploaded ${documentType} document (${req.file.originalname}).`,
      reviewedBy: req.user._id,
    });

    await verification.save();

    return sendSuccess(res, {
      statusCode: 201,
      message: "Verification document uploaded securely.",
      data: verification,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/verifications/me/documents/:docId (Artisan)
exports.deleteVerificationDocument = async (req, res, next) => {
  try {
    const { docId } = req.params;
    if (!isValidObjectId(docId)) {
      return next(new AppError("Invalid document ID.", 400));
    }

    const artisan = req.artisan || (await Artisan.findOne({ user: req.user._id }));
    if (!artisan) {
      return next(new AppError("Artisan profile not found.", 404));
    }

    const verification = await Verification.findOne({ artisan: artisan._id });
    if (!verification) {
      return next(new AppError("Verification record not found.", 404));
    }

    const doc = verification.documents.id(docId);
    if (!doc) {
      return next(new AppError("Document not found.", 404));
    }

    await deleteAsset(doc.publicId, {
      storage: doc.storage || "local",
      isPrivate: true,
    });

    doc.deleteOne();
    await verification.save();

    return sendSuccess(res, {
      message: "Verification document removed.",
      data: verification,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/v1/verifications/files/:fileName (Owner Artisan or Admin ONLY)
exports.getPrivateVerificationFile = async (req, res, next) => {
  try {
    const safeFileName = path.basename(req.params.fileName || "");
    if (!safeFileName || !/^[a-zA-Z0-9._-]+$/.test(safeFileName)) {
      return next(new AppError("Valid file name is required.", 400));
    }

    const verification = await Verification.findOne({
      "documents.publicId": safeFileName,
    });

    if (!verification) {
      return next(new AppError("Verification document not found.", 404));
    }

    const isAdmin = req.user.accountType === "admin";
    const isOwner = verification.user.toString() === req.user._id.toString();

    if (!isAdmin && !isOwner) {
      return next(new AppError("Access denied to private verification document.", 403));
    }

    const doc = verification.documents.find((d) => d.publicId === safeFileName);
    if (doc?.storage === "cloudinary") {
      const signedUrl = getSignedPrivateUrl(doc.publicId);
      if (!signedUrl) {
        return next(new AppError("Cloudinary signed URL unavailable.", 500));
      }
      return res.redirect(signedUrl);
    }

    const fullPath = path.join(PRIVATE_UPLOAD_DIR, safeFileName);
    if (!fs.existsSync(fullPath)) {
      return next(new AppError("File not found on storage.", 404));
    }

    return res.sendFile(fullPath);
  } catch (error) {
    return next(error);
  }
};

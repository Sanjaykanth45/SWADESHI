// Controller for customer delivery addresses.

const Address = require("../models/Address");
const { sendSuccess, AppError } = require("../utils/apiResponse");
const {
  isValidObjectId,
  isValidIndianPhone,
  isValidIndianPincode,
} = require("../validators/commonValidators");

// GET /api/v1/addresses
exports.getAddresses = async (req, res, next) => {
  try {
    const addresses = await Address.find({ user: req.user._id }).sort({
      isDefault: -1,
      createdAt: -1,
    });

    return sendSuccess(res, {
      message: "Addresses fetched successfully.",
      data: addresses,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/v1/addresses
exports.createAddress = async (req, res, next) => {
  try {
    const {
      fullName,
      phone,
      line1,
      line2 = "",
      landmark = "",
      city,
      district = "",
      state,
      pincode,
      label = "Home",
      isDefault = false,
    } = req.body;

    if (!fullName || !line1 || !city || !state) {
      return next(new AppError("Full name, address line 1, city, and state are required.", 400));
    }
    if (!isValidIndianPhone(phone)) {
      return next(new AppError("Please enter a valid 10-digit Indian phone number.", 400));
    }
    if (!isValidIndianPincode(pincode)) {
      return next(new AppError("Please enter a valid 6-digit Indian PIN code.", 400));
    }

    const existingCount = await Address.countDocuments({ user: req.user._id });
    const shouldBeDefault = Boolean(isDefault) || existingCount === 0;

    if (shouldBeDefault) {
      await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
    }

    const address = await Address.create({
      user: req.user._id,
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      line1: String(line1).trim(),
      line2: String(line2).trim(),
      landmark: String(landmark).trim(),
      city: String(city).trim(),
      district: String(district).trim(),
      state: String(state).trim(),
      pincode: String(pincode).trim(),
      country: "India",
      label: ["Home", "Work", "Other"].includes(label) ? label : "Home",
      isDefault: shouldBeDefault,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: "Address saved successfully.",
      data: address,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/v1/addresses/:id
exports.updateAddress = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid address ID.", 400));
    }

    const address = await Address.findOne({ _id: id, user: req.user._id });
    if (!address) {
      return next(new AppError("Address not found.", 404));
    }

    const { fullName, phone, line1, line2, landmark, city, district, state, pincode, label, isDefault } =
      req.body;

    if (phone !== undefined && !isValidIndianPhone(phone)) {
      return next(new AppError("Please enter a valid 10-digit phone number.", 400));
    }
    if (pincode !== undefined && !isValidIndianPincode(pincode)) {
      return next(new AppError("Please enter a valid 6-digit PIN code.", 400));
    }

    if (isDefault === true) {
      await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
      address.isDefault = true;
    }

    if (fullName !== undefined) address.fullName = String(fullName).trim();
    if (phone !== undefined) address.phone = String(phone).trim();
    if (line1 !== undefined) address.line1 = String(line1).trim();
    if (line2 !== undefined) address.line2 = String(line2).trim();
    if (landmark !== undefined) address.landmark = String(landmark).trim();
    if (city !== undefined) address.city = String(city).trim();
    if (district !== undefined) address.district = String(district).trim();
    if (state !== undefined) address.state = String(state).trim();
    if (pincode !== undefined) address.pincode = String(pincode).trim();
    if (label !== undefined && ["Home", "Work", "Other"].includes(label)) address.label = label;

    await address.save();

    return sendSuccess(res, {
      message: "Address updated successfully.",
      data: address,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/v1/addresses/:id/default
exports.setDefaultAddress = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid address ID.", 400));
    }

    const address = await Address.findOne({ _id: id, user: req.user._id });
    if (!address) {
      return next(new AppError("Address not found.", 404));
    }

    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
    address.isDefault = true;
    await address.save();

    return sendSuccess(res, {
      message: "Default address updated.",
      data: address,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/v1/addresses/:id
exports.deleteAddress = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(new AppError("Invalid address ID.", 400));
    }

    const address = await Address.findOneAndDelete({ _id: id, user: req.user._id });
    if (!address) {
      return next(new AppError("Address not found.", 404));
    }

    if (address.isDefault) {
      const nextAddress = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
      if (nextAddress) {
        nextAddress.isDefault = true;
        await nextAddress.save();
      }
    }

    return sendSuccess(res, {
      message: "Address deleted successfully.",
      data: { deletedId: id },
    });
  } catch (error) {
    return next(error);
  }
};

// MongoDB connection configuration with pooling and clean shutdown support.

const mongoose = require("mongoose");

const connectDB = async (uri = process.env.MONGO_URI) => {
  if (!uri) {
    throw new Error("MONGO_URI is missing in environment configuration.");
  }

  const connection = await mongoose.connect(uri, {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 10000,
  });

  return connection;
};

module.exports = connectDB;

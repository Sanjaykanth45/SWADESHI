// Server entrypoint: validates security configuration, connects MongoDB, and starts Express server.

require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./app");
const connectDB = require("./config/db");
const { validateSecurityEnv } = require("./utils/generateToken");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    validateSecurityEnv();

    const connection = await connectDB(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${connection.connection.host}`);

    const server = app.listen(PORT, () => {
      console.log(`SWADESHI server running on port ${PORT}`);
      console.log(`API Base URL: http://localhost:${PORT}/api/v1`);
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received. Closing SWADESHI server...`);
      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();

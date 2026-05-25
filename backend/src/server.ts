import express, { Application } from "express";
import http from "http";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import routes from "./routes";
import { errorHandler } from "./middleware/errorHandler";
import { sequelize } from "./config/database";
import { setupAssociations } from "./models/associations";
import "./models/EmailVerification"; // Import to ensure model is loaded
import logger from "./utils/logger";
import { initSocket } from "./socket";

dotenv.config();

// Setup model associations
setupAssociations();

const app: Application = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(morgan("combined"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (uploads)
app.use("/uploads", express.static("uploads"));

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// API Routes
app.use("/api", routes);

// Error handler
app.use(errorHandler);

// Database connection & Start server
const startServer = async () => {
  try {
    // Test database connection
    await sequelize.authenticate();
    logger.info("Database connection established successfully");

    // Sync models (development only)
    if (process.env.NODE_ENV === "development") {
      await sequelize.sync({ alter: false });
      logger.info("Database models synchronized");
    }

    // Start server with Socket.IO
    const server = http.createServer(app);
    initSocket(server);
    server.listen(PORT, () => {
      logger.info(`Server is running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    logger.error("Unable to start server:", error);
    process.exit(1);
  }
};

startServer();

export default app;

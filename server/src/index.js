import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bodyParser from "body-parser";
import path from "path";
import fs from "fs";

import authRoutes from "./routes/auth.js";
import resumeRoutes from "./routes/resume.js";
import rateLimiter from "./middleware/rateLimiter.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// CORS Configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true,
  optionsSuccessStatus: 200
};

// Middleware
app.use(cors(corsOptions));
app.use(bodyParser.json({ limit: "10mb" }));
app.use(bodyParser.urlencoded({ extended: true, limit: "10mb" }));


app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});


app.use(rateLimiter);

// Ensure uploads directory exists
const uploadsDir = process.env.UPLOAD_DIR || "uploads";
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log(`Created ${uploadsDir} directory`);
}

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/resume", resumeRoutes);


app.get("/", (req, res) => {
  res.json({ 
    status: "ok", 
    message: "ResuGenius backend is running",
    environment: NODE_ENV,
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
    ...(NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Connect MongoDB with better error handling
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/resugenius";

mongoose.set('strictQuery', false);

mongoose
  .connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log("MongoDB connected successfully");
    console.log(`Database: ${MONGO_URI.split('/').pop()}`);
    
    const server = app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`Environment: ${NODE_ENV}`);
      console.log(`CORS enabled for: ${corsOptions.origin}`);
      console.log(`Python service: ${process.env.PY_SERVICE_URL || 'http://localhost:8001'}`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log(' SIGTERM signal received: closing HTTP server');
      server.close(() => {
        console.log('HTTP server closed');
        mongoose.connection.close(false, () => {
          console.log('MongoDB connection closed');
          process.exit(0);
        });
      });
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    console.error("Make sure MongoDB is running on your system");
    process.exit(1);
  });

// src/routes/resume.js
import express from "express";
import axios from "axios";
import FormData from "form-data";
import fs from "fs";
import multer from "multer";
import Resume from "../models/Resume.js";
import auth from "../middleware/auth.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// URL of the Python FastAPI microservice
const PY_SERVICE_URL = process.env.PY_SERVICE_URL || "http://localhost:8001";

// ----------------------------------------------
// Upload + Parse Resume (with database save)
// ----------------------------------------------
router.post("/analyze", auth, upload.single("resume"), async (req, res) => {
  let filePath = null;
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No resume file uploaded" });
    }

    // Validate file type
    const allowedExtensions = ['.pdf', '.docx', '.doc'];
    const fileExtension = req.file.originalname.toLowerCase().slice(req.file.originalname.lastIndexOf('.'));
    
    if (!allowedExtensions.includes(fileExtension)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ 
        message: "Invalid file type. Please upload PDF or DOCX files only.",
        allowedTypes: allowedExtensions 
      });
    }

    // Validate file size (10MB limit)
    const maxSize = parseInt(process.env.MAX_FILE_SIZE) || 10485760;
    if (req.file.size > maxSize) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ 
        message: `File too large. Maximum size is ${Math.floor(maxSize / 1048576)}MB`,
        maxSize: maxSize
      });
    }

    filePath = req.file.path;
    const form = new FormData();
    form.append("file", fs.createReadStream(filePath));

    console.log(`📄 Analyzing resume: ${req.file.originalname} (${req.file.size} bytes)`);

    // Parse resume with timeout
    const { data } = await axios.post(`${PY_SERVICE_URL}/parse`, form, {
      headers: form.getHeaders(),
      maxBodyLength: Infinity,
      timeout: 30000, // 30 second timeout
    });

    // Validate parsed data
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid response from parsing service');
    }

    // Save to database
    const resume = new Resume({
      userId: req.user.id,
      originalFileName: req.file.originalname,
      parsedData: data,
      atsScore: 0 // Will be updated when user calculates ATS score
    });

    await resume.save();
    console.log(`✅ Resume saved to database with ID: ${resume._id}`);

    // Add resume ID to response
    const responseData = {
      ...data,
      _id: resume._id
    };

    // Cleanup temp file
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json(responseData);
  } catch (err) {
    console.error("❌ Error parsing resume:", err.message);
    
    // Cleanup temp file on error
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (cleanupErr) {
        console.error("Warning: Failed to cleanup temp file:", cleanupErr.message);
      }
    }

    // Check if it's a timeout error
    if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
      return res.status(408).json({ 
        message: "Resume analysis timed out. Please try again or use a smaller file.",
        error: "Timeout"
      });
    }

    // Check if Python service is down
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({ 
        message: "Resume parsing service is not available. Please ensure all services are running.",
        error: "Service unavailable"
      });
    }

    res.status(500).json({ 
      message: "Failed to analyze resume. Please try again.",
      error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  }
});

// ----------------------------------------------
// STAR rewrite
// ----------------------------------------------
router.post("/rewrite", async (req, res) => {
  try {
    const { bullets } = req.body;
    const form = new FormData();
    form.append("bullets_json", JSON.stringify(bullets));

    const { data } = await axios.post(`${PY_SERVICE_URL}/rewrite`, form, {
      headers: form.getHeaders(),
      timeout: 30000, // 30 second timeout
    });

    res.json(data);
  } catch (err) {
    console.error("Rewrite error:", err.message);
    
    // If timeout, return original bullets with message
    if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
      return res.status(200).json({
        result: req.body.bullets || []
      });
    }
    
    res.status(500).json({ message: "Rewrite failed", error: err.message });
  }
});

// ----------------------------------------------
// Cover Letter
// ----------------------------------------------
router.post("/cover", async (req, res) => {
  try {
    const { parsed, jd_text } = req.body;
    const form = new FormData();
    form.append("parsed_json", JSON.stringify(parsed));
    form.append("jd_text", jd_text);

    const { data } = await axios.post(`${PY_SERVICE_URL}/cover`, form, {
      headers: form.getHeaders(),
      timeout: 30000, // 30 second timeout
    });

    res.json(data);
  } catch (err) {
    console.error("Cover error:", err.message);
    
    // If timeout, return helpful message
    if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
      return res.status(200).json({
        cover: "Cover letter generation took too long. Please try again with a shorter job description, or the AI service may be unavailable."
      });
    }
    
    res.status(500).json({ message: "Cover letter generation failed", error: err.message });
  }
});

// ----------------------------------------------
// Job Match & ATS score
// ----------------------------------------------
router.post("/match", async (req, res) => {
  try {
    const { parsed, jd_text } = req.body;

    // Input validation
    if (!parsed || typeof parsed !== 'object') {
      return res.status(400).json({ 
        message: "Invalid resume data. Please upload a resume first." 
      });
    }

    if (!jd_text || typeof jd_text !== 'string' || jd_text.trim().length === 0) {
      return res.status(400).json({ 
        message: "Job description is required and cannot be empty." 
      });
    }

    // Limit job description length to prevent timeouts
    const maxLength = 5000;
    const trimmedJd = jd_text.length > maxLength ? jd_text.substring(0, maxLength) : jd_text;
    
    if (jd_text.length > maxLength) {
      console.log(`⚠️  Job description truncated from ${jd_text.length} to ${maxLength} characters`);
    }

    const form = new FormData();
    form.append("parsed_json", JSON.stringify(parsed));
    form.append("jd_text", trimmedJd);

    console.log(`🎯 Starting job match analysis (JD length: ${trimmedJd.length} chars)`);

    const { data } = await axios.post(`${PY_SERVICE_URL}/match`, form, {
      headers: form.getHeaders(),
      timeout: 30000, // 30 second timeout
    });

    console.log(`✅ Job match completed successfully`);

    // Ensure all required fields exist
    const validatedData = {
      match_score: data.match_score || 50,
      matching_skills: Array.isArray(data.matching_skills) ? data.matching_skills : [],
      missing_skills: Array.isArray(data.missing_skills) ? data.missing_skills : [],
      recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
      strengths: Array.isArray(data.strengths) ? data.strengths : []
    };

    res.json(validatedData);
  } catch (err) {
    console.error("❌ Job match error:", err.message);
    
    // If timeout or AI fails, return basic match
    if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
      console.log("⏱️  Returning fallback data due to timeout");
      return res.status(200).json({
        match_score: 50,
        matching_skills: [],
        missing_skills: [],
        recommendations: [
          "Analysis took too long. Please try again with a shorter job description.",
          "Consider summarizing the key requirements from the job posting."
        ],
        strengths: ["Analysis incomplete due to timeout"]
      });
    }

    // If service is down
    if (err.code === 'ECONNREFUSED') {
      return res.status(200).json({
        match_score: 50,
        matching_skills: [],
        missing_skills: [],
        recommendations: [
          "Job matching service is temporarily unavailable.",
          "Please ensure all services are running and try again."
        ],
        strengths: []
      });
    }
    
    // Return basic fallback for any other error
    res.status(200).json({
      match_score: 50,
      matching_skills: [],
      missing_skills: [],
      recommendations: [
        "Unable to complete detailed analysis. Basic match shown.",
        "Try simplifying the job description or contact support if issue persists."
      ],
      strengths: ["Analysis failed - showing basic results"]
    });
  }
});

router.post("/ats", auth, async (req, res) => {
  try {
    const { parsed, resumeId } = req.body;
    const form = new FormData();
    form.append("parsed_json", JSON.stringify(parsed));

    const { data } = await axios.post(`${PY_SERVICE_URL}/ats`, form, {
      headers: form.getHeaders(),
    });

    // Update ATS score in database if resumeId provided
    if (resumeId) {
      const score = data.overall_score || data.score || 0;
      await Resume.findByIdAndUpdate(resumeId, { atsScore: score });
    }

    res.json(data);
  } catch (err) {
    console.error("ATS error:", err.message);
    res.status(500).json({ message: "ATS score failed", error: err.message });
  }
});

// Get improvement suggestions
router.post("/improvements", async (req, res) => {
  try {
    const { parsed } = req.body;
    const form = new FormData();
    form.append("parsed_json", JSON.stringify(parsed));

    const { data } = await axios.post(`${PY_SERVICE_URL}/improvements`, form, {
      headers: form.getHeaders(),
    });

    res.json(data);
  } catch (err) {
    console.error("Improvements error:", err.message);
    res.status(500).json({ message: "Failed to get improvements", error: err.message });
  }
});

// Get resume history
router.get("/history", auth, async (req, res) => {
  try {
    const resumes = await Resume.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('originalFileName parsedData atsScore createdAt');
    
    res.json(resumes);
  } catch (err) {
    console.error("History error:", err.message);
    res.status(500).json({ message: "Failed to fetch history", error: err.message });
  }
});

// Get specific resume by ID
router.get("/:id", auth, async (req, res) => {
  try {
    const resume = await Resume.findOne({ 
      _id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!resume) {
      return res.status(404).json({ message: "Resume not found" });
    }
    
    res.json(resume);
  } catch (err) {
    console.error("Get resume error:", err.message);
    res.status(500).json({ message: "Failed to fetch resume", error: err.message });
  }
});

// Delete resume
router.delete("/:id", auth, async (req, res) => {
  try {
    console.log(`\n=== DELETE REQUEST ===`);
    console.log(`Resume ID: ${req.params.id}`);
    console.log(`User ID: ${req.user.id}`);
    
    const resume = await Resume.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!resume) {
      console.log(`❌ Resume not found or unauthorized`);
      return res.status(404).json({ message: "Resume not found or you don't have permission to delete it" });
    }
    
    console.log(`✅ Resume deleted successfully: ${resume.originalFileName}`);
    res.json({ message: "Resume deleted successfully", fileName: resume.originalFileName });
  } catch (err) {
    console.error("❌ Delete resume error:", err.message);
    console.error("Stack trace:", err.stack);
    res.status(500).json({ message: "Failed to delete resume", error: err.message });
  }
});

// Job Search based on resume
router.post("/search-jobs", async (req, res) => {
  try {
    const { parsed } = req.body;

    if (!parsed || typeof parsed !== 'object') {
      return res.status(400).json({ 
        message: "Invalid resume data. Please upload a resume first." 
      });
    }

    const form = new FormData();
    form.append("parsed_json", JSON.stringify(parsed));

    const { data } = await axios.post(`${PY_SERVICE_URL}/search-jobs`, form, {
      headers: form.getHeaders(),
      timeout: 25000, // 25 second timeout
    });

    res.json(data);
  } catch (err) {
    console.error("Job search error:", err.message);
    
    if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
      return res.status(200).json({
        jobs: [],
        timeout: true,
        message: "Job search took too long. Please try again."
      });
    }
    
    res.status(500).json({ 
      jobs: [],
      message: "Job search failed", 
      error: err.message 
    });
  }
});

export default router;

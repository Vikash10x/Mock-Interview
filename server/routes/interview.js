import { Router } from "express";
import multer from "multer";
import { PDFParse } from "pdf-parse";
import Interview from "../models/Interview.js";
import { generateQuestion, evaluateAnswer, summarizeInterview, generateHint } from "../services/ai.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB max
  fileFilter: (_req, file, cb) => {
    const isPdf =
      file.mimetype === "application/pdf" ||
      file.originalname.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      return cb(new Error("Only PDF files are allowed (max 3MB)."));
    }
    cb(null, true);
  },
});

// Parse uploaded PDF resume into clean text
router.post("/parse-resume", (req, res, next) => {
  upload.single("resume")(req, res, async (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "PDF file is too large. Maximum size is 3MB." });
      }
      return res.status(400).json({ error: err.message || "Invalid file upload." });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Please select a PDF file to upload." });
    }

    let parser;
    try {
      parser = new PDFParse({ data: req.file.buffer });
      const result = await parser.getText();
      const cleaned = (result.text || "")
        .replace(/--\s*\d+\s+of\s+\d+\s*--/g, "")
        .replace(/\r/g, "")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      if (!cleaned) {
        return res.status(400).json({
          error: "Could not extract text from this PDF (it may be a scanned image). Please paste your resume text below.",
        });
      }

      res.json({
        text: cleaned.slice(0, 4000),
        fileName: req.file.originalname,
        chars: cleaned.length,
      });
    } catch (e) {
      console.error("PDF parse error:", e);
      return res.status(400).json({
        error: "Failed to read PDF file. Please ensure it is a valid, unencrypted PDF.",
      });
    } finally {
      if (parser) {
        try {
          await parser.destroy();
        } catch (_) {}
      }
    }
  });
});

// Start: naya interview + pehla sawaal
router.post("/start", async (req, res, next) => {
  try {
    const {
      role,
      companyStyle = "General / Standard",
      focusTopic = "",
      difficulty = "medium",
      language = "English",
      totalQuestions = 5,
      isTimed = false,
      resume = "",
      jobDescription = "",
    } = req.body;
    if (!role) return res.status(400).json({ error: "role is required" });

    const userId = req.headers["x-user-id"] || req.body.userId || "anonymous";
    const cleanTopic = String(focusTopic || "").trim().slice(0, 120);

    const question = await generateQuestion({
      role,
      companyStyle,
      focusTopic: cleanTopic,
      difficulty,
      language,
      resume,
      jobDescription,
      turns: [],
    });
    const interview = await Interview.create({
      userId,
      role,
      companyStyle,
      focusTopic: cleanTopic,
      difficulty,
      language,
      isTimed: Boolean(isTimed),
      resume,
      jobDescription,
      totalQuestions: Math.min(Math.max(Number(totalQuestions), 1), 10),
      turns: [{ question }],
    });
    res.json({ id: interview._id, question, index: 0, total: interview.totalQuestions });
  } catch (e) {
    next(e);
  }
});

// Answer: evaluate + agla sawaal (ya summary agar interview khatam)
router.post("/:id/answer", async (req, res, next) => {
  try {
    const { answer } = req.body;
    if (!answer?.trim()) return res.status(400).json({ error: "answer is required" });

    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ error: "Interview not found" });
    if (interview.status === "done") return res.status(400).json({ error: "Interview already finished" });

    const current = interview.turns[interview.turns.length - 1];
    current.answer = answer.trim();
    current.evaluation = await evaluateAnswer({
      role: interview.role,
      companyStyle: interview.companyStyle,
      focusTopic: interview.focusTopic,
      difficulty: interview.difficulty,
      language: interview.language,
      resume: interview.resume,
      jobDescription: interview.jobDescription,
      question: current.question,
      answer: current.answer,
    });

    const finished = interview.turns.length >= interview.totalQuestions;
    let nextQuestion = null;

    if (finished) {
      interview.status = "done";
      interview.summary = await summarizeInterview(interview);
    } else {
      nextQuestion = await generateQuestion({
        role: interview.role,
        companyStyle: interview.companyStyle,
        focusTopic: interview.focusTopic,
        difficulty: interview.difficulty,
        language: interview.language,
        resume: interview.resume,
        jobDescription: interview.jobDescription,
        turns: interview.turns,
      });
      interview.turns.push({ question: nextQuestion });
    }

    await interview.save();
    res.json({
      evaluation: current.evaluation,
      nextQuestion,
      index: interview.turns.length - 1,
      done: finished,
    });
  } catch (e) {
    next(e);
  }
});

// Hint: candidate ko guidance hint dena
router.post("/:id/hint", async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ error: "Interview not found" });
    const current = interview.turns[interview.turns.length - 1];
    const hint = await generateHint({
      role: interview.role,
      language: interview.language,
      question: current.question,
    });
    res.json({ hint });
  } catch (e) {
    next(e);
  }
});

// Sync: merge current device interviews into target Sync Code
router.post("/sync", async (req, res, next) => {
  try {
    const currentUserId = req.headers["x-user-id"];
    const targetUserId = String(req.body?.targetUserId || "").trim();

    if (!targetUserId || targetUserId.length < 6 || targetUserId.length > 80) {
      return res.status(400).json({ error: "Please enter a valid Sync Code." });
    }

    let mergedCount = 0;
    if (currentUserId && currentUserId !== targetUserId && currentUserId !== "anon") {
      const result = await Interview.updateMany(
        { userId: currentUserId },
        { $set: { userId: targetUserId } }
      );
      mergedCount = result.modifiedCount || 0;
    }

    res.json({ syncedUserId: targetUserId, mergedCount });
  } catch (e) {
    next(e);
  }
});

// History list - user-specific private history
router.get("/", async (req, res, next) => {
  try {
    const userId = req.headers["x-user-id"] || req.query.userId;
    // Only return interviews matching this specific user
    const filter = userId ? { userId } : { _id: null };

    const list = await Interview.find(filter, "role companyStyle focusTopic difficulty status summary.overallScore createdAt")
      .sort({ createdAt: -1 })
      .limit(30);
    res.json(list);
  } catch (e) {
    next(e);
  }
});

// Single interview (report page ke liye)
router.get("/:id", async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ error: "Not found" });
    res.json(interview);
  } catch (e) {
    next(e);
  }
});

export default router;

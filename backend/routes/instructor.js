
const express = require("express");
const jwt = require("jsonwebtoken");
const util = require("util");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const db = require("../config/db");
const { GoogleGenAI } = require("@google/genai");

const router = express.Router();
const query = util.promisify(db.query).bind(db);

// ========================================
// MATERIAL FILE UPLOAD CONFIGURATION
// ========================================

const uploadDir = path.join(__dirname, "../uploads/materials");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1E9) +
      ".pdf";

    cb(null, uniqueName);
  }
});

// ========================================
// PDF ONLY FILE FILTER
// ========================================

const allowedExtensions = [".pdf"];
const allowedMimeTypes = ["application/pdf"];

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  console.log("File received:", file.originalname);
  console.log("File MIME type:", file.mimetype);

  if (
    allowedExtensions.includes(extension) &&
    allowedMimeTypes.includes(file.mimetype)
  ) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1
  }
});

// ========================================
// INSTRUCTOR AUTHENTICATION
// ========================================

const verifyInstructor = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Please login first"
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "instructor") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Instructor only."
      });
    }

    req.user = decoded;
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};

router.use(verifyInstructor);

// ========================================
// CHECK INSTRUCTOR COURSE ACCESS
// ========================================

const checkCourseAccess = async (courseId, instructorId) => {
  const courses = await query(
    `SELECT id, course_name, description, duration
     FROM courses
     WHERE id = ? AND instructor_id = ?`,
    [courseId, instructorId]
  );

  return courses.length > 0;
};

// ========================================
// AI QUESTION GENERATION USING GEMINI
// ========================================

router.post("/generate-questions", async (req, res) => {
  try {
    const {
      courseId,
      topic,
      difficulty,
      count
    } = req.body;

    // Validate input
    if (
      !courseId ||
      typeof topic !== "string" ||
      !topic.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Course and topic are required."
      });
    }

    const allowedDifficulties = ["Easy", "Medium", "Hard"];

    if (!allowedDifficulties.includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: "Invalid difficulty level."
      });
    }

    const questionCount = Number(count);

    if (
      !Number.isInteger(questionCount) ||
      questionCount < 1 ||
      questionCount > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "Question count must be between 1 and 20."
      });
    }

    // Check API key
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is missing in backend .env file."
      });
    }

    // Verify instructor owns the assigned course
    const hasAccess = await checkCourseAccess(
      courseId,
      req.user.id
    );

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "This course is not assigned to you."
      });
    }

    // Initialize Gemini
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const prompt = `
You are an expert educational assessment question creator.

Generate exactly ${questionCount} multiple-choice questions.

Course ID: ${courseId}
Topic: ${topic.trim()}
Difficulty: ${difficulty}

Requirements:
1. Generate questions relevant to the given topic.
2. Each question must have exactly four options.
3. Only one option must be correct.
4. Avoid duplicate questions.
5. Use clear educational language.
6. Provide the correct answer as A, B, C or D.
7. Include a short explanation.
8. Do not include markdown formatting.
9. Return exactly ${questionCount} questions.

Return valid JSON in this format:

{
  "questions": [
    {
      "question": "Question text",
      "options": {
        "A": "Option one",
        "B": "Option two",
        "C": "Option three",
        "D": "Option four"
      },
      "answer": "B",
      "explanation": "Explanation"
    }
  ]
}
`;

    // ========================================
    // GEMINI MODEL FALLBACK WITH RETRIES
    // ========================================

    // Try each model if the previous one is unavailable.
    const models = [
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-3-flash-preview"
    ];

    let response = null;
    let lastError = null;

    for (const model of models) {
      console.log(`Trying Gemini model: ${model}`);

      // Maximum 3 attempts for each model
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(
            `Model: ${model}, Attempt: ${attempt}`
          );

          response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              responseMimeType: "application/json"
            }
          });

          if (!response || !response.text) {
            throw new Error("Gemini returned an empty response.");
          }

          console.log(
            `Questions generated successfully using ${model}`
          );

          break;

        } catch (error) {
          lastError = error;
          response = null;

          const status = Number(error.status || error.code);

          console.error("Gemini error:", {
            model,
            attempt,
            status,
            message: error.message
          });

          // Retry temporary errors
          if ([408, 429, 500, 502, 503, 504].includes(status)) {
            if (attempt < 3) {
              const delay = 2000 * Math.pow(2, attempt - 1);

              console.log(
                `Retrying in ${delay / 1000} seconds...`
              );

              await new Promise(resolve =>
                setTimeout(resolve, delay)
              );

              continue;
            }

            console.log(
              `${model} failed after 3 attempts. Trying next model...`
            );

            break;
          }

          // Do not retry permanent errors
          throw error;
        }
      }

      if (response) {
        break;
      }
    }

    if (!response) {
      throw lastError || new Error(
        "All Gemini models are currently unavailable."
      );
    }

    // ========================================
    // PARSE AI RESPONSE
    // ========================================

    const generatedData = JSON.parse(response.text);

    if (
      !generatedData.questions ||
      !Array.isArray(generatedData.questions) ||
      generatedData.questions.length !== questionCount
    ) {
      throw new Error(
        "AI returned an invalid number of questions."
      );
    }

    // ========================================
    // VALIDATE EACH QUESTION
    // ========================================

    const questions = generatedData.questions.map(
      (item, index) => {
        const options = ["A", "B", "C", "D"];

        if (
          !item.question ||
          typeof item.question !== "string" ||
          !item.options ||
          !options.every(
            key =>
              typeof item.options[key] === "string" &&
              item.options[key].trim()
          ) ||
          !options.includes(
            String(item.answer).toUpperCase()
          )
        ) {
          throw new Error(
            `AI generated an invalid question at position ${index + 1}.`
          );
        }

        return {
          id: index + 1,
          question: item.question,
          options: options.map(
            key => item.options[key]
          ),
          answer: String(item.answer).toUpperCase(),
          explanation: item.explanation || "",
          status: "Pending"
        };
      }
    );

    res.json({
      success: true,
      message: "AI questions generated successfully.",
      questions
    });

  } catch (error) {
    const status = Number(error.status || error.code);

    console.error(
      "Gemini question generation error:",
      {
        status,
        message: error.message
      }
    );

    let message = "Unable to generate questions. Please try again.";
    let responseStatus = 500;

    if ([500, 502, 503, 504].includes(status)) {
      message =
        "Gemini is temporarily overloaded. Please wait a few seconds and try again.";

      responseStatus = 503;

    } else if (status === 429) {
      message =
        "Gemini request limit reached. Please try again later.";

      responseStatus = 429;

    } else if (status === 404) {
      message =
        "The Gemini model is currently unavailable. Please check the model configuration.";

      responseStatus = 503;

    } else if (status === 401 || status === 403) {
      message =
        "Gemini API authentication failed. Please check your API configuration.";

      responseStatus = status;

    } else if (error instanceof SyntaxError) {
      message =
        "Gemini returned an invalid response. Please generate the questions again.";
    }

    return res.status(responseStatus).json({
      success: false,
      message
    });
  }
});

// ========================================
// GET ASSIGNED COURSES
// ========================================

router.get("/courses", async (req, res) => {
  try {
    const courses = await query(
      `SELECT
          c.id,
          c.course_name,
          c.description,
          c.duration,
          c.created_at,
          COUNT(e.id) AS total_students
       FROM courses c
       LEFT JOIN enrollments e ON c.id = e.course_id
       WHERE c.instructor_id = ?
       GROUP BY c.id
       ORDER BY c.id DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      courses
    });

  } catch (error) {
    console.error("Instructor courses error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch assigned courses"
    });
  }
});

// ========================================
// GET STUDENTS ENROLLED IN A COURSE
// ========================================

router.get("/courses/:courseId/students", async (req, res) => {
  try {
    const { courseId } = req.params;

    const hasAccess = await checkCourseAccess(
      courseId,
      req.user.id
    );

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "This course is not assigned to you"
      });
    }

    const students = await query(
      `SELECT u.id, u.name, u.email, e.enrolled_at
       FROM enrollments e
       INNER JOIN users u ON e.student_id = u.id
       WHERE e.course_id = ? AND u.role = 'student'
       ORDER BY u.name`,
      [courseId]
    );

    res.json({
      success: true,
      students
    });

  } catch (error) {
    console.error("Course students error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch students"
    });
  }
});

// ========================================
// GET COURSE TOPICS
// ========================================

router.get("/courses/:courseId/topics", async (req, res) => {
  try {
    const { courseId } = req.params;

    const hasAccess = await checkCourseAccess(
      courseId,
      req.user.id
    );

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "This course is not assigned to you"
      });
    }

    const topics = await query(
      `SELECT
          id,
          course_id,
          instructor_id,
          topic_name,
          description,
          created_at
       FROM course_topics
       WHERE course_id = ? AND instructor_id = ?
       ORDER BY id DESC`,
      [courseId, req.user.id]
    );

    res.json({
      success: true,
      topics
    });

  } catch (error) {
    console.error("Fetch topics error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch topics"
    });
  }
});

// ========================================
// ADD COURSE TOPIC
// ========================================

router.post("/courses/:courseId/topics", async (req, res) => {
  try {
    const { courseId } = req.params;
    const { topic_name, description } = req.body;

    if (!topic_name || !topic_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Topic name is required"
      });
    }

    const hasAccess = await checkCourseAccess(
      courseId,
      req.user.id
    );

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "This course is not assigned to you"
      });
    }

    const result = await query(
      `INSERT INTO course_topics
       (course_id, instructor_id, topic_name, description)
       VALUES (?, ?, ?, ?)`,
      [
        courseId,
        req.user.id,
        topic_name.trim(),
        description?.trim() || null
      ]
    );

    res.status(201).json({
      success: true,
      message: "Topic added successfully",
      topicId: result.insertId
    });

  } catch (error) {
    console.error("Add topic error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to add topic"
    });
  }
});

// ========================================
// GET COURSE MATERIALS
// ========================================

router.get("/courses/:courseId/materials", async (req, res) => {
  try {
    const { courseId } = req.params;

    const hasAccess = await checkCourseAccess(
      courseId,
      req.user.id
    );

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "This course is not assigned to you"
      });
    }

    const materials = await query(
      `SELECT
          id,
          course_id,
          instructor_id,
          title,
          file_path,
          created_at
       FROM materials
       WHERE course_id = ? AND instructor_id = ?
       ORDER BY id DESC`,
      [courseId, req.user.id]
    );

    res.json({
      success: true,
      materials
    });

  } catch (error) {
    console.error("Fetch materials error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch materials"
    });
  }
});

// ========================================
// VERIFY ACTUAL PDF FILE CONTENT
// ========================================

const isValidPDF = (filePath) => {
  let fileDescriptor;

  try {
    const fileBuffer = Buffer.alloc(5);

    fileDescriptor = fs.openSync(filePath, "r");

    const bytesRead = fs.readSync(
      fileDescriptor,
      fileBuffer,
      0,
      5,
      0
    );

    return (
      bytesRead === 5 &&
      fileBuffer.toString("utf8") === "%PDF-"
    );

  } catch (error) {
    console.error("PDF validation error:", error);
    return false;

  } finally {
    if (fileDescriptor !== undefined) {
      fs.closeSync(fileDescriptor);
    }
  }
};

// ========================================
// ADD COURSE MATERIAL - PDF ONLY
// ========================================

router.post(
  "/courses/:courseId/materials",

  (req, res, next) => {
    upload.single("file")(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      next();
    });
  },

  async (req, res) => {
    let savedFilePath = null;

    try {
      const { courseId } = req.params;
      const { title } = req.body;

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a PDF file"
        });
      }

      savedFilePath = req.file.path;

      if (!title || !title.trim()) {
        fs.unlinkSync(savedFilePath);
        savedFilePath = null;

        return res.status(400).json({
          success: false,
          message: "Material title is required"
        });
      }

      // Check actual PDF content
      if (!isValidPDF(savedFilePath)) {
        fs.unlinkSync(savedFilePath);
        savedFilePath = null;

        return res.status(400).json({
          success: false,
          message: "Invalid file. Only genuine PDF files are allowed."
        });
      }

      // Check instructor course access
      const hasAccess = await checkCourseAccess(
        courseId,
        req.user.id
      );

      if (!hasAccess) {
        fs.unlinkSync(savedFilePath);
        savedFilePath = null;

        return res.status(403).json({
          success: false,
          message: "This course is not assigned to you"
        });
      }

      const filePath = `/uploads/materials/${req.file.filename}`;

      const result = await query(
        `INSERT INTO materials
         (course_id, instructor_id, title, file_path)
         VALUES (?, ?, ?, ?)`,
        [
          courseId,
          req.user.id,
          title.trim(),
          filePath
        ]
      );

      savedFilePath = null;

      res.status(201).json({
        success: true,
        message: "PDF material uploaded successfully",
        materialId: result.insertId,
        file_path: filePath
      });

    } catch (error) {
      console.error("Material upload error:", error);

      if (savedFilePath && fs.existsSync(savedFilePath)) {
        fs.unlinkSync(savedFilePath);
      }

      res.status(500).json({
        success: false,
        message: "Unable to upload material"
      });
    }
  }
);

// ========================================
// DELETE COURSE MATERIAL
// ========================================

router.delete("/materials/:materialId", async (req, res) => {
  try {
    const { materialId } = req.params;

    const materials = await query(
      `SELECT id, file_path
       FROM materials
       WHERE id = ? AND instructor_id = ?`,
      [materialId, req.user.id]
    );

    if (materials.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Material not found or access denied"
      });
    }

    const material = materials[0];

    await query(
      `DELETE FROM materials
       WHERE id = ? AND instructor_id = ?`,
      [materialId, req.user.id]
    );

    if (material.file_path) {
      const filename = path.basename(material.file_path);
      const fullPath = path.join(uploadDir, filename);

      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }

    res.json({
      success: true,
      message: "Material deleted successfully"
    });

  } catch (error) {
    console.error("Delete material error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete material"
    });
  }
});

// ========================================
// SAVE ASSESSMENT AND GENERATED QUESTIONS
// ========================================

router.post("/assessments", async (req, res) => {
  const instructorId = req.user.id;

  const {
    courseId,
    title,
    duration,
    totalMarks,
    status,
    questions
  } = req.body;

  let transactionStarted = false;

  try {
    // Validate assessment details
    if (
      !courseId ||
      !title?.trim() ||
      !duration ||
      !totalMarks ||
      !Array.isArray(questions) ||
      questions.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all assessment details and questions."
      });
    }

    if (
      !Number.isInteger(Number(courseId)) ||
      Number(duration) <= 0 ||
      Number(totalMarks) <= 0 ||
      !Number.isInteger(Number(duration)) ||
      !Number.isInteger(Number(totalMarks)) ||
      title.trim().length > 200
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment details."
      });
    }

    if (questions.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Maximum 20 questions are allowed."
      });
    }

    const assessmentStatus =
      status === "Published" ? "Published" : "Draft";

    // Verify that the course belongs to this instructor
    const courses = await query(
      `SELECT id FROM courses
       WHERE id = ? AND instructor_id = ?`,
      [courseId, instructorId]
    );

    if (courses.length === 0) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this course."
      });
    }

    // Validate all questions before starting transaction
    for (const question of questions) {
      if (
        !question.question?.trim() ||
        !Array.isArray(question.options) ||
        question.options.length !== 4 ||
        question.options.some(option => !String(option).trim()) ||
        !["A", "B", "C", "D"].includes(
          String(question.answer).toUpperCase()
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "One or more questions have invalid details."
        });
      }

      if (question.question.trim().length > 60000) {
        return res.status(400).json({
          success: false,
          message: "A question is too long."
        });
      }

      if (question.options.some(option => String(option).length > 500)) {
        return res.status(400).json({
          success: false,
          message: "An answer option is too long."
        });
      }
    }

    await util.promisify(db.beginTransaction).bind(db)();
    transactionStarted = true;

    // Create assessment
    const assessmentResult = await query(
      `INSERT INTO assessments
       (course_id, instructor_id, title, duration_minutes,
        total_marks, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        courseId,
        instructorId,
        title.trim(),
        Number(duration),
        Number(totalMarks),
        assessmentStatus
      ]
    );

    const assessmentId = assessmentResult.insertId;

    // Distribute total marks across questions
    const baseMarks = Math.floor(
      Number(totalMarks) / questions.length
    );

    const remainder = Number(totalMarks) % questions.length;

    // Save questions and link them to assessment
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];

      const questionResult = await query(
        `INSERT INTO questions
         (course_id, instructor_id, question_text,
          option_a, option_b, option_c, option_d,
          correct_answer, difficulty, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Approved')`,
        [
          courseId,
          instructorId,
          question.question.trim(),
          question.options[0],
          question.options[1],
          question.options[2],
          question.options[3],
          String(question.answer).toUpperCase(),
          ["Easy", "Medium", "Hard"].includes(question.difficulty)
            ? question.difficulty
            : "Medium"
        ]
      );

      const questionMarks = baseMarks + (i < remainder ? 1 : 0);

      await query(
        `INSERT INTO assessment_questions
         (assessment_id, question_id, marks)
         VALUES (?, ?, ?)`,
        [
          assessmentId,
          questionResult.insertId,
          questionMarks
        ]
      );
    }

    await util.promisify(db.commit).bind(db)();
    transactionStarted = false;

    res.status(201).json({
      success: true,
      message:
        assessmentStatus === "Published"
          ? "Assessment published successfully!"
          : "Assessment saved as draft successfully!",
      assessmentId,
      status: assessmentStatus
    });

  } catch (error) {
    if (transactionStarted) {
      await util.promisify(db.rollback).bind(db)();
    }

    console.error("Save assessment error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to save assessment."
    });
  }
});

// ========================================
// GET INSTRUCTOR STUDENT PERFORMANCE
// ========================================

router.get("/performance", async (req, res) => {
  try {
    const instructorId = req.user.id;

    // Get all students enrolled in this instructor's courses
    const students = await query(
      `SELECT
          u.id AS student_id,
          u.name AS student_name,
          u.email,
          GROUP_CONCAT(
            DISTINCT c.course_name
            ORDER BY c.course_name
            SEPARATOR ', '
          ) AS courses,
          COUNT(DISTINCT at.id) AS attempted,
          COALESCE(
            ROUND(
              AVG(
                CASE
                  WHEN at.id IS NOT NULL AND a.total_marks > 0
                  THEN (at.score / a.total_marks) * 100
                END
              )
            ), 0
          ) AS average,
          COALESCE(
            ROUND(
              MAX(
                CASE
                  WHEN at.id IS NOT NULL AND a.total_marks > 0
                  THEN (at.score / a.total_marks) * 100
                END
              )
            ), 0
          ) AS highest
       FROM enrollments e
       INNER JOIN courses c
         ON e.course_id = c.id
       INNER JOIN users u
         ON e.student_id = u.id
       LEFT JOIN assessments a
         ON a.course_id = c.id
         AND a.instructor_id = ?
         AND a.status = 'Published'
       LEFT JOIN attempts at
         ON at.assessment_id = a.id
         AND at.student_id = u.id
       WHERE c.instructor_id = ?
         AND u.role = 'student'
       GROUP BY u.id, u.name, u.email
       ORDER BY u.name`,
      [instructorId, instructorId]
    );

    // Get individual assessment results
    const attempts = await query(
      `SELECT
          at.id AS attempt_id,
          at.student_id,
          u.name AS student_name,
          u.email,
          a.id AS assessment_id,
          a.title AS assessment_title,
          a.total_marks,
          at.score,
          ROUND(
            (at.score / NULLIF(a.total_marks, 0)) * 100
          ) AS percentage,
          c.id AS course_id,
          c.course_name,
          at.submitted_at
       FROM attempts at
       INNER JOIN assessments a
         ON at.assessment_id = a.id
       INNER JOIN users u
         ON at.student_id = u.id
       INNER JOIN courses c
         ON a.course_id = c.id
       INNER JOIN enrollments e
         ON e.student_id = at.student_id
         AND e.course_id = a.course_id
       WHERE a.instructor_id = ?
         AND a.status = 'Published'
         AND u.role = 'student'
       ORDER BY at.submitted_at DESC`,
      [instructorId]
    );

    res.json({
      success: true,
      students,
      attempts
    });

  } catch (error) {
    console.error("Instructor performance error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch student performance"
    });
  }
});

// ========================================
// GET INSTRUCTOR ASSESSMENT COUNT
// ========================================

router.get("/assessments/count", async (req, res) => {
  try {
    const result = await query(
      `SELECT COUNT(*) AS total
       FROM assessments
       WHERE instructor_id = ?`,
      [req.user.id]
    );

    res.json({
      success: true,
      count: Number(result[0].total)
    });

  } catch (error) {
    console.error("Assessment count error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch assessment count"
    });
  }
});

// ========================================
// GET INSTRUCTOR ASSESSMENT COUNT
// ========================================

router.get("/assessment-count", async (req, res) => {
  try {
    const result = await query(
      `SELECT COUNT(*) AS total
       FROM assessments
       WHERE instructor_id = ?`,
      [req.user.id]
    );

    res.json({
      success: true,
      total: Number(result[0].total || 0)
    });

  } catch (error) {
    console.error("Assessment count error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch assessment count"
    });
  }
});

// ========================================
// EXPORT ROUTER
// ========================================

module.exports = router;


const express = require("express");
const jwt = require("jsonwebtoken");
const util = require("util");
const db = require("../config/db");

const router = express.Router();

const query = util.promisify(db.query).bind(db);
const beginTransaction = util.promisify(db.beginTransaction).bind(db);
const commit = util.promisify(db.commit).bind(db);
const rollback = util.promisify(db.rollback).bind(db);

// ========================================
// VERIFY STUDENT AUTHENTICATION
// ========================================
const verifyStudent = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Student access only"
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

// ========================================
// GET COURSES ASSIGNED TO STUDENT
// ========================================
router.get("/courses", verifyStudent, async (req, res) => {
  try {
    const studentId = req.user.id;

    const courses = await query(
      `SELECT
        c.id,
        c.course_name,
        c.description,
        c.duration,
        u.name AS instructor_name
       FROM enrollments e
       INNER JOIN courses c ON e.course_id = c.id
       LEFT JOIN users u ON c.instructor_id = u.id
       WHERE e.student_id = ?
       ORDER BY e.enrolled_at DESC`,
      [studentId]
    );

    const topics = await query(
      `SELECT ct.course_id, ct.topic_name
       FROM course_topics ct
       INNER JOIN enrollments e ON ct.course_id = e.course_id
       WHERE e.student_id = ?
       ORDER BY ct.id`,
      [studentId]
    );

    const formattedCourses = courses.map(course => ({
      ...course,
      topics: topics
        .filter(t => Number(t.course_id) === Number(course.id))
        .map(t => t.topic_name)
    }));

    res.json({
      success: true,
      courses: formattedCourses
    });

  } catch (error) {
    console.error("Student courses error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch assigned courses"
    });
  }
});

// ========================================
// GET LEARNING MATERIALS
// All enrolled courses OR selected course
// ========================================
router.get("/materials", verifyStudent, async (req, res) => {
  try {
    const studentId = req.user.id;

    // Read optional courseId from URL
    const courseId = req.query.courseId
      ? Number(req.query.courseId)
      : null;

    // Validate course ID
    if (
      courseId !== null &&
      (!Number.isInteger(courseId) || courseId <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID"
      });
    }

    let sql = `
      SELECT
        m.id,
        m.title,
        m.file_path,
        m.created_at,
        m.course_id,
        c.course_name,
        u.name AS instructor_name
      FROM materials m
      INNER JOIN enrollments e
        ON m.course_id = e.course_id
      INNER JOIN courses c
        ON m.course_id = c.id
      LEFT JOIN users u
        ON m.instructor_id = u.id
      WHERE e.student_id = ?
    `;

    const params = [studentId];

    // Apply selected course filter when provided
    if (courseId !== null) {
      sql += ` AND m.course_id = ?`;
      params.push(courseId);
    }

    sql += ` ORDER BY m.created_at DESC`;

    const materials = await query(sql, params);

    res.json({
      success: true,
      materials
    });

  } catch (error) {
    console.error("Student materials error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch learning materials"
    });
  }
});

// ========================================
// GET PUBLISHED ASSESSMENTS
// ========================================
router.get("/assessments", verifyStudent, async (req, res) => {
  try {
    const assessments = await query(
      `SELECT
        a.id,
        a.title,
        a.course_id,
        a.duration_minutes,
        a.total_marks,
        a.status,
        a.created_at,
        c.course_name,
        u.name AS instructor_name,
        at.id AS attempt_id,
        at.score,
        at.submitted_at
       FROM enrollments e
       INNER JOIN assessments a ON e.course_id = a.course_id
       INNER JOIN courses c ON a.course_id = c.id
       LEFT JOIN users u ON a.instructor_id = u.id
       LEFT JOIN attempts at
         ON at.assessment_id = a.id
         AND at.student_id = e.student_id
       WHERE e.student_id = ?
         AND a.status = 'Published'
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );

    res.json({ success: true, assessments });

  } catch (error) {
    console.error("Student assessments error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch assessments"
    });
  }
});

// ========================================
// GET ASSESSMENT AND RESTORE SESSION
// ========================================
router.get("/assessments/:id", verifyStudent, async (req, res) => {
  try {
    const studentId = req.user.id;
    const assessmentId = Number(req.params.id);

    if (!Number.isInteger(assessmentId) || assessmentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID"
      });
    }

    const assessments = await query(
      `SELECT
        a.id,
        a.title,
        a.course_id,
        a.duration_minutes,
        a.total_marks,
        c.course_name
       FROM assessments a
       INNER JOIN courses c ON a.course_id = c.id
       INNER JOIN enrollments e ON e.course_id = a.course_id
       WHERE a.id = ?
         AND e.student_id = ?
         AND a.status = 'Published'`,
      [assessmentId, studentId]
    );

    if (!assessments.length) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found or you are not enrolled"
      });
    }

    const existingAttempt = await query(
      `SELECT id FROM attempts
       WHERE assessment_id = ? AND student_id = ?`,
      [assessmentId, studentId]
    );

    if (existingAttempt.length) {
      return res.status(409).json({
        success: false,
        message: "You have already attempted this assessment"
      });
    }

    const questions = await query(
      `SELECT
        q.id,
        q.question_text,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.difficulty,
        aq.marks
       FROM assessment_questions aq
       INNER JOIN questions q ON aq.question_id = q.id
       WHERE aq.assessment_id = ?
       ORDER BY aq.id`,
      [assessmentId]
    );

    if (!questions.length) {
      return res.status(400).json({
        success: false,
        message: "This assessment has no questions"
      });
    }

    await query(
      `INSERT IGNORE INTO assessment_sessions
       (assessment_id, student_id, started_at, expires_at)
       SELECT id, ?, NOW(),
         DATE_ADD(NOW(), INTERVAL duration_minutes MINUTE)
       FROM assessments
       WHERE id = ?`,
      [studentId, assessmentId]
    );

    const sessions = await query(
      `SELECT
        id,
        started_at,
        expires_at,
        UNIX_TIMESTAMP(expires_at) * 1000 AS expires_at_ms,
        status,
        (expires_at > NOW()) AS has_time
       FROM assessment_sessions
       WHERE assessment_id = ? AND student_id = ?`,
      [assessmentId, studentId]
    );

    if (!sessions.length || sessions[0].status !== "in_progress") {
      return res.status(409).json({
        success: false,
        message: "Assessment session is unavailable or completed"
      });
    }

    const savedAnswers = await query(
      `SELECT question_id, selected_answer
       FROM assessment_session_answers
       WHERE session_id = ?`,
      [sessions[0].id]
    );

    await query(
      `INSERT IGNORE INTO assessment_session_violations
       (session_id, violation_count)
       VALUES (?, 0)`,
      [sessions[0].id]
    );

    const violationRows = await query(
      `SELECT violation_count
       FROM assessment_session_violations
       WHERE session_id = ?`,
      [sessions[0].id]
    );

    const violationCount = Number(
      violationRows[0]?.violation_count || 0
    );

    res.json({
      success: true,
      assessment: assessments[0],
      questions,
      session: sessions[0],
      savedAnswers,
      violationCount,
      maxViolations: 3,
      shouldSubmit: violationCount >= 3
    });

  } catch (error) {
    console.error("Get assessment error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load assessment"
    });
  }
});

// ========================================
// SAVE OR UPDATE STUDENT ANSWER
// ========================================
router.put("/assessments/:id/answers", verifyStudent, async (req, res) => {
  try {
    const studentId = req.user.id;
    const assessmentId = Number(req.params.id);
    const questionId = Number(req.body.question_id);

    const selected = String(
      req.body.selected_answer || ""
    ).toUpperCase();

    if (
      !Number.isInteger(assessmentId) ||
      assessmentId <= 0 ||
      !Number.isInteger(questionId) ||
      questionId <= 0 ||
      !["A", "B", "C", "D"].includes(selected)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid answer details"
      });
    }

    const sessions = await query(
      `SELECT id, status, (expires_at > NOW()) AS has_time
       FROM assessment_sessions
       WHERE assessment_id = ? AND student_id = ?`,
      [assessmentId, studentId]
    );

    if (
      !sessions.length ||
      sessions[0].status !== "in_progress" ||
      Number(sessions[0].has_time) !== 1
    ) {
      return res.status(403).json({
        success: false,
        message: "Assessment time has expired or session is unavailable"
      });
    }

    const validQuestion = await query(
      `SELECT question_id
       FROM assessment_questions
       WHERE assessment_id = ? AND question_id = ?`,
      [assessmentId, questionId]
    );

    if (!validQuestion.length) {
      return res.status(400).json({
        success: false,
        message: "Question does not belong to this assessment"
      });
    }

    await query(
      `INSERT INTO assessment_session_answers
       (session_id, question_id, selected_answer)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
       selected_answer = VALUES(selected_answer)`,
      [sessions[0].id, questionId, selected]
    );

    res.json({
      success: true,
      message: "Answer saved successfully"
    });

  } catch (error) {
    console.error("Save answer error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to save answer"
    });
  }
});

// ========================================
// RECORD FULL-SCREEN EXIT VIOLATIONS
// ========================================
router.post("/assessments/:id/violation", verifyStudent, async (req, res) => {
  try {
    const assessmentId = Number(req.params.id);

    if (!Number.isInteger(assessmentId) || assessmentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID"
      });
    }

    const sessions = await query(
      `SELECT id, status, (expires_at > NOW()) AS has_time
       FROM assessment_sessions
       WHERE assessment_id = ? AND student_id = ?`,
      [assessmentId, req.user.id]
    );

    if (!sessions.length || sessions[0].status !== "in_progress") {
      return res.status(403).json({
        success: false,
        message: "Assessment session is unavailable"
      });
    }

    if (Number(sessions[0].has_time) !== 1) {
      return res.status(403).json({
        success: false,
        message: "Assessment time has expired"
      });
    }

    const sessionId = sessions[0].id;

    await query(
      `INSERT IGNORE INTO assessment_session_violations
       (session_id, violation_count)
       VALUES (?, 0)`,
      [sessionId]
    );

    await query(
      `UPDATE assessment_session_violations
       SET violation_count = violation_count + 1
       WHERE session_id = ?`,
      [sessionId]
    );

    const rows = await query(
      `SELECT violation_count
       FROM assessment_session_violations
       WHERE session_id = ?`,
      [sessionId]
    );

    const violationCount = Number(rows[0].violation_count);
    const shouldSubmit = violationCount >= 3;

    res.json({
      success: true,
      violationCount,
      maxViolations: 3,
      shouldSubmit,
      message: shouldSubmit
        ? "Maximum full-screen exits reached. Assessment must be submitted."
        : `Warning ${violationCount}/3: Please remain in full-screen mode.`
    });

  } catch (error) {
    console.error("Full-screen violation error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to record full-screen violation"
    });
  }
});

// ========================================
// SUBMIT ASSESSMENT
// Includes topic-wise calculation
// ========================================
router.post("/assessments/:id/submit", verifyStudent, async (req, res) => {
  const studentId = req.user.id;
  const assessmentId = Number(req.params.id);

  const submittedAnswers = Array.isArray(req.body?.answers)
    ? req.body.answers
    : [];

  if (!Number.isInteger(assessmentId) || assessmentId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid assessment ID"
    });
  }

  let transactionStarted = false;

  try {
    const assessments = await query(
      `SELECT a.id
       FROM assessments a
       INNER JOIN enrollments e ON e.course_id = a.course_id
       WHERE a.id = ?
         AND e.student_id = ?
         AND a.status = 'Published'`,
      [assessmentId, studentId]
    );

    if (!assessments.length) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found or unavailable"
      });
    }

    await beginTransaction();
    transactionStarted = true;

    const sessions = await query(
      `SELECT id, status, (expires_at > NOW()) AS has_time
       FROM assessment_sessions
       WHERE assessment_id = ? AND student_id = ?
       FOR UPDATE`,
      [assessmentId, studentId]
    );

    if (!sessions.length) {
      await rollback();
      transactionStarted = false;

      return res.status(403).json({
        success: false,
        message: "Assessment session not found"
      });
    }

    const session = sessions[0];

    if (session.status !== "in_progress") {
      await rollback();
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: "Assessment has already been submitted"
      });
    }

    const hasTime = Number(session.has_time) === 1;

    const questions = await query(
      `SELECT
        q.id,
        q.correct_answer,
        q.topic_id,
        aq.marks
       FROM assessment_questions aq
       INNER JOIN questions q ON aq.question_id = q.id
       WHERE aq.assessment_id = ?`,
      [assessmentId]
    );

    if (!questions.length) {
      await rollback();
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "This assessment has no questions"
      });
    }

    const questionMap = new Map(
      questions.map(q => [Number(q.id), q])
    );

    const savedAnswers = await query(
      `SELECT question_id, selected_answer
       FROM assessment_session_answers
       WHERE session_id = ?`,
      [session.id]
    );

    const answerMap = new Map();

    savedAnswers.forEach(answer => {
      answerMap.set(
        Number(answer.question_id),
        String(answer.selected_answer).toUpperCase()
      );
    });

    const submittedIds = new Set();

    for (const answer of submittedAnswers) {
      const questionId = Number(answer.question_id);

      const selected = String(
        answer.selected_answer || ""
      ).toUpperCase();

      if (
        !questionMap.has(questionId) ||
        submittedIds.has(questionId) ||
        !["A", "B", "C", "D"].includes(selected)
      ) {
        await rollback();
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message: "Invalid or duplicate answer submitted"
        });
      }

      submittedIds.add(questionId);

      if (hasTime) {
        answerMap.set(questionId, selected);

        await query(
          `INSERT INTO assessment_session_answers
           (session_id, question_id, selected_answer)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE
           selected_answer = VALUES(selected_answer)`,
          [session.id, questionId, selected]
        );
      }
    }

    const attemptResult = await query(
      `INSERT INTO attempts
       (assessment_id, student_id, score)
       VALUES (?, ?, 0)`,
      [assessmentId, studentId]
    );

    const attemptId = attemptResult.insertId;

    let score = 0;

    for (const question of questions) {
      const selected = answerMap.get(Number(question.id));

      if (!selected) continue;

      const isCorrect =
        selected === String(question.correct_answer).toUpperCase();

      if (isCorrect) {
        score += Number(question.marks);
      }

      await query(
        `INSERT INTO student_answers
         (attempt_id, question_id, selected_answer, is_correct)
         VALUES (?, ?, ?, ?)`,
        [
          attemptId,
          question.id,
          selected,
          isCorrect ? 1 : 0
        ]
      );
    }

    await query(
      `UPDATE attempts SET score = ? WHERE id = ?`,
      [score, attemptId]
    );

    // ========================================
    // CALCULATE TOPIC-WISE PERFORMANCE
    // ========================================
    const topicPerformance = await query(
      `SELECT
        q.topic_id,
        COALESCE(ct.topic_name, 'Uncategorized') AS topic_name,
        SUM(aq.marks) AS total_marks,
        SUM(
          CASE
            WHEN sa.is_correct = 1 THEN aq.marks
            ELSE 0
          END
        ) AS marks_obtained,
        COUNT(q.id) AS total_questions
       FROM assessment_questions aq
       INNER JOIN questions q ON aq.question_id = q.id
       LEFT JOIN course_topics ct ON q.topic_id = ct.id
       LEFT JOIN student_answers sa
         ON sa.question_id = q.id
         AND sa.attempt_id = ?
       WHERE aq.assessment_id = ?
       GROUP BY q.topic_id, ct.topic_name
       ORDER BY ct.topic_name`,
      [attemptId, assessmentId]
    );

    const formattedTopicPerformance = topicPerformance.map(topic => {
      const totalMarks = Number(topic.total_marks || 0);
      const marksObtained = Number(topic.marks_obtained || 0);

      const percentage = totalMarks > 0
        ? Number(((marksObtained / totalMarks) * 100).toFixed(2))
        : 0;

      return {
        topic_id: topic.topic_id,
        topic_name: topic.topic_name,
        total_questions: Number(topic.total_questions),
        marks_obtained: marksObtained,
        total_marks: totalMarks,
        percentage,
        status:
          percentage >= 80
            ? "Strong"
            : percentage >= 60
              ? "Average"
              : "Needs Improvement"
      };
    });

    await query(
      `UPDATE assessment_sessions
       SET status = ?
       WHERE id = ?`,
      [hasTime ? "submitted" : "expired", session.id]
    );

    await commit();
    transactionStarted = false;

    const totalMarks = questions.reduce(
      (total, q) => total + Number(q.marks),
      0
    );

    res.json({
      success: true,
      message: hasTime
        ? "Assessment submitted successfully"
        : "Time expired. Saved answers submitted successfully.",
      result: {
        attempt_id: attemptId,
        score,
        total_marks: totalMarks,
        topic_performance: formattedTopicPerformance
      }
    });

  } catch (error) {
    if (transactionStarted) {
      try {
        await rollback();
      } catch (rollbackError) {
        console.error("Rollback error:", rollbackError.message);
      }
    }

    console.error("Assessment submission error:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "You have already submitted this assessment"
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to submit assessment"
    });
  }
});

// ========================================
// GET STUDENT RESULTS
// ========================================
router.get("/results", verifyStudent, async (req, res) => {
  try {
    const results = await query(
      `SELECT
        at.id AS attempt_id,
        at.score,
        at.submitted_at,
        a.id AS assessment_id,
        a.title AS assessment_title,
        a.total_marks,
        c.course_name
       FROM attempts at
       INNER JOIN assessments a ON at.assessment_id = a.id
       INNER JOIN courses c ON a.course_id = c.id
       INNER JOIN enrollments e
         ON e.course_id = a.course_id
         AND e.student_id = at.student_id
       WHERE at.student_id = ?
       ORDER BY at.submitted_at DESC`,
      [req.user.id]
    );

    res.json({ success: true, results });

  } catch (error) {
    console.error("Student results error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch assessment results"
    });
  }
});

// ========================================
// GET TOPIC-WISE STUDENT PERFORMANCE
// ========================================
router.get("/topic-performance", verifyStudent, async (req, res) => {
  try {
    const studentId = req.user.id;

    const performance = await query(
      `SELECT
        q.topic_id,
        COALESCE(ct.topic_name, 'Uncategorized') AS topic_name,
        c.id AS course_id,
        c.course_name,
        SUM(aq.marks) AS total_marks,
        SUM(
          CASE
            WHEN sa.is_correct = 1 THEN aq.marks
            ELSE 0
          END
        ) AS marks_obtained,
        COUNT(q.id) AS total_questions,
        COUNT(DISTINCT at.id) AS assessments_attempted
       FROM attempts at
       INNER JOIN assessments a ON at.assessment_id = a.id
       INNER JOIN courses c ON a.course_id = c.id
       INNER JOIN assessment_questions aq
         ON aq.assessment_id = a.id
       INNER JOIN questions q ON q.id = aq.question_id
       LEFT JOIN course_topics ct ON ct.id = q.topic_id
       LEFT JOIN student_answers sa
         ON sa.attempt_id = at.id
         AND sa.question_id = q.id
       WHERE at.student_id = ?
       GROUP BY
         q.topic_id,
         ct.topic_name,
         c.id,
         c.course_name
       ORDER BY c.course_name, topic_name`,
      [studentId]
    );

    const topics = performance.map(topic => {
      const totalMarks = Number(topic.total_marks || 0);
      const obtained = Number(topic.marks_obtained || 0);

      const percentage = totalMarks > 0
        ? Number(((obtained / totalMarks) * 100).toFixed(2))
        : 0;

      return {
        topic_id: topic.topic_id,
        topic_name: topic.topic_name,
        course_id: topic.course_id,
        course_name: topic.course_name,
        total_questions: Number(topic.total_questions),
        assessments_attempted: Number(topic.assessments_attempted),
        marks_obtained: obtained,
        total_marks: totalMarks,
        percentage,
        status:
          percentage >= 80
            ? "Strong"
            : percentage >= 60
              ? "Average"
              : "Needs Improvement"
      };
    });

    const strongTopics = topics.filter(t => t.percentage >= 80);
    const weakTopics = topics.filter(t => t.percentage < 60);

    const recommendations = topics.map(topic => {
      let recommendation;

      if (topic.percentage < 60) {
        recommendation =
          `Revise ${topic.topic_name} and complete additional practice questions.`;
      } else if (topic.percentage < 80) {
        recommendation =
          `Practice more ${topic.topic_name} questions to improve your score.`;
      } else {
        recommendation =
          `Excellent performance in ${topic.topic_name}. Try advanced questions.`;
      }

      return {
        topic_id: topic.topic_id,
        topic_name: topic.topic_name,
        percentage: topic.percentage,
        recommendation
      };
    });

    const averagePerformance = topics.length
      ? Number((
          topics.reduce((sum, t) => sum + t.percentage, 0) /
          topics.length
        ).toFixed(2))
      : 0;

    res.json({
      success: true,
      message: "Topic-wise performance fetched successfully",
      summary: {
        topics_count: topics.length,
        average_performance: averagePerformance,
        strong_topics_count: strongTopics.length,
        weak_topics_count: weakTopics.length
      },
      topics,
      strong_topics: strongTopics,
      weak_topics: weakTopics,
      recommendations
    });

  } catch (error) {
    console.error("Topic performance error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch topic-wise performance"
    });
  }
});

// ========================================
// GET STUDENT NOTIFICATIONS
// ========================================
router.get("/notifications", verifyStudent, async (req, res) => {
  try {
    const notifications = await query(
      `SELECT
        a.id AS assessment_id,
        a.title,
        a.created_at,
        c.course_name,
        u.name AS instructor_name
       FROM enrollments e
       INNER JOIN assessments a ON a.course_id = e.course_id
       INNER JOIN courses c ON c.id = a.course_id
       LEFT JOIN users u ON u.id = a.instructor_id
       WHERE e.student_id = ?
         AND a.status = 'Published'
       ORDER BY a.created_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      notifications
    });

  } catch (error) {
    console.error("Student notifications error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load notifications"
    });
  }
});

module.exports = router;

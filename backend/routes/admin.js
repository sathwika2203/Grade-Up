const express = require("express");
const jwt = require("jsonwebtoken");
const util = require("util");
const bcrypt = require("bcryptjs");
const db = require("../config/db");

const router = express.Router();
const query = util.promisify(db.query).bind(db);

// ========================================
// ADMIN AUTHENTICATION
// ========================================
const verifyAdmin = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Login required"
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access only"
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
// ADMIN DASHBOARD STATISTICS
// ========================================
router.get("/stats", verifyAdmin, async (req, res) => {
  try {
    const students = await query(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'student'"
    );

    const instructors = await query(
      "SELECT COUNT(*) AS total FROM users WHERE role = 'instructor'"
    );

    const courses = await query(
      "SELECT COUNT(*) AS total FROM courses"
    );

    const assessments = await query(
      "SELECT COUNT(*) AS total FROM assessments WHERE status = 'Published'"
    );

    const stats = {
      students: Number(students[0].total),
      instructors: Number(instructors[0].total),
      courses: Number(courses[0].total),
      activeAssessments: Number(assessments[0].total)
    };

    res.json({
      success: true,
      ...stats,
      stats
    });

  } catch (error) {
    console.error("Dashboard statistics error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard statistics"
    });
  }
});

// ========================================
// GET ALL REGISTERED STUDENTS
// ========================================
router.get("/students", verifyAdmin, async (req, res) => {
  try {
    const students = await query(
      `SELECT id, name, email
       FROM users
       WHERE role = 'student'
       ORDER BY id DESC`
    );

    res.json({
      success: true,
      students
    });

  } catch (error) {
    console.error("Fetch students error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch students"
    });
  }
});

// ========================================
// DELETE STUDENT ACCOUNT
// ========================================
router.delete("/students/:id", verifyAdmin, async (req, res) => {
  const studentId = Number(req.params.id);

  if (!Number.isInteger(studentId) || studentId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid student ID"
    });
  }

  try {
    await util.promisify(db.beginTransaction).bind(db)();

    const students = await query(
      "SELECT id FROM users WHERE id = ? AND role = 'student'",
      [studentId]
    );

    if (students.length === 0) {
      await util.promisify(db.rollback).bind(db)();

      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    await query(
      `DELETE FROM student_answers
       WHERE attempt_id IN (
         SELECT id FROM attempts WHERE student_id = ?
       )`,
      [studentId]
    );

    await query(
      "DELETE FROM attempts WHERE student_id = ?",
      [studentId]
    );

    await query(
      "DELETE FROM enrollments WHERE student_id = ?",
      [studentId]
    );

    await query(
      "DELETE FROM users WHERE id = ? AND role = 'student'",
      [studentId]
    );

    await util.promisify(db.commit).bind(db)();

    res.json({
      success: true,
      message: "Student account deleted successfully"
    });

  } catch (error) {
    await util.promisify(db.rollback).bind(db)();

    console.error("Student deletion error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete student account"
    });
  }
});

// ========================================
// GET ALL INSTRUCTORS
// ========================================
router.get("/instructors", verifyAdmin, async (req, res) => {
  try {
    const instructors = await query(
      `SELECT
         u.id,
         u.name,
         u.email,
         GROUP_CONCAT(c.course_name SEPARATOR ', ') AS course
       FROM users u
       LEFT JOIN courses c ON c.instructor_id = u.id
       WHERE u.role = 'instructor'
       GROUP BY u.id, u.name, u.email
       ORDER BY u.id DESC`
    );

    res.json({
      success: true,
      instructors
    });

  } catch (error) {
    console.error("Fetch instructors error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch instructors"
    });
  }
});

// ========================================
// CREATE INSTRUCTOR ACCOUNT
// ========================================
router.post("/instructors", verifyAdmin, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Please fill all fields"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await query(
      "SELECT id FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await query(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'instructor')`,
      [name.trim(), normalizedEmail, hashedPassword]
    );

    res.status(201).json({
      success: true,
      message: "Instructor account created successfully",
      instructor: {
        id: result.insertId,
        name: name.trim(),
        email: normalizedEmail,
        course: ""
      }
    });

  } catch (error) {
    console.error("Create instructor error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to create instructor account"
    });
  }
});

// ========================================
// DELETE INSTRUCTOR ACCOUNT SAFELY
// ========================================
router.delete("/instructors/:id", verifyAdmin, async (req, res) => {
  const instructorId = Number(req.params.id);

  if (!Number.isInteger(instructorId) || instructorId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid instructor ID"
    });
  }

  let transactionStarted = false;

  try {
    await util.promisify(db.beginTransaction).bind(db)();
    transactionStarted = true;

    const instructors = await query(
      `SELECT id, name
       FROM users
       WHERE id = ? AND role = 'instructor'
       FOR UPDATE`,
      [instructorId]
    );

    if (instructors.length === 0) {
      await util.promisify(db.rollback).bind(db)();
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Instructor not found"
      });
    }

    const linkedData = await query(
      `SELECT
         (SELECT COUNT(*) FROM courses
          WHERE instructor_id = ?) AS courses,

         (SELECT COUNT(*) FROM materials
          WHERE instructor_id = ?) AS materials,

         (SELECT COUNT(*) FROM course_topics
          WHERE instructor_id = ?) AS topics,

         (SELECT COUNT(*) FROM assessments
          WHERE instructor_id = ?) AS assessments,

         (SELECT COUNT(*) FROM questions
          WHERE instructor_id = ?) AS questions`,
      [
        instructorId,
        instructorId,
        instructorId,
        instructorId,
        instructorId
      ]
    );

    const records = linkedData[0];

    const hasLinkedRecords = Object.values(records).some(
      count => Number(count) > 0
    );

    if (hasLinkedRecords) {
      await util.promisify(db.rollback).bind(db)();
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message:
          "Cannot remove this instructor because they have assigned courses or learning records. Reassign or remove those records first.",
        linkedRecords: {
          courses: Number(records.courses),
          materials: Number(records.materials),
          topics: Number(records.topics),
          assessments: Number(records.assessments),
          questions: Number(records.questions)
        }
      });
    }

    await query(
      `DELETE FROM users
       WHERE id = ? AND role = 'instructor'`,
      [instructorId]
    );

    await util.promisify(db.commit).bind(db)();
    transactionStarted = false;

    res.json({
      success: true,
      message: "Instructor account removed successfully"
    });

  } catch (error) {
    if (transactionStarted) {
      try {
        await util.promisify(db.rollback).bind(db)();
      } catch (rollbackError) {
        console.error("Instructor rollback error:", rollbackError.message);
      }
    }

    console.error("Instructor deletion error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to remove instructor account"
    });
  }
});
// ========================================
// GET ALL ADMIN ACCOUNTS
// ========================================
router.get("/admins", verifyAdmin, async (req, res) => {
  try {
    const admins = await query(
      `SELECT id, name, email
       FROM users
       WHERE role = 'admin'
       ORDER BY id DESC`
    );

    res.json({
      success: true,
      admins
    });

  } catch (error) {
    console.error("Fetch admins error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch admin accounts"
    });
  }
});

// ========================================
// CREATE ADMIN ACCOUNT
// ========================================
router.post("/admins", verifyAdmin, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all fields"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await query(
      "SELECT id FROM users WHERE email = ?",
      [normalizedEmail]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await query(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'admin')`,
      [name.trim(), normalizedEmail, hashedPassword]
    );

    res.status(201).json({
      success: true,
      message: "Admin account created successfully",
      admin: {
        id: result.insertId,
        name: name.trim(),
        email: normalizedEmail
      }
    });

  } catch (error) {
    console.error("Create admin error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to create admin account"
    });
  }
});

// ========================================
// DELETE ADMIN ACCOUNT
// ========================================
router.delete("/admins/:id", verifyAdmin, async (req, res) => {
  const adminId = Number(req.params.id);

  if (!Number.isInteger(adminId) || adminId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid admin ID"
    });
  }

  try {
    const currentAdminId = Number(req.user.id);

    if (adminId === currentAdminId) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete your own admin account"
      });
    }

    const admins = await query(
      "SELECT id FROM users WHERE role = 'admin'"
    );

    if (admins.length <= 1) {
      return res.status(403).json({
        success: false,
        message: "Cannot delete the last admin account"
      });
    }

    const result = await query(
      "DELETE FROM users WHERE id = ? AND role = 'admin'",
      [adminId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Admin account not found"
      });
    }

    res.json({
      success: true,
      message: "Admin account deleted successfully"
    });

  } catch (error) {
    console.error("Delete admin error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete admin account"
    });
  }
});

// ========================================
// GET ALL COURSES
// ========================================
router.get("/courses", verifyAdmin, async (req, res) => {
  try {
    const courses = await query(
      `SELECT
         c.id,
         c.course_name,
         c.description,
         c.instructor_id,
         c.duration,
         c.created_at,
         u.name AS instructor_name,
         COUNT(DISTINCT e.student_id) AS total_students
       FROM courses c
       LEFT JOIN users u ON c.instructor_id = u.id
       LEFT JOIN enrollments e ON c.id = e.course_id
       GROUP BY
         c.id,
         c.course_name,
         c.description,
         c.instructor_id,
         c.duration,
         c.created_at,
         u.name
       ORDER BY c.id DESC`
    );

    res.json({
      success: true,
      courses
    });

  } catch (error) {
    console.error("Fetch courses error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch courses"
    });
  }
});

// ========================================
// CREATE COURSE AND ASSIGN INSTRUCTOR
// UPDATED: SUPPORTS camelCase AND snake_case
// ========================================
router.post("/courses", verifyAdmin, async (req, res) => {
  try {
    const courseName =
      req.body.course_name ??
      req.body.courseName ??
      req.body.name;

    const description = req.body.description ?? null;

    const instructorValue =
      req.body.instructor_id ??
      req.body.instructorId ??
      req.body.instructor;

    const durationValue = req.body.duration;

    // Validate course name
    if (
      typeof courseName !== "string" ||
      !courseName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Course name is required"
      });
    }

    // Validate duration
    const courseDuration =
      durationValue === undefined || durationValue === null
        ? ""
        : String(durationValue).trim();

    if (!courseDuration) {
      return res.status(400).json({
        success: false,
        message: "Course duration is required"
      });
    }

    // Validate instructor
    if (
      instructorValue === undefined ||
      instructorValue === null ||
      String(instructorValue).trim() === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select an instructor"
      });
    }

    const instructorId = Number(instructorValue);

    if (!Number.isInteger(instructorId) || instructorId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid instructor ID"
      });
    }

    // Check whether selected instructor exists
    const instructor = await query(
      "SELECT id FROM users WHERE id = ? AND role = 'instructor'",
      [instructorId]
    );

    if (instructor.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Selected instructor was not found"
      });
    }

    const trimmedCourseName = courseName.trim();

    const trimmedDescription =
      typeof description === "string"
        ? description.trim() || null
        : null;

    // Insert course into MySQL
    const result = await query(
      `INSERT INTO courses
        (course_name, description, instructor_id, duration)
       VALUES (?, ?, ?, ?)`,
      [
        trimmedCourseName,
        trimmedDescription,
        instructorId,
        courseDuration
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      course: {
        id: result.insertId,
        course_name: trimmedCourseName,
        description: trimmedDescription,
        instructor_id: instructorId,
        duration: courseDuration
      }
    });

  } catch (error) {
    console.error("Create course error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "A course with these details already exists"
      });
    }

    if (
      error.code === "ER_NO_SUCH_TABLE" ||
      error.code === "ER_BAD_FIELD_ERROR"
    ) {
      return res.status(500).json({
        success: false,
        message: "Check the courses table structure in MySQL"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create course. Check backend terminal."
    });
  }
});

// ========================================
// GET STUDENTS ASSIGNED TO A COURSE
// ========================================
router.get("/courses/:id/students", verifyAdmin, async (req, res) => {
  const courseId = Number(req.params.id);

  if (!Number.isInteger(courseId) || courseId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid course ID"
    });
  }

  try {
    const courses = await query(
      "SELECT id FROM courses WHERE id = ?",
      [courseId]
    );

    if (courses.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    const students = await query(
      `SELECT
         u.id,
         u.name,
         u.email,
         e.enrolled_at
       FROM enrollments e
       JOIN users u ON e.student_id = u.id
       WHERE e.course_id = ?
       AND u.role = 'student'
       ORDER BY u.name`,
      [courseId]
    );

    res.json({
      success: true,
      students
    });

  } catch (error) {
    console.error("Fetch assigned students error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch assigned students"
    });
  }
});

// ========================================
// ASSIGN COURSE TO MULTIPLE STUDENTS
// ========================================
router.post("/courses/:id/students", verifyAdmin, async (req, res) => {
  const courseId = Number(req.params.id);
  const { studentIds } = req.body;

  if (!Number.isInteger(courseId) || courseId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid course ID"
    });
  }

  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Select at least one student"
    });
  }

  const ids = [...new Set(studentIds.map(Number))];

  if (ids.some(id => !Number.isInteger(id) || id <= 0)) {
    return res.status(400).json({
      success: false,
      message: "One or more student IDs are invalid"
    });
  }

  let transactionStarted = false;

  try {
    const courses = await query(
      "SELECT id FROM courses WHERE id = ?",
      [courseId]
    );

    if (courses.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    const placeholders = ids.map(() => "?").join(",");

    const students = await query(
      `SELECT id FROM users
       WHERE role = 'student'
       AND id IN (${placeholders})`,
      ids
    );

    if (students.length !== ids.length) {
      return res.status(400).json({
        success: false,
        message: "One or more student IDs do not exist"
      });
    }

    await util.promisify(db.beginTransaction).bind(db)();
    transactionStarted = true;

    let assignedCount = 0;

    for (const studentId of ids) {
      const result = await query(
        `INSERT IGNORE INTO enrollments (student_id, course_id)
         VALUES (?, ?)`,
        [studentId, courseId]
      );

      assignedCount += result.affectedRows;
    }

    await util.promisify(db.commit).bind(db)();
    transactionStarted = false;

    res.json({
      success: true,
      message: "Course assignment completed successfully",
      assignedCount,
      selectedCount: ids.length
    });

  } catch (error) {
    if (transactionStarted) {
      await util.promisify(db.rollback).bind(db)();
    }

    console.error("Assign students error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to assign students to course"
    });
  }
});
// ========================================
// DELETE COURSE SAFELY
// ========================================
router.delete("/courses/:id", verifyAdmin, async (req, res) => {
  const courseId = Number(req.params.id);

  if (!Number.isInteger(courseId) || courseId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid course ID"
    });
  }

  try {
    const courses = await query(
      "SELECT id FROM courses WHERE id = ?",
      [courseId]
    );

    if (courses.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found"
      });
    }

    const linkedData = await query(
      `SELECT
         (SELECT COUNT(*) FROM enrollments WHERE course_id = ?) AS enrollments,
         (SELECT COUNT(*) FROM materials WHERE course_id = ?) AS materials,
         (SELECT COUNT(*) FROM assessments WHERE course_id = ?) AS assessments,
         (SELECT COUNT(*) FROM questions WHERE course_id = ?) AS questions`,
      [courseId, courseId, courseId, courseId]
    );

    const counts = linkedData[0];

    if (
      Number(counts.enrollments) > 0 ||
      Number(counts.materials) > 0 ||
      Number(counts.assessments) > 0 ||
      Number(counts.questions) > 0
    ) {
      return res.status(409).json({
        success: false,
        message:
          "This course has students or learning content. Remove its linked data before deleting the course."
      });
    }

    await query(
      "DELETE FROM courses WHERE id = ?",
      [courseId]
    );

    res.json({
      success: true,
      message: "Course deleted successfully"
    });

  } catch (error) {
    console.error("Delete course error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete course"
    });
  }
});

// ========================================
// UPDATE ADMIN PROFILE NAME
// ========================================
router.put("/profile", verifyAdmin, async (req, res) => {
  try {
    const { name } = req.body;

    const adminId =
      req.user.id || req.user.userId || req.user.user_id;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Admin identity not found in token"
      });
    }

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid name"
      });
    }

    const trimmedName = name.trim();

    if (trimmedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name cannot exceed 100 characters"
      });
    }

    const result = await query(
      `UPDATE users
       SET name = ?
       WHERE id = ? AND role = 'admin'`,
      [trimmedName, adminId]
    );

    if (result.affectedRows === 0) {
      const admins = await query(
        "SELECT id FROM users WHERE id = ? AND role = 'admin'",
        [adminId]
      );

      if (admins.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Admin account not found"
        });
      }
    }

    res.json({
      success: true,
      message: "Admin profile updated successfully",
      user: {
        id: adminId,
        name: trimmedName,
        role: "admin"
      }
    });

  } catch (error) {
    console.error("Admin profile update error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update admin profile"
    });
  }
});

module.exports = router;
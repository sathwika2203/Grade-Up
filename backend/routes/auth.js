
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const util = require("util");

const db = require("../config/db");
const transporter = require("../config/mailer");

const router = express.Router();
const query = util.promisify(db.query).bind(db);

// ========================================
// PUBLIC SIGNUP - STUDENT ONLY (SEND OTP)
// ========================================
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields"
      });
    }

    if (role && role.trim().toLowerCase() !== "student") {
      return res.status(403).json({
        success: false,
        message: "Admin and Instructor accounts can only be created by an Admin."
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 characters"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 6 characters"
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address"
      });
    }

    // Check whether email is already registered
    const existingUser = await query(
      "SELECT id FROM users WHERE email = ?",
      [cleanEmail]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already registered. Please log in."
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();

    const passwordHash = await bcrypt.hash(password, 10);
    const otpHash = await bcrypt.hash(otp, 10);

    await query(
      "DELETE FROM signup_email_otps WHERE email = ?",
      [cleanEmail]
    );

    await query(
      `INSERT INTO signup_email_otps
       (name, email, password_hash, otp_hash, attempts, expires_at)
       VALUES (?, ?, ?, ?, 0, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
      [cleanName, cleanEmail, passwordHash, otpHash]
    );

    try {
      // SEND SIGNUP OTP USING GMAIL SMTP
      await transporter.sendMail({
        to: cleanEmail,
        subject: "Grade Up - Student Signup OTP",
        text: `Hello ${cleanName},

Your Grade Up signup verification OTP is: ${otp}

This OTP is valid for 5 minutes.

Do not share this OTP with anyone.

If you did not request this, please ignore this email.

Regards,
Grade Up Team`
      });

      console.log("Signup OTP email sent to:", cleanEmail);

      return res.status(200).json({
        success: true,
        message: "OTP sent successfully! Please check your email."
      });

    } catch (mailError) {
      console.error("SIGNUP EMAIL ERROR:", mailError);

      await query(
        "DELETE FROM signup_email_otps WHERE email = ?",
        [cleanEmail]
      );

      return res.status(500).json({
        success: false,
        message: "Unable to send OTP. Please check email configuration."
      });
    }

  } catch (error) {
    console.error("Signup error:", error);

    return res.status(500).json({
      success: false,
      message: "Signup failed. Please try again."
    });
  }
});


// ========================================
// VERIFY SIGNUP OTP - CREATE STUDENT
// ========================================
router.post("/verify-signup-otp", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = req.body.otp?.trim();

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required"
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit OTP"
      });
    }

    const records = await query(
      `SELECT * FROM signup_email_otps
       WHERE email = ?
       ORDER BY id DESC
       LIMIT 1`,
      [email]
    );

    if (records.length === 0) {
      return res.status(400).json({
        success: false,
        message: "OTP not found. Please sign up again."
      });
    }

    const record = records[0];

    if (new Date(record.expires_at).getTime() <= Date.now()) {
      await query(
        "DELETE FROM signup_email_otps WHERE id = ?",
        [record.id]
      );

      return res.status(400).json({
        success: false,
        message: "OTP expired. Please sign up again."
      });
    }

    if (record.attempts >= 5) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Please sign up again."
      });
    }

    const isMatch = await bcrypt.compare(otp, record.otp_hash);

    if (!isMatch) {
      await query(
        "UPDATE signup_email_otps SET attempts = attempts + 1 WHERE id = ?",
        [record.id]
      );

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again."
      });
    }

    const existingUser = await query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existingUser.length > 0) {
      await query(
        "DELETE FROM signup_email_otps WHERE id = ?",
        [record.id]
      );

      return res.status(409).json({
        success: false,
        message: "Email already registered. Please log in."
      });
    }

    await query(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'student')`,
      [record.name, record.email, record.password_hash]
    );

    await query(
      "DELETE FROM signup_email_otps WHERE id = ?",
      [record.id]
    );

    return res.status(201).json({
      success: true,
      message: "Email verified! Student account created successfully.",
      role: "student"
    });

  } catch (error) {
    console.error("Signup OTP verification error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email already registered. Please log in."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to verify OTP. Please try again."
    });
  }
});


// ========================================
// LOGIN
// ========================================
router.post("/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Please enter email, password and role"
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanRole = role.trim().toLowerCase();

    if (!["admin", "instructor", "student"].includes(cleanRole)) {
      return res.status(400).json({
        success: false,
        message: "Invalid login role"
      });
    }

    const results = await query(
      "SELECT * FROM users WHERE email = ? AND role = ?",
      [cleanEmail, cleanRole]
    );

    if (results.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email, password or role. Please select the correct account type."
      });
    }

    const user = results[0];

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email, password or role"
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
});


// ========================================
// FORGOT PASSWORD - SEND OTP USING GMAIL
// ========================================
router.post("/forgot-password", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email address"
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address"
      });
    }

    const users = await query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (users.length === 0) {
      return res.json({
        success: true,
        message: "If your account exists, an OTP will be sent."
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);

    await query(
      "UPDATE password_reset_otps SET used = TRUE WHERE email = ? AND used = FALSE",
      [email]
    );

    await query(
      `INSERT INTO password_reset_otps
       (email, otp_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
      [email, otpHash]
    );

    try {
      // SEND PASSWORD RESET OTP USING GMAIL SMTP
      await transporter.sendMail({
        to: email,
        subject: "Grade Up - Password Reset OTP",
        text: `Your Grade Up password reset OTP is ${otp}.

It is valid for 5 minutes.

Do not share this code with anyone.

Regards,
Grade Up Team`
      });

      console.log("Password reset OTP email sent to:", email);

      return res.json({
        success: true,
        message: "OTP sent to your registered email address."
      });

    } catch (mailError) {
      console.error("Password reset email error:", mailError);

      await query(
        "UPDATE password_reset_otps SET used = TRUE WHERE email = ? AND used = FALSE",
        [email]
      );

      return res.status(500).json({
        success: false,
        message: "Unable to send OTP. Please try again later."
      });
    }

  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process password reset request"
    });
  }
});


// ========================================
// VERIFY FORGOT PASSWORD OTP
// ========================================
router.post("/verify-otp", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = req.body.otp?.trim();

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required"
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit OTP"
      });
    }

    const results = await query(
      `SELECT * FROM password_reset_otps
       WHERE email = ? AND used = FALSE
       ORDER BY id DESC LIMIT 1`,
      [email]
    );

    if (results.length === 0) {
      return res.status(400).json({
        success: false,
        message: "OTP not found. Please request a new OTP."
      });
    }

    const record = results[0];

    if (new Date(record.expires_at).getTime() <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: "OTP expired. Please request a new OTP."
      });
    }

    if (record.attempts >= 5) {
      return res.status(429).json({
        success: false,
        message: "Too many attempts. Please request a new OTP."
      });
    }

    const isMatch = await bcrypt.compare(otp, record.otp_hash);

    if (!isMatch) {
      await query(
        "UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = ?",
        [record.id]
      );

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP"
      });
    }

    await query(
      "UPDATE password_reset_otps SET verified_at = NOW() WHERE id = ?",
      [record.id]
    );

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    const resetToken = jwt.sign(
      {
        email,
        purpose: "password-reset",
        otpId: record.id
      },
      process.env.JWT_SECRET,
      { expiresIn: "10m" }
    );

    return res.json({
      success: true,
      message: "OTP verified successfully",
      resetToken
    });

  } catch (error) {
    console.error("OTP verification error:", error);

    return res.status(500).json({
      success: false,
      message: "OTP verification failed"
    });
  }
});


// ========================================
// RESET PASSWORD
// ========================================
router.post("/reset-password", async (req, res) => {
  try {
    const { resetToken, newPassword, confirmPassword } = req.body;

    if (!resetToken || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all fields"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters"
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match"
      });
    }

    let decoded;

    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch (tokenError) {
      return res.status(400).json({
        success: false,
        message: "Reset session expired. Please request a new OTP."
      });
    }

    if (
      decoded.purpose !== "password-reset" ||
      !decoded.email ||
      !decoded.otpId
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid reset token"
      });
    }

    const otpRecords = await query(
      `SELECT id FROM password_reset_otps
       WHERE id = ?
       AND email = ?
       AND verified_at IS NOT NULL
       AND used = FALSE
       AND expires_at > NOW()`,
      [decoded.otpId, decoded.email]
    );

    if (otpRecords.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Verification expired or already used. Please request a new OTP."
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const updateResult = await query(
      "UPDATE users SET password = ? WHERE email = ?",
      [hashedPassword, decoded.email]
    );

    if (updateResult.affectedRows !== 1) {
      return res.status(404).json({
        success: false,
        message: "User account not found. Password was not updated."
      });
    }

    await query(
      "UPDATE password_reset_otps SET used = TRUE WHERE id = ?",
      [decoded.otpId]
    );

    return res.json({
      success: true,
      message: "Password reset successfully. Please log in."
    });

  } catch (error) {
    console.error("Password reset error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password. Please try again."
    });
  }
});


// ========================================
// STUDENT DELETE OWN ACCOUNT
// ========================================
router.delete("/delete-account", async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Please login first"
    });
  }

  let connectionStarted = false;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can use this option"
      });
    }

    const studentId = decoded.id;

    await util.promisify(db.beginTransaction).bind(db)();
    connectionStarted = true;

    await query(
      `DELETE sa FROM student_answers sa
       INNER JOIN attempts a ON sa.attempt_id = a.id
       WHERE a.student_id = ?`,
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

    const result = await query(
      "DELETE FROM users WHERE id = ? AND role = 'student'",
      [studentId]
    );

    if (result.affectedRows !== 1) {
      throw new Error("Student account not found");
    }

    await util.promisify(db.commit).bind(db)();
    connectionStarted = false;

    return res.json({
      success: true,
      message: "Your account has been permanently deleted"
    });

  } catch (error) {
    if (connectionStarted) {
      await util.promisify(db.rollback).bind(db)();
    }

    console.error("Account deletion error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to delete account"
    });
  }
});


// ========================================
// INSTRUCTOR AUTHENTICATION MIDDLEWARE
// ========================================
const verifyInstructor = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "instructor") {
      return res.status(403).json({
        success: false,
        message: "Only instructors can access this feature"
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
// GET INSTRUCTOR PROFILE
// ========================================
router.get("/profile", verifyInstructor, async (req, res) => {
  try {
    const users = await query(
      `SELECT id, name, email, role
       FROM users
       WHERE id = ? AND role = 'instructor'`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Instructor not found"
      });
    }

    return res.json({
      success: true,
      user: users[0]
    });

  } catch (error) {
    console.error("Get instructor profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load profile"
    });
  }
});


// ========================================
// UPDATE INSTRUCTOR PROFILE
// ========================================
router.put("/profile", verifyInstructor, async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required"
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 characters"
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address"
      });
    }

    const existing = await query(
      "SELECT id FROM users WHERE email = ? AND id != ?",
      [cleanEmail, req.user.id]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered"
      });
    }

    const result = await query(
      `UPDATE users
       SET name = ?, email = ?
       WHERE id = ? AND role = 'instructor'`,
      [cleanName, cleanEmail, req.user.id]
    );

    if (result.affectedRows !== 1) {
      return res.status(404).json({
        success: false,
        message: "Instructor not found"
      });
    }

    return res.json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: req.user.id,
        name: cleanName,
        email: cleanEmail,
        role: "instructor"
      }
    });

  } catch (error) {
    console.error("Update instructor profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update profile"
    });
  }
});


// ========================================
// CHANGE INSTRUCTOR PASSWORD
// ========================================
router.put("/change-password", verifyInstructor, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all password fields"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 8 characters"
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match"
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from current password"
      });
    }

    const users = await query(
      "SELECT password FROM users WHERE id = ? AND role = 'instructor'",
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Instructor not found"
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      users[0].password
    );

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await query(
      "UPDATE users SET password = ? WHERE id = ? AND role = 'instructor'",
      [hashedPassword, req.user.id]
    );

    return res.json({
      success: true,
      message: "Password changed successfully"
    });

  } catch (error) {
    console.error("Change instructor password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to change password"
    });
  }
});


// ========================================
// STUDENT AUTHENTICATION MIDDLEWARE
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
// GET STUDENT PROFILE
// ========================================
router.get("/student-profile", verifyStudent, async (req, res) => {
  try {
    const users = await query(
      `SELECT id, name, email, role
       FROM users
       WHERE id = ? AND role = 'student'`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    return res.json({
      success: true,
      user: users[0]
    });

  } catch (error) {
    console.error("Get student profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load student profile"
    });
  }
});


// ========================================
// UPDATE STUDENT PROFILE
// ========================================
router.put("/student-profile", verifyStudent, async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required"
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 characters"
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address"
      });
    }

    const existing = await query(
      "SELECT id FROM users WHERE email = ? AND id != ?",
      [cleanEmail, req.user.id]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered"
      });
    }

    const result = await query(
      `UPDATE users
       SET name = ?, email = ?
       WHERE id = ? AND role = 'student'`,
      [cleanName, cleanEmail, req.user.id]
    );

    if (result.affectedRows !== 1) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    return res.json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: req.user.id,
        name: cleanName,
        email: cleanEmail,
        role: "student"
      }
    });

  } catch (error) {
    console.error("Update student profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update student profile"
    });
  }
});

module.exports = router;

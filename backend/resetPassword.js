
 // RESET PASSWORD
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

    // Verify reset token
    let decoded;

    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch (error) {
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

    const email = decoded.email.trim().toLowerCase();

    // Verify OTP is valid and already verified
    const otpRecords = await query(
      `SELECT id FROM password_reset_otps
       WHERE id = ?
       AND email = ?
       AND verified_at IS NOT NULL
       AND used = FALSE
       AND expires_at > NOW()`,
      [decoded.otpId, email]
    );

    if (otpRecords.length === 0) {
      return res.status(400).json({
        success: false,
        message: "OTP verification expired. Please request a new OTP."
      });
    }

    // Check whether user exists
    const users = await query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User account not found"
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password in database
    const updateResult = await query(
      "UPDATE users SET password = ? WHERE email = ?",
      [hashedPassword, email]
    );

    if (updateResult.affectedRows !== 1) {
      throw new Error("Password update failed in database");
    }

    // Verify saved password from database
    const updatedUsers = await query(
      "SELECT password FROM users WHERE email = ?",
      [email]
    );

    const passwordVerified = await bcrypt.compare(
      newPassword,
      updatedUsers[0].password
    );

    if (!passwordVerified) {
      throw new Error("Saved password verification failed");
    }

    // Mark OTP as used
    await query(
      "UPDATE password_reset_otps SET used = TRUE WHERE id = ?",
      [decoded.otpId]
    );

    console.log("Password reset completed and verified in database.");

    return res.json({
      success: true,
      message: "Password reset successfully. Please log in with your new password."
    });

  } catch (error) {
    console.error("Password reset error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password. Please try again."
    });
  }
});

module.exports = router;

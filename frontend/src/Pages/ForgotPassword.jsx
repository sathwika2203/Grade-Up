import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";

const API_URL = import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const send = async (e, path, body, onSuccess) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/auth/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Request failed");
      onSuccess(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const requestOTP = (e) =>
    send(e, "forgot-password", { email }, (data) => {
      setMessage(data.message);
      setStep(2);
    });

  const verifyOTP = (e) =>
    send(e, "verify-otp", { email, otp }, (data) => {
      setResetToken(data.resetToken);
      setMessage("OTP verified successfully!");
      setStep(3);
    });

  const resetPassword = (e) => {
    if (newPassword !== confirmPassword) {
      e.preventDefault();
      return setError("Passwords do not match");
    }
    send(e, "reset-password", { resetToken, newPassword, confirmPassword }, () => {
      alert("Password reset successfully! Please log in.");
      navigate("/login");
    });
  };

  const titles = ["Forgot password?", "Check your email", "New password"];
  const hints = [
    "Enter your registered email to receive an OTP.",
    "Enter the 6-digit OTP sent to your email.",
    "Create a password with at least 8 characters.",
  ];

  return (
    <div className="login-page">
      <span className="login-blob one" />
      <span className="login-blob two" />

      <div className="login-card">
        <div className="login-logo">{["✉️", "🔢", "🔒"][step - 1]}</div>
        <h1>{titles[step - 1]}</h1>
        <p className="login-sub">{hints[step - 1]}</p>

        <div style={{ display: "flex", gap: 6, marginBottom: 18 }} aria-label={`Step ${step} of 3`}>
          {[1, 2, 3].map((n) => (
            <span key={n} style={{ flex: 1, height: 5, borderRadius: 5, transition: "0.4s",
              background: n <= step ? "#3fae74" : "#dcefe3" }} />
          ))}
        </div>

        {message && <p style={{ color: "#1f7a4d", fontSize: 13 }}>{message}</p>}
        {error && <p className="login-error" role="alert">{error}</p>}

        {step === 1 && (
          <form key="1" onSubmit={requestOTP}>
            <label>
              Email address
              <input type="email" value={email} autoComplete="email" required
                onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? "Sending..." : "Send OTP →"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form key="2" onSubmit={verifyOTP}>
            <label>
              OTP
              <input type="text" value={otp} inputMode="numeric" pattern="[0-9]{6}"
                maxLength={6} autoComplete="one-time-code" required
                style={{ textAlign: "center", letterSpacing: 10 }}
                onChange={(e) => setOtp(e.target.value)} />
            </label>
            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? "Verifying..." : "Verify OTP →"}
            </button>
          </form>
        )}

        {step === 3 && (
          <form key="3" onSubmit={resetPassword}>
            <label>
              New password
              <input type="password" value={newPassword} minLength={8} required
                autoComplete="new-password" onChange={(e) => setNewPassword(e.target.value)} />
            </label>
            <label>
              Confirm password
              <input type="password" value={confirmPassword} minLength={8} required
                autoComplete="new-password" onChange={(e) => setConfirmPassword(e.target.value)} />
            </label>
            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? "Resetting..." : "Reset password"}
            </button>
          </form>
        )}

        <p className="login-footer"><Link to="/login">← Back to Login</Link></p>
      </div>
    </div>
  );
}

export default ForgotPassword;
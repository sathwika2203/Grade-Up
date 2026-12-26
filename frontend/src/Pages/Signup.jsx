
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import "./Signup.css";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "https://grade-up-production.up.railway.app";

function Signup() {
  const navigate = useNavigate();

  const [role, setRole] = useState("student");
  const [showPopup, setShowPopup] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // ROLE SELECTION
  const handleRoleChange = (selectedRole) => {
    setRole(selectedRole);
    setError("");
    setMessage("");

    if (selectedRole === "admin" || selectedRole === "instructor") {
      setShowPopup(true);
    } else {
      setShowPopup(false);
    }
  };

  // DIRECT STUDENT SIGNUP - NO OTP
  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role: "student"
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create account.");
      }

      alert(data.message || "Account created successfully!");

      navigate("/login");

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-card">

        <h1>Grade <span>Up</span></h1>

        <p>Create your account and start learning.</p>

        {/* ROLE BUTTONS */}
        <div className="signup-roles" data-role={role}>
          {["student", "instructor", "admin"].map((r) => (
            <button
              key={r}
              type="button"
              className={role === r ? "active" : ""}
              onClick={() => handleRoleChange(r)}
            >
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>

        {/* STUDENT SIGNUP */}
        {role === "student" && (
          <form onSubmit={handleSignup}>

            <label>Full Name</label>
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />

            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

            {/* PASSWORD */}
            <label>Password</label>

            <div className="signup-password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Create password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="signup-eye-button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>

            {/* CONFIRM PASSWORD */}
            <label>Confirm Password</label>

            <div className="signup-password-wrapper">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="signup-eye-button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
                title={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                {showConfirmPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>

            {error && (
              <p className="signup-error">{error}</p>
            )}

            {message && (
              <p className="signup-success">{message}</p>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Creating Account..." : "Create Account"}
            </button>

          </form>
        )}

        <p>
          Already have an account? <Link to="/login">Login</Link>
        </p>

      </div>

      {/* ADMIN / INSTRUCTOR POPUP */}
      {showPopup && (
        <div className="signup-popup-overlay">
          <div className="signup-popup">

            <h2>
              {role === "admin"
                ? "Admin Signup Restricted"
                : "Instructor Signup Restricted"}
            </h2>

            <p>
              {role === "admin"
                ? "Admin accounts can only be created by an existing Admin. Please contact your administrator."
                : "Instructor accounts can only be created by an Admin. Existing instructors can log in using their credentials."}
            </p>

            <button
              onClick={() => {
                setShowPopup(false);
                setRole("student");
              }}
            >
              OK
            </button>

            <button onClick={() => navigate("/login")}>
              Go to Login
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

export default Signup;

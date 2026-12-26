
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Login.css";

// Production backend URL with local development fallback
const API_URL = (
  import.meta.env.VITE_API_URL ||
  "https://grade-up-production.up.railway.app"
).replace(/\/+$/, "");

function Login() {
  const navigate = useNavigate();

  const [role, setRole] = useState("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          role,
        }),
      });

      // Safely handle non-JSON server responses
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Invalid email, password or account type"
        );
      }

      const actualRole = data.user?.role;

      if (!["admin", "instructor", "student"].includes(actualRole)) {
        throw new Error("Invalid account role returned by server");
      }

      if (!data.token || !data.user) {
        throw new Error("Login response is incomplete. Please try again.");
      }

      // Save login details
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      // Navigate according to actual database role
      navigate(`/${actualRole}/dashboard`, {
        replace: true,
      });

    } catch (err) {
      console.error("Login Error:", err);

      if (
        err instanceof TypeError ||
        err.message?.includes("Failed to fetch")
      ) {
        setError(
          "Unable to connect to the server. Please try again later."
        );
      } else {
        setError(err.message || "Something went wrong. Please try again.");
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <span className="login-blob one" />
      <span className="login-blob two" />

      <div className="login-card">
        <div className="login-logo">G</div>

        <h1>
          Grade <span>Up</span>
        </h1>

        <p className="login-sub">
          Welcome back! Continue your learning journey.
        </p>

        <form onSubmit={handleLogin}>
          <div className="login-roles" role="group" aria-label="Login as">
            {["student", "instructor", "admin"].map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={role === r}
                className={role === r ? "active" : ""}
                onClick={() => {
                  setRole(r);
                  setError("");
                }}
              >
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </button>
            ))}
          </div>

          <label>
            Email address

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password

            <span className="login-password">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                aria-label="Show or hide password"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </span>
          </label>

          <Link className="login-forgot" to="/forgot-password">
            Forgot password?
          </Link>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login →"}
          </button>
        </form>

        <p className="login-footer">
          Don't have an account? <Link to="/signup">Sign Up</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;

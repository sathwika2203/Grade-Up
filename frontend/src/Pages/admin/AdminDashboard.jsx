
import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

const menu = [
  ["Dashboard", "dashboard", "🏠"],
  ["Students", "students", "👨‍🎓"],
  ["Instructors", "instructors", "👩‍🏫"],
  ["Courses", "courses", "📚"],
  ["Reports", "reports", "📊"],
  ["Admin Management", "admins", "🛡️"],
];

// Animates a number from 0 up to the real value
function CountUp({ value }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (typeof value !== "number") return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }

    let frame;
    const start = performance.now();

    const tick = (now) => {
      const p = Math.max(0, Math.min((now - start) / 900, 1));
      setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));

      if (p < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return typeof value === "number" ? shown : value ?? "—";
}

// Soft highlight that follows the mouse across a card
const glow = (e) => {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--x", `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty("--y", `${e.clientY - box.top}px`);
};

function AdminDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [profileOpen, setProfileOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [newName, setNewName] = useState(user.name || "");
  const [profileMessage, setProfileMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [collapsed, setCollapsed] = useState(false);

  // Fetch dashboard statistics
  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login");
          return;
        }

        const response = await fetch(`${API_URL}/api/admin/stats`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load dashboard statistics"
          );
        }

        setData(result.stats || result);
      } catch (err) {
        console.error("Admin dashboard error:", err);
        setError(err.message || "Couldn't load statistics.");
      } finally {
        setLoading(false);
      }
    };

    fetchStatistics();
  }, [navigate, reload]);

  // Escape closes the menu and popup
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;

      setProfileOpen(false);

      if (!saving) {
        setEditOpen(false);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [saving]);

  // Toast timeout
  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 3000);

    return () => clearTimeout(timer);
  }, [toast]);

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Open edit profile
  const openEditProfile = () => {
    setNewName(user.name || "");
    setProfileMessage("");
    setProfileOpen(false);
    setEditOpen(true);
  };

  // Save admin profile
  const saveProfile = async () => {
    const trimmedName = newName.trim();

    if (!trimmedName) {
      setProfileMessage("Please enter your name.");
      return;
    }

    if (trimmedName.length > 100) {
      setProfileMessage("Name cannot exceed 100 characters.");
      return;
    }

    try {
      setSaving(true);
      setProfileMessage("");

      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        return;
      }

      const response = await fetch(`${API_URL}/api/admin/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: trimmedName,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to update profile");
      }

      const updatedUser = {
        ...user,
        ...(result.user || {}),
        name: trimmedName,
      };

      localStorage.setItem("user", JSON.stringify(updatedUser));

      setUser(updatedUser);
      setEditOpen(false);
      setToast("Admin profile updated successfully!");
    } catch (err) {
      console.error("Profile update error:", err);
      setProfileMessage(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  // Dashboard statistics
  const stats = [
    ["Total Students", data?.students, "👨‍🎓", "students"],
    ["Total Instructors", data?.instructors, "👩‍🏫", "instructors"],
    ["Total Courses", data?.courses, "📚", "courses"],
    ["Active Assessments", data?.activeAssessments, "📝"],
  ];

  return (
    <div className={`ad ${collapsed ? "ad-collapsed" : ""}`}>
      <style>{css}</style>

      {/* SIDEBAR */}
      <aside className="ad-side">
        <div className="ad-brand">
          <h2>Grade Up ↗</h2>

          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand menu" : "Collapse menu"}
          >
            {collapsed ? "»" : "«"}
          </button>
        </div>

        <nav>
          {menu.map(([name, path, icon]) => (
            <NavLink
              key={path}
              to={`/admin/${path}`}
              title={name}
              end
            >
              <span>{icon}</span>
              <span className="ad-label">{name}</span>
            </NavLink>
          ))}
        </nav>

        <button className="ad-logout" onClick={logout} title="Logout">
          <span className="ad-label">Logout</span>
          {collapsed && "🚪"}
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="ad-main">
        <header className="ad-hero">
          <div>
            <h1>
              Welcome back, {user.name || "Admin"}!{" "}
              <span className="ad-wave">👋</span>
            </h1>

            <p>Here's an overview of your Grade Up platform.</p>
          </div>

          {/* PROFILE */}
          <div className="ad-profile">
            <button
              className="ad-profile-button"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-expanded={profileOpen}
            >
              <span className="ad-avatar">
                {(user.name || "A").charAt(0).toUpperCase()}
              </span>

              <span>{user.name || "Admin"}</span>
              <span className="ad-chevron">⌄</span>
            </button>

            {profileOpen && (
              <>
                <div
                  className="ad-backdrop"
                  onClick={() => setProfileOpen(false)}
                />

                <div className="ad-profile-menu">
                  <button onClick={openEditProfile}>
                    ✏️ Edit Profile
                  </button>

                  <button onClick={logout}>
                    🚪 Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* LOADING */}
        {loading && (
          <p className="ad-message">
            Loading dashboard statistics...
          </p>
        )}

        {/* ERROR */}
        {error && (
          <p className="ad-error" role="alert">
            {error}{" "}
            <button
              className="ad-retry"
              onClick={() => setReload((prev) => prev + 1)}
            >
              Try again
            </button>
          </p>
        )}

        {/* STATISTICS */}
        <section className="ad-cards">
          {stats.map(([title, value, icon, path]) => {
            const Card = path ? Link : "div";

            return (
              <Card
                key={title}
                to={path ? `/admin/${path}` : undefined}
                className="ad-card"
                onMouseMove={glow}
              >
                <span className="ad-icon">{icon}</span>

                <p>{title}</p>

                <strong>
                  {loading ? (
                    <span className="ad-skeleton" />
                  ) : (
                    <CountUp value={value} />
                  )}
                </strong>
              </Card>
            );
          })}
        </section>

        {/* QUICK ACTIONS */}
        <div className="ad-section-heading">
          <h2>Quick Actions</h2>
          <p>Manage your platform easily</p>
        </div>

        <section className="ad-cards">
          {menu.slice(1).map(([name, path, icon]) => (
            <Link
              key={path}
              to={`/admin/${path}`}
              className="ad-card ad-action"
              onMouseMove={glow}
            >
              <span className="ad-icon">{icon}</span>

              <p>{name}</p>

              <strong>
                {path === "reports"
                  ? "View Reports"
                  : path === "admins"
                  ? "Manage Admin Accounts"
                  : `Manage ${name}`}{" "}
                <span className="ad-arrow">→</span>
              </strong>
            </Link>
          ))}
        </section>
      </main>

      {/* EDIT PROFILE MODAL */}
      {editOpen && (
        <div
          className="ad-modal-overlay"
          onClick={() => !saving && setEditOpen(false)}
        >
          <div
            className="ad-modal"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Edit Admin Profile</h2>

            <label htmlFor="admin-name">
              Admin Name
            </label>

            <input
              id="admin-name"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && !saving && saveProfile()
              }
              placeholder="Enter your name"
              maxLength={100}
              disabled={saving}
              autoFocus
            />

            {profileMessage && (
              <p className="ad-error" role="alert">
                {profileMessage}
              </p>
            )}

            <div className="ad-modal-actions">
              <button
                onClick={() => setEditOpen(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                onClick={saveProfile}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUCCESS TOAST */}
      {toast && (
        <div className="ad-toast" role="status">
          ✅ {toast}
        </div>
      )}
    </div>
  );
}

const css = `
.ad {
  display:flex;
  min-height:100vh;
  background:#f6fcf8;
  color:#14432d;
  font-family:"Segoe UI",sans-serif;
  text-align:left;
  font-size:16px;
}

.ad * {
  box-sizing:border-box;
}

.ad h1,.ad h2 {
  color:#14432d;
  margin:0;
}

.ad button {
  font-family:inherit;
  cursor:pointer;
  transition:.2s;
  font-size:14px;
}

.ad button:focus-visible,.ad a:focus-visible {
  outline:2px solid #2b8a5b;
  outline-offset:2px;
}

/* Sidebar */
.ad-side {
  width:190px;
  flex-shrink:0;
  padding:14px 10px;
  display:flex;
  flex-direction:column;
  gap:15px;
  background:#e3f7ea;
  transition:width .25s;
}

.ad-brand {
  display:flex;
  align-items:center;
  justify-content:space-between;
}

.ad-brand h2 {
  font-size:20px;
}

.ad-brand button {
  border:0;
  border-radius:6px;
  background:#fff;
  color:#1f7a4d;
  padding:3px 8px;
}

.ad-side nav {
  display:flex;
  flex-direction:column;
  gap:5px;
}

.ad-side a {
  display:flex;
  align-items:center;
  gap:8px;
  padding:8px 10px;
  border-radius:8px;
  color:#24523b;
  text-decoration:none;
  transition:.2s;
  font-size:14px;
}

.ad-side a:hover {
  background:#cdeeda;
  transform:translateX(3px);
}

.ad-side a.active {
  background:#2b8a5b;
  color:#fff;
  box-shadow:0 4px 10px #1f7a4d40;
}

.ad-logout {
  margin-top:auto;
  padding:7px;
  border:1px solid #2b8a5b;
  border-radius:8px;
  background:#fff;
  color:#1f7a4d;
}

.ad-logout:hover {
  background:#2b8a5b;
  color:#fff;
}

.ad-collapsed .ad-side {
  width:66px;
}

.ad-collapsed .ad-label,
.ad-collapsed .ad-brand h2 {
  display:none;
}

.ad-collapsed .ad-brand {
  justify-content:center;
}

/* Main content */
.ad-main {
  flex:1;
  min-width:0;
  padding:16px 20px;
}

/* Welcome banner */
.ad-hero {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  flex-wrap:wrap;
  padding:15px 18px;
  border-radius:12px;
  background:linear-gradient(120deg,#c9eed8,#eafaf0,#c9eed8);
  background-size:200% 200%;
  animation:ad-flow 12s ease infinite;
}

.ad-hero h1 {
  font-size:19px;
}

.ad-hero p {
  margin:4px 0 0;
  color:#587565;
  font-size:11px;
}

.ad-wave {
  display:inline-block;
  transform-origin:70% 80%;
  animation:ad-wave 1.6s ease .4s 2;
}

/* Profile */
.ad-profile {
  position:relative;
  margin-left:auto;
}

.ad-profile-button {
  display:flex;
  align-items:center;
  gap:7px;
  padding:4px 9px 4px 5px;
  border:1px solid #b8dec6;
  border-radius:25px;
  background:#fff;
  color:#14432d;
  font-size:14px;
  font-weight:600;
}

.ad-profile-button:hover {
  box-shadow:0 4px 12px #1f7a4d28;
}

.ad-profile-button[aria-expanded="true"] .ad-chevron {
  transform:rotate(180deg);
}

.ad-chevron {
  transition:.2s;
}

.ad-backdrop {
  position:fixed;
  inset:0;
  z-index:9;
}

.ad-profile-menu {
  position:absolute;
  top:calc(100% + 7px);
  right:0;
  width:150px;
  padding:5px;
  background:#fff;
  border:1px solid #dcefe3;
  border-radius:9px;
  box-shadow:0 5px 15px #14432d20;
  z-index:10;
  animation:ad-up .2s;
}

.ad-profile-menu button {
  width:100%;
  padding:8px;
  border:0;
  border-radius:6px;
  background:transparent;
  color:#14432d;
  text-align:left;
  font-size:11px;
}

.ad-profile-menu button:hover {
  background:#e3f7ea;
}

/* Dashboard cards */
.ad-cards {
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:10px;
  margin:13px 0 19px;
}

.ad-card {
  display:block;
  min-width:0;
  padding:12px;
  background:#fff;
  border:1px solid #dcefe3;
  border-radius:10px;
  color:#14432d;
  text-decoration:none;
  transition:transform .2s,box-shadow .2s,border-color .2s;
}

.ad-card:hover {
  transform:translateY(-3px);
  border-color:#2b8a5b;
  box-shadow:0 6px 14px #1f7a4d22;
  background:radial-gradient(
    160px circle at var(--x) var(--y),
    #e3f7ea,
    #fff
  );
}

.ad-icon {
  display:inline-flex;
  width:30px;
  height:30px;
  align-items:center;
  justify-content:center;
  margin-bottom:6px;
  border-radius:8px;
  background:#e3f7ea;
  font-size:16px;
  transition:.25s;
}

.ad-card:hover .ad-icon {
  transform:scale(1.1) rotate(-6deg);
}

.ad-card p {
  margin:0 0 4px;
  color:#5c7568;
  font-size:11px;
}

.ad-card strong {
  display:block;
  font-size:21px;
  min-height:27px;
}

.ad-action strong {
  font-size:11px;
  min-height:0;
  color:#1f7a4d;
}

.ad-arrow {
  display:inline-block;
  transition:.2s;
}

.ad-action:hover .ad-arrow {
  transform:translateX(5px);
}

.ad-skeleton {
  display:block;
  width:45px;
  height:21px;
  border-radius:6px;
  background:linear-gradient(
    90deg,
    #e3f7ea,
    #f6fcf8,
    #e3f7ea
  );
  background-size:200% 100%;
  animation:ad-flow 1.2s linear infinite;
}

/* Section heading */
.ad-section-heading h2 {
  font-size:15px;
}

.ad-section-heading p,
.ad-message {
  margin:4px 0 0;
  color:#718579;
  font-size:11px;
}

.ad-error {
  color:#b42318;
  font-size:11px;
}

.ad-retry {
  border:1px solid #b42318;
  border-radius:6px;
  background:#fff;
  color:#b42318;
}

/* Edit profile modal */
.ad-modal-overlay {
  position:fixed;
  inset:0;
  z-index:1000;
  display:flex;
  align-items:center;
  justify-content:center;
  padding:15px;
  background:#00000066;
}

.ad-modal {
  width:100%;
  max-width:350px;
  padding:20px;
  background:#fff;
  border-radius:12px;
  box-shadow:0 8px 30px #0002;
  animation:ad-up .25s ease-out;
}

.ad-modal h2 {
  font-size:16px;
  margin-bottom:15px;
}

.ad-modal label {
  display:block;
  margin-bottom:6px;
  font-size:11px;
  font-weight:600;
}

.ad-modal input {
  width:100%;
  padding:9px;
  border:1px solid #cde3d4;
  border-radius:8px;
  outline:none;
  color:#14432d;
  font-size:12px;
}

.ad-modal input:focus {
  border-color:#2b8a5b;
  box-shadow:0 0 0 3px #e3f7ea;
}

.ad-modal-actions {
  display:flex;
  justify-content:flex-end;
  gap:8px;
  margin-top:16px;
}

.ad-modal-actions button {
  padding:7px 12px;
  border:1px solid #2b8a5b;
  border-radius:7px;
  background:#fff;
  color:#1f7a4d;
}

.ad-modal-actions button:last-child {
  background:#2b8a5b;
  color:#fff;
}

.ad-modal-actions button:disabled {
  opacity:.6;
  cursor:not-allowed;
}

/* Toast */
.ad-toast {
  position:fixed;
  right:18px;
  bottom:18px;
  z-index:1100;
  padding:10px 15px;
  border-radius:9px;
  background:#14432d;
  color:#fff;
  font-size:18px;
  animation:ad-up .3s ease-out;
}

/* Animations */
@keyframes ad-up {
  from {
    opacity:0;
    transform:translateY(8px);
  }

  to {
    opacity:1;
    transform:none;
  }
}

@keyframes ad-flow {
  0% {
    background-position:0% 50%;
  }

  50% {
    background-position:100% 50%;
  }

  100% {
    background-position:0% 50%;
  }
}

@keyframes ad-wave {
  25% {
    transform:rotate(18deg);
  }

  75% {
    transform:rotate(-10deg);
  }
}

/* Responsive */
@media(max-width:1050px) {
  .ad-cards {
    grid-template-columns:repeat(2,minmax(0,1fr));
  }
}

@media(max-width:750px) {
  .ad {
    flex-direction:column;
  }

  .ad-side,
  .ad-collapsed .ad-side {
    width:100%;
    gap:10px;
    padding:12px;
  }

  .ad-side nav {
    flex-direction:row;
    overflow-x:auto;
  }

  .ad-side a {
    white-space:nowrap;
  }

  .ad-logout {
    margin-top:0;
  }

  .ad-main {
    padding:14px;
  }

  .ad-hero {
    padding:14px;
  }

  .ad-hero h1 {
    font-size:20px;
  }

  .ad-cards {
    gap:8px;
  }

  .ad-card {
    padding:10px;
  }
}

@media(prefers-reduced-motion:reduce) {
  .ad * {
    animation:none !important;
    transition:none !important;
  }
}
`;

export default AdminDashboard;

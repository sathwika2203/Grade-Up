
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const BASE_URL =
  import.meta.env.VITE_API_URL ||
  "https://grade-up-production.up.railway.app";

const API_URL = `${BASE_URL}/api/instructor`;
const AUTH_URL = `${BASE_URL}/api/auth`;

// Count-up animation
function CountUp({ value }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }

    let frame;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / 900, 1);
      setShown(
        Math.round(value * (1 - Math.pow(1 - progress, 3)))
      );

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [value]);

  return shown;
}

function InstructorDashboard() {
  const navigate = useNavigate();

  let storedUser = {};

  try {
    storedUser = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    storedUser = {};
  }

  const token = localStorage.getItem("token");

  const [profile, setProfile] = useState(storedUser);
  const [courses, setCourses] = useState([]);
  const [assessmentCount, setAssessmentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showMenu, setShowMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [modal, setModal] = useState("");

  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState([]);

  const [editName, setEditName] = useState(storedUser.name || "");
  const [editEmail, setEditEmail] = useState(storedUser.email || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const unreadCount = notifications.filter(
    (notification) => !readIds.includes(String(notification.id))
  ).length;

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // FETCH DASHBOARD DATA
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        if (!token) {
          navigate("/login");
          return;
        }

        const response = await fetch(`${API_URL}/courses`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load dashboard");
        }

        setCourses(data.courses || []);
      } catch (err) {
        console.error("Instructor dashboard error:", err);
        setError(err.message || "Unable to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [token, navigate]);

  // FETCH ASSESSMENT COUNT
  useEffect(() => {
    const fetchAssessmentCount = async () => {
      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/assessments/count`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch assessment count");
        }

        setAssessmentCount(Number(data.count) || 0);
      } catch (err) {
        console.error("Assessment count error:", err);
      }
    };

    fetchAssessmentCount();
  }, [token]);

  // FETCH INSTRUCTOR PROFILE
  useEffect(() => {
    const fetchProfile = async () => {
      if (!token) return;

      try {
        const response = await fetch(`${AUTH_URL}/profile`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (response.ok && data.user) {
          setProfile(data.user);
          setEditName(data.user.name || "");
          setEditEmail(data.user.email || "");

          localStorage.setItem("user", JSON.stringify(data.user));
        }
      } catch (err) {
        console.error("Profile loading error:", err);
      }
    };

    fetchProfile();
  }, [token]);

  // FETCH NOTIFICATIONS
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/notifications`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load notifications");
        }

        setNotifications(data.notifications || []);
      } catch (err) {
        console.error("Notifications loading error:", err);
      }
    };

    fetchNotifications();
  }, [token]);

  // LOAD READ NOTIFICATION IDS
  useEffect(() => {
    const instructorId = profile.id;

    if (!instructorId) return;

    const saved = localStorage.getItem(
      `instructor_read_notifications_${instructorId}`
    );

    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setReadIds(Array.isArray(parsed) ? parsed.map(String) : []);
      } catch {
        setReadIds([]);
      }
    }
  }, [profile.id]);

  // SAVE READ NOTIFICATION IDS
  const saveReadIds = (ids) => {
    setReadIds(ids);

    const instructorId = profile.id;

    if (instructorId) {
      localStorage.setItem(
        `instructor_read_notifications_${instructorId}`,
        JSON.stringify(ids)
      );
    }
  };

  const markNotificationRead = (id) => {
    saveReadIds([...new Set([...readIds, String(id)])]);
  };

  const markAllRead = () => {
    saveReadIds(notifications.map((item) => String(item.id)));
  };

  // UPDATE PROFILE
  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    setSaving(true);
    setFormError("");
    setFormMessage("");

    try {
      const response = await fetch(`${AUTH_URL}/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editName,
          email: editEmail
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update profile");
      }

      setProfile(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));

      setFormMessage("Profile updated successfully!");

      setTimeout(() => {
        setModal("");
        setFormMessage("");
      }, 1200);
    } catch (err) {
      setFormError(err.message || "Unable to update profile");
    } finally {
      setSaving(false);
    }
  };

  // CHANGE PASSWORD
  const handlePasswordChange = async (e) => {
    e.preventDefault();

    setSaving(true);
    setFormError("");
    setFormMessage("");

    try {
      const response = await fetch(`${AUTH_URL}/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to change password");
      }

      setFormMessage("Password changed successfully!");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        setModal("");
        setFormMessage("");
      }, 1200);
    } catch (err) {
      setFormError(err.message || "Unable to change password");
    } finally {
      setSaving(false);
    }
  };

  // OPEN MODAL
  const openModal = (type) => {
    setShowMenu(false);
    setShowNotifications(false);
    setFormMessage("");
    setFormError("");
    setModal(type);
  };

  // DASHBOARD STATISTICS
  const totalCourses = courses.length;

  const totalStudents = courses.reduce(
    (total, course) => total + Number(course.total_students || 0),
    0
  );

  const stats = [
    { title: "My Courses", value: totalCourses, icon: "📚" },
    { title: "Total Students", value: totalStudents, icon: "👨‍🎓" },
    { title: "Assessments", value: assessmentCount, icon: "📝" }
  ];

  // SIDEBAR MENU
  const menuItems = [
    { name: "Dashboard", path: "/instructor/dashboard", icon: "🏠" },
    { name: "My Courses", path: "/instructor/courses", icon: "📚" },
    { name: "My Students", path: "/instructor/students", icon: "👨‍🎓" },
    { name: "Learning Materials", path: "/instructor/materials", icon: "📂" },
    { name: "Create Assessment", path: "/instructor/assessments", icon: "📝" },
    { name: "Student Performance", path: "/instructor/performance", icon: "📊" }
  ];

  const passwordFields = [
    {
      label: "Current Password",
      value: currentPassword,
      setValue: setCurrentPassword
    },
    {
      label: "New Password",
      value: newPassword,
      setValue: setNewPassword,
      minLength: 8
    },
    {
      label: "Confirm New Password",
      value: confirmPassword,
      setValue: setConfirmPassword,
      minLength: 8
    }
  ];

  const formStatus = (
    <>
      {formError && <p style={styles.formError}>{formError}</p>}
      {formMessage && <p style={styles.formSuccess}>{formMessage}</p>}
    </>
  );

  return (
    <div className="gu" style={styles.container}>
      <style>{effectsCss}</style>

      {/* SIDEBAR */}
      <aside style={styles.sidebar}>
        <h2 style={styles.logo}>Grade Up</h2>
        <p style={styles.role}>INSTRUCTOR PANEL</p>

        {menuItems.map((item) => (
          <div
            key={item.name}
            onClick={() => navigate(item.path)}
            style={{
              ...styles.menuItem,
              background:
                item.name === "Dashboard" ? "#d1fae5" : "transparent",
              color:
                item.name === "Dashboard" ? "#047857" : "#e5f5ed"
            }}
          >
            <span>{item.icon}</span>
            {item.name}
          </div>
        ))}

        <button
          onClick={() => openModal("logout")}
          style={styles.logout}
        >
          ↪ Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main style={styles.main}>
        <header style={styles.header}>
          <div>
            <p style={styles.eyebrow}>INSTRUCTOR WORKSPACE</p>
            <h1 style={styles.heading}>Instructor Dashboard</h1>

            <p style={styles.subtitle}>
              Welcome back, {profile.name || "Instructor"}!
              Manage your teaching activities.
            </p>
          </div>

          <div style={styles.headerRight}>
            {/* NOTIFICATIONS */}
            <div style={styles.relative}>
              <button
                style={styles.notificationButton}
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowMenu(false);
                }}
              >
                🔔

                {unreadCount > 0 && (
                  <span style={styles.badge}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div style={styles.notificationDropdown}>
                  <div style={styles.dropdownHeader}>
                    <strong>Notifications</strong>

                    {unreadCount > 0 && (
                      <button
                        style={styles.markAllButton}
                        onClick={markAllRead}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <p style={styles.emptyNotifications}>
                      No notifications available.
                    </p>
                  ) : (
                    <div style={styles.notificationList}>
                      {notifications.map((item) => {
                        const isRead = readIds.includes(String(item.id));

                        return (
                          <div
                            key={item.id}
                            onClick={() => markNotificationRead(item.id)}
                            style={{
                              ...styles.notificationItem,
                              background: isRead ? "white" : "#ecfdf5"
                            }}
                          >
                            <span>
                              {item.type === "enrollment" ? "👨‍🎓" : "📝"}
                            </span>

                            <div style={{ flex: 1 }}>
                              <p style={styles.notificationMessage}>
                                {item.message}
                              </p>

                              <small style={styles.notificationDate}>
                                {item.created_at
                                  ? new Date(item.created_at).toLocaleString()
                                  : ""}
                              </small>
                            </div>

                            {!isRead && (
                              <span style={styles.unreadDot}>●</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* PROFILE DROPDOWN */}
            <div style={styles.relative}>
              <button
                style={styles.profile}
                onClick={() => {
                  setShowMenu(!showMenu);
                  setShowNotifications(false);
                }}
              >
                <span style={{ fontSize: "16px" }}>👩‍🏫</span>

                <span style={{ textAlign: "left" }}>
                  <strong>{profile.name || "Instructor"}</strong>
                  <small style={styles.profileRole}>
                    Instructor ▾
                  </small>
                </span>
              </button>

              {showMenu && (
                <div style={styles.profileDropdown}>
                  <button
                    style={styles.dropdownItem}
                    onClick={() => openModal("profile")}
                  >
                    👤 Edit Profile
                  </button>

                  <button
                    style={styles.dropdownItem}
                    onClick={() => openModal("password")}
                  >
                    🔒 Change Password
                  </button>

                  <button
                    style={styles.dropdownLogout}
                    onClick={() => openModal("logout")}
                  >
                    ↪ Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* TEACHING OVERVIEW */}
        <h2 style={styles.sectionTitle}>Teaching Overview</h2>

        {loading ? (
          <p style={styles.message}>
            Loading dashboard information...
          </p>
        ) : error ? (
          <p style={styles.error}>{error}</p>
        ) : (
          <>
            <section style={styles.cards}>
              {stats.map((stat) => (
                <div key={stat.title} style={styles.card}>
                  <div style={styles.icon}>{stat.icon}</div>
                  <p style={styles.cardTitle}>{stat.title}</p>

                  <h2 style={styles.cardValue}>
                    <CountUp value={stat.value} />
                  </h2>
                </div>
              ))}
            </section>

            {/* ASSIGNED COURSES */}
            <section style={styles.section}>
              <h2 style={styles.sectionTitle}>My Assigned Courses</h2>

              <p style={styles.subtitle}>
                Courses assigned to you by the administrator.
              </p>

              {courses.length === 0 ? (
                <p style={styles.message}>
                  No courses have been assigned to you yet.
                </p>
              ) : (
                <div style={styles.courseList}>
                  {courses.map((course) => (
                    <div key={course.id} style={styles.courseCard}>
                      <h3 style={styles.courseName}>
                        📚 {course.course_name}
                      </h3>

                      <p style={styles.courseInfo}>
                        Duration: {course.duration || "Not specified"}
                      </p>

                      <p style={styles.courseInfo}>
                        Enrolled Students: {course.total_students}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* INSTRUCTOR ACTIVITIES */}
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Instructor Activities</h2>

          <p style={styles.subtitle}>
            Manage your courses, learning materials,
            assessments and students.
          </p>

          <div style={styles.actions}>
            {menuItems.slice(1).map((item) => (
              <button
                key={item.name}
                style={styles.actionButton}
                onClick={() => navigate(item.path)}
              >
                <span>{item.icon}</span>
                {item.name}
                <span>→</span>
              </button>
            ))}
          </div>
        </section>

        <footer style={styles.footer}>
          © 2026 Grade Up. Learn Better. Grow Smarter. Achieve More.
        </footer>
      </main>

      {/* MODALS */}
      {modal && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <button
              style={styles.closeButton}
              onClick={() => setModal("")}
            >
              ✕
            </button>

            {/* EDIT PROFILE */}
            {modal === "profile" && (
              <>
                <h2 style={styles.modalTitle}>Edit Profile</h2>

                <p style={styles.modalSubtitle}>
                  Update your instructor account information.
                </p>

                <form onSubmit={handleProfileUpdate}>
                  <label style={styles.inputLabel}>Full Name</label>

                  <input
                    style={styles.formInput}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />

                  <label style={styles.inputLabel}>Email Address</label>

                  <input
                    type="email"
                    style={styles.formInput}
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    required
                  />

                  {formStatus}

                  <button
                    type="submit"
                    style={styles.primaryButton}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </form>
              </>
            )}

            {/* CHANGE PASSWORD */}
            {modal === "password" && (
              <>
                <h2 style={styles.modalTitle}>Change Password</h2>

                <p style={styles.modalSubtitle}>
                  Choose a strong password with at least 8 characters.
                </p>

                <form onSubmit={handlePasswordChange}>
                  {passwordFields.map((field) => (
                    <React.Fragment key={field.label}>
                      <label style={styles.inputLabel}>
                        {field.label}
                      </label>

                      <input
                        type="password"
                        style={styles.formInput}
                        value={field.value}
                        onChange={(e) => field.setValue(e.target.value)}
                        minLength={field.minLength}
                        required
                      />
                    </React.Fragment>
                  ))}

                  {formStatus}

                  <button
                    type="submit"
                    style={styles.primaryButton}
                    disabled={saving}
                  >
                    {saving ? "Updating..." : "Update Password"}
                  </button>
                </form>
              </>
            )}

            {/* LOGOUT */}
            {modal === "logout" && (
              <>
                <div style={styles.logoutIcon}>↪</div>

                <h2 style={styles.modalTitle}>Confirm Logout</h2>

                <p style={styles.modalSubtitle}>
                  Are you sure you want to log out of your instructor account?
                </p>

                <div style={styles.modalActions}>
                  <button
                    style={styles.cancelButton}
                    onClick={() => setModal("")}
                  >
                    Cancel
                  </button>

                  <button
                    style={styles.confirmLogoutButton}
                    onClick={handleLogout}
                  >
                    Yes, Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ANIMATIONS
const effectsCss = `
.gu button, .gu > aside > div, .gu main > section > div,
.gu main > section > div > div {
  transition: transform .2s, box-shadow .2s, filter .2s !important;
}

.gu button:focus-visible {
  outline: 2px solid #059669;
  outline-offset: 2px;
}

.gu button:active:not(:disabled) {
  transform: scale(.96);
}

.gu > aside > div:hover {
  transform: translateX(4px);
  box-shadow: inset 3px 0 0 #6ee7b7;
}

.gu > aside > div:hover span {
  animation: gu-wiggle .5s;
}

.gu > aside > button:hover {
  transform: translateY(-2px);
}

.gu main > header {
  animation: gu-up .4s ease-out;
}

.gu header button:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 18px rgba(0,0,0,0.12) !important;
}

.gu header > div:last-child > div:first-child > button:hover {
  animation: gu-wiggle .6s;
}

.gu header > div:last-child > div:first-child > button > span {
  animation: gu-pulse 1.8s infinite;
}

.gu header > div:last-child > div > button + div {
  animation: gu-up .2s ease-out;
}

.gu header button + div button:hover {
  transform: translateX(3px);
  box-shadow: none !important;
  filter: brightness(.96);
}

.gu main > section:not(:has(> h2)) > div {
  animation: gu-up .5s ease-out backwards;
}

.gu main > section:not(:has(> h2)) > div:nth-child(2) {
  animation-delay: .1s;
}

.gu main > section:not(:has(> h2)) > div:nth-child(3) {
  animation-delay: .2s;
}

.gu main > section:not(:has(> h2)) > div:hover {
  transform: translateY(-4px);
  box-shadow: 0 5px 18px rgba(0,0,0,0.12) !important;
}

.gu main > section:not(:has(> h2)) > div > div:first-child {
  transition: transform .25s;
}

.gu main > section:not(:has(> h2)) > div:hover > div:first-child {
  transform: scale(1.15) rotate(-8deg);
}

.gu main > section:has(> h2) {
  animation: gu-up .6s ease-out backwards;
}

.gu main > section:has(> h2) > div > div:hover,
.gu main > section > div > button:hover {
  transform: translateY(-3px);
  box-shadow: 0 5px 18px rgba(0,0,0,0.12);
}

.gu main > section > div > button span:last-child {
  transition: transform .2s;
}

.gu main > section > div > button:hover span:last-child {
  transform: translateX(5px);
}

.gu > div {
  animation: gu-fade .2s;
}

.gu > div > div {
  animation: gu-up .25s ease-out;
}

.gu input {
  transition: box-shadow .2s;
}

.gu input:focus {
  box-shadow: 0 0 0 3px #d1fae5;
}

@keyframes gu-up {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes gu-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes gu-wiggle {
  25% { rotate: 8deg; }
  75% { rotate: -8deg; }
}

@keyframes gu-pulse {
  50% { transform: scale(1.2); }
}

@media (prefers-reduced-motion: reduce) {
  .gu * {
    animation: none !important;
    transition: none !important;
  }
}
`;

// STYLES
const styles = {
  container: {
    display: "flex",
    minHeight: "100vh",
    background: "#f5fbf7",
    fontFamily: "Arial, sans-serif"
  },

  sidebar: {
    width: "180px",
    flexShrink: 0,
    background: "#064e3b",
    color: "white",
    padding: "16px 10px",
    display: "flex",
    flexDirection: "column"
  },

  logo: {
    margin: "0 7px 20px",
    fontSize: "18px",
    fontWeight: "bold",
    color: "#a7f3d0"
  },

  role: {
    color: "#a7f3d0",
    fontSize: "8px",
    letterSpacing: "1px",
    margin: "0 7px 11px"
  },

  menuItem: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "9px 8px",
    marginBottom: "5px",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "10px",
    transition: "0.2s"
  },

  logout: {
    marginTop: "auto",
    padding: "8px",
    border: "1px solid #6ee7b7",
    borderRadius: "6px",
    background: "transparent",
    color: "white",
    cursor: "pointer",
    fontSize: "10px"
  },

  main: {
    flex: 1,
    minWidth: 0,
    padding: "18px"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "19px"
  },

  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "12px"
  },

  eyebrow: {
    color: "#059669",
    fontSize: "8px",
    fontWeight: "bold",
    letterSpacing: "1px"
  },

  heading: {
    color: "#064e3b",
    fontSize: "19px",
    margin: "5px 0"
  },

  subtitle: {
    color: "#718579",
    fontSize: "10px"
  },

  relative: {
    position: "relative"
  },

  profile: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "white",
    padding: "7px 10px",
    border: "none",
    borderRadius: "7px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
    fontSize: "10px",
    cursor: "pointer",
    color: "#064e3b"
  },

  profileRole: {
    display: "block",
    color: "#718579",
    fontSize: "9px",
    marginTop: "2px"
  },

  profileDropdown: {
    position: "absolute",
    top: "43px",
    right: 0,
    width: "175px",
    background: "white",
    border: "1px solid #e1f2e8",
    borderRadius: "8px",
    boxShadow: "0 5px 18px rgba(0,0,0,0.12)",
    zIndex: 10,
    padding: "5px"
  },

  dropdownItem: {
    width: "100%",
    textAlign: "left",
    padding: "10px",
    border: "none",
    background: "white",
    color: "#064e3b",
    cursor: "pointer",
    fontSize: "11px",
    borderRadius: "5px"
  },

  dropdownLogout: {
    width: "100%",
    textAlign: "left",
    padding: "10px",
    border: "none",
    borderTop: "1px solid #e1f2e8",
    background: "white",
    color: "#dc2626",
    cursor: "pointer",
    fontSize: "11px"
  },

  notificationButton: {
    position: "relative",
    border: "none",
    background: "white",
    borderRadius: "7px",
    width: "36px",
    height: "36px",
    fontSize: "17px",
    cursor: "pointer",
    boxShadow: "0 2px 6px rgba(0,0,0,0.04)"
  },

  badge: {
    position: "absolute",
    top: "-6px",
    right: "-6px",
    minWidth: "17px",
    height: "17px",
    padding: "0 4px",
    borderRadius: "20px",
    background: "#dc2626",
    color: "white",
    fontSize: "9px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  },

  notificationDropdown: {
    position: "absolute",
    top: "43px",
    right: 0,
    width: "300px",
    maxWidth: "85vw",
    background: "white",
    border: "1px solid #e1f2e8",
    borderRadius: "8px",
    boxShadow: "0 5px 18px rgba(0,0,0,0.12)",
    zIndex: 10,
    overflow: "hidden"
  },

  dropdownHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px",
    color: "#064e3b",
    fontSize: "12px",
    borderBottom: "1px solid #e1f2e8"
  },

  markAllButton: {
    border: "none",
    background: "transparent",
    color: "#059669",
    fontSize: "9px",
    cursor: "pointer"
  },

  notificationList: {
    maxHeight: "280px",
    overflowY: "auto"
  },

  notificationItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: "9px",
    padding: "11px",
    borderBottom: "1px solid #f0f5f2",
    cursor: "pointer"
  },

  notificationMessage: {
    color: "#064e3b",
    fontSize: "10px",
    margin: "0 0 5px"
  },

  notificationDate: {
    color: "#94a3a0",
    fontSize: "9px"
  },

  unreadDot: {
    color: "#059669",
    fontSize: "9px"
  },

  emptyNotifications: {
    color: "#718579",
    fontSize: "10px",
    padding: "15px",
    textAlign: "center"
  },

  sectionTitle: {
    color: "#064e3b",
    fontSize: "13px"
  },

  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
    gap: "10px",
    marginTop: "10px"
  },

  card: {
    background: "white",
    padding: "11px",
    borderRadius: "8px",
    border: "1px solid #e1f2e8",
    boxShadow: "0 2px 6px rgba(0,0,0,0.03)"
  },

  icon: {
    fontSize: "17px",
    background: "#ecfdf5",
    width: "30px",
    height: "30px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "7px"
  },

  cardTitle: {
    color: "#718579",
    fontSize: "10px",
    marginTop: "8px"
  },

  cardValue: {
    color: "#047857",
    fontSize: "17px",
    margin: "4px 0 0"
  },

  section: {
    background: "white",
    padding: "13px",
    borderRadius: "9px",
    border: "1px solid #e1f2e8",
    marginTop: "16px"
  },

  actions: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "8px",
    marginTop: "11px"
  },

  actionButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "6px",
    padding: "9px",
    border: "1px solid #d1fae5",
    borderRadius: "7px",
    background: "#f0fdf4",
    color: "#047857",
    cursor: "pointer",
    fontSize: "10px",
    fontWeight: "bold"
  },

  courseList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
    gap: "9px",
    marginTop: "11px"
  },

  courseCard: {
    padding: "10px",
    border: "1px solid #d1fae5",
    borderRadius: "7px",
    background: "#f0fdf4"
  },

  courseName: {
    color: "#047857",
    fontSize: "11px",
    margin: "0 0 7px"
  },

  courseInfo: {
    color: "#718579",
    fontSize: "10px",
    margin: "5px 0"
  },

  message: {
    color: "#718579",
    fontSize: "10px",
    marginTop: "12px"
  },

  error: {
    color: "#dc2626",
    fontSize: "10px",
    marginTop: "12px"
  },

  footer: {
    textAlign: "center",
    color: "#94a3a0",
    fontSize: "9px",
    marginTop: "22px"
  },

  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.45)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "15px",
    zIndex: 100
  },

  modal: {
    position: "relative",
    width: "100%",
    maxWidth: "390px",
    background: "white",
    borderRadius: "12px",
    padding: "25px",
    boxShadow: "0 10px 35px rgba(0,0,0,0.18)"
  },

  closeButton: {
    position: "absolute",
    top: "12px",
    right: "14px",
    border: "none",
    background: "transparent",
    color: "#718579",
    fontSize: "15px",
    cursor: "pointer"
  },

  modalTitle: {
    color: "#064e3b",
    fontSize: "18px",
    margin: "0 0 7px"
  },

  modalSubtitle: {
    color: "#718579",
    fontSize: "11px",
    lineHeight: 1.5,
    marginBottom: "18px"
  },

  inputLabel: {
    display: "block",
    color: "#064e3b",
    fontSize: "11px",
    fontWeight: "bold",
    margin: "12px 0 6px"
  },

  formInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px",
    border: "1px solid #cce9d8",
    borderRadius: "6px",
    outline: "none",
    fontSize: "12px"
  },

  primaryButton: {
    width: "100%",
    marginTop: "18px",
    padding: "11px",
    border: "none",
    borderRadius: "6px",
    background: "#047857",
    color: "white",
    fontWeight: "bold",
    fontSize: "11px",
    cursor: "pointer"
  },

  formError: {
    color: "#dc2626",
    fontSize: "10px",
    marginTop: "10px"
  },

  formSuccess: {
    color: "#047857",
    fontSize: "10px",
    marginTop: "10px"
  },

  logoutIcon: {
    width: "42px",
    height: "42px",
    borderRadius: "50%",
    background: "#ecfdf5",
    color: "#047857",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "22px",
    marginBottom: "13px"
  },

  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "9px",
    marginTop: "20px"
  },

  cancelButton: {
    padding: "9px 15px",
    border: "1px solid #d1fae5",
    borderRadius: "6px",
    background: "white",
    color: "#047857",
    cursor: "pointer",
    fontSize: "11px"
  },

  confirmLogoutButton: {
    padding: "9px 15px",
    border: "none",
    borderRadius: "6px",
    background: "#dc2626",
    color: "white",
    cursor: "pointer",
    fontSize: "11px"
  }
};

export default InstructorDashboard;

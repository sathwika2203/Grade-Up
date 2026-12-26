
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "https://grade-up-production.up.railway.app"
).replace(/\/+$/, "");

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
      setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))));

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
              background: item.name === "Dashboard" ? "#d1fae5" : "transparent",
              color: item.name === "Dashboard" ? "#047857" : "#e5f5ed"
            }}
          >
            <span>{item.icon}</span>
            {item.name}
          </div>
        ))}

        <button onClick={() => openModal("logout")} style={styles.logout}>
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
                      <button style={styles.markAllButton} onClick={markAllRead}>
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
                <span style={{ fontSize: "20px" }}>👩‍🏫</span>

                <span style={{ textAlign: "left" }}>
                  <strong>{profile.name || "Instructor"}</strong>
                  <small style={styles.profileRole}>Instructor ▾</small>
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
          <p style={styles.message}>Loading dashboard information...</p>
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
            <button style={styles.closeButton} onClick={() => setModal("")}>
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
                      <label style={styles.inputLabel}>{field.label}</label>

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
.gu button,
.gu > aside > div,
.gu main > section > div,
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

@media (max-width: 900px) {
  .gu {
    flex-direction: column !important;
  }

  .gu > aside {
    width: auto !important;
    padding: 18px !important;
  }

  .gu > aside > button {
    margin-top: 12px !important;
  }

  .gu main {
    padding: 22px !important;
  }
}

@media (max-width: 600px) {
  .gu main > header {
    align-items: flex-start !important;
  }

  .gu main > header > div:last-child {
    width: 100%;
    justify-content: flex-end;
  }

  .gu main {
    padding: 16px !important;
  }

  .gu main > header h1 {
    font-size: 25px !important;
  }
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
    width: "245px",
    flexShrink: 0,
    background: "#064e3b",
    color: "white",
    padding: "28px 18px",
    display: "flex",
    flexDirection: "column"
  },

  logo: {
    margin: "0 10px 28px",
    fontSize: "27px",
    fontWeight: "bold",
    color: "#a7f3d0"
  },

  role: {
    color: "#a7f3d0",
    fontSize: "12px",
    letterSpacing: "1.2px",
    margin: "0 10px 18px"
  },

  menuItem: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "15px 13px",
    marginBottom: "9px",
    borderRadius: "9px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "500",
    transition: "0.2s"
  },

  logout: {
    marginTop: "auto",
    padding: "13px",
    border: "1px solid #6ee7b7",
    borderRadius: "9px",
    background: "transparent",
    color: "white",
    cursor: "pointer",
    fontSize: "14px"
  },

  main: {
    flex: 1,
    minWidth: 0,
    padding: "32px 38px"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "20px",
    marginBottom: "30px"
  },

  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "16px"
  },

  eyebrow: {
    color: "#059669",
    fontSize: "12px",
    fontWeight: "bold",
    letterSpacing: "1.4px"
  },

  heading: {
    color: "#064e3b",
    fontSize: "30px",
    margin: "8px 0"
  },

  subtitle: {
    color: "#718579",
    fontSize: "14px",
    lineHeight: 1.6
  },

  relative: {
    position: "relative"
  },

  profile: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    background: "white",
    padding: "11px 15px",
    border: "none",
    borderRadius: "10px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
    fontSize: "14px",
    cursor: "pointer",
    color: "#064e3b"
  },

  profileRole: {
    display: "block",
    color: "#718579",
    fontSize: "12px",
    marginTop: "4px"
  },

  profileDropdown: {
    position: "absolute",
    top: "58px",
    right: 0,
    width: "220px",
    background: "white",
    border: "1px solid #e1f2e8",
    borderRadius: "10px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
    zIndex: 10,
    padding: "7px"
  },

  dropdownItem: {
    width: "100%",
    textAlign: "left",
    padding: "13px",
    border: "none",
    background: "white",
    color: "#064e3b",
    cursor: "pointer",
    fontSize: "14px",
    borderRadius: "7px"
  },

  dropdownLogout: {
    width: "100%",
    textAlign: "left",
    padding: "13px",
    border: "none",
    borderTop: "1px solid #e1f2e8",
    background: "white",
    color: "#dc2626",
    cursor: "pointer",
    fontSize: "14px"
  },

  notificationButton: {
    position: "relative",
    border: "none",
    background: "white",
    borderRadius: "10px",
    width: "46px",
    height: "46px",
    fontSize: "21px",
    cursor: "pointer",
    boxShadow: "0 2px 8px rgba(0,0,0,0.05)"
  },

  badge: {
    position: "absolute",
    top: "-6px",
    right: "-6px",
    minWidth: "19px",
    height: "19px",
    padding: "0 5px",
    borderRadius: "20px",
    background: "#dc2626",
    color: "white",
    fontSize: "11px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  },

  notificationDropdown: {
    position: "absolute",
    top: "55px",
    right: 0,
    width: "340px",
    maxWidth: "85vw",
    background: "white",
    border: "1px solid #e1f2e8",
    borderRadius: "10px",
    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
    zIndex: 10,
    overflow: "hidden"
  },

  dropdownHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "16px",
    color: "#064e3b",
    fontSize: "15px",
    borderBottom: "1px solid #e1f2e8"
  },

  markAllButton: {
    border: "none",
    background: "transparent",
    color: "#059669",
    fontSize: "12px",
    cursor: "pointer"
  },

  notificationList: {
    maxHeight: "320px",
    overflowY: "auto"
  },

  notificationItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    padding: "15px",
    borderBottom: "1px solid #f0f5f2",
    cursor: "pointer"
  },

  notificationMessage: {
    color: "#064e3b",
    fontSize: "13px",
    lineHeight: 1.5,
    margin: "0 0 6px"
  },

  notificationDate: {
    color: "#94a3a0",
    fontSize: "11px"
  },

  unreadDot: {
    color: "#059669",
    fontSize: "11px"
  },

  emptyNotifications: {
    color: "#718579",
    fontSize: "13px",
    padding: "20px",
    textAlign: "center"
  },

  sectionTitle: {
    color: "#064e3b",
    fontSize: "21px",
    fontWeight: "bold",
    margin: "0 0 12px"
  },

  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "20px",
    marginTop: "18px"
  },

  card: {
    background: "white",
    padding: "25px",
    minHeight: "145px",
    boxSizing: "border-box",
    borderRadius: "13px",
    border: "1px solid #e1f2e8",
    boxShadow: "0 3px 10px rgba(0,0,0,0.04)"
  },

  icon: {
    fontSize: "26px",
    background: "#ecfdf5",
    width: "52px",
    height: "52px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "11px"
  },

  cardTitle: {
    color: "#718579",
    fontSize: "14px",
    marginTop: "14px",
    marginBottom: "8px"
  },

  cardValue: {
    color: "#047857",
    fontSize: "32px",
    margin: "5px 0 0"
  },

  section: {
    background: "white",
    padding: "25px",
    borderRadius: "14px",
    border: "1px solid #e1f2e8",
    marginTop: "25px",
    boxShadow: "0 3px 10px rgba(0,0,0,0.03)"
  },

  actions: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "15px",
    marginTop: "18px"
  },

  actionButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
    padding: "17px",
    border: "1px solid #d1fae5",
    borderRadius: "10px",
    background: "#f0fdf4",
    color: "#047857",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "bold"
  },

  courseList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: "16px",
    marginTop: "18px"
  },

  courseCard: {
    padding: "20px",
    border: "1px solid #d1fae5",
    borderRadius: "11px",
    background: "#f0fdf4"
  },

  courseName: {
    color: "#047857",
    fontSize: "16px",
    margin: "0 0 12px"
  },

  courseInfo: {
    color: "#718579",
    fontSize: "13px",
    margin: "8px 0",
    lineHeight: 1.5
  },

  message: {
    color: "#718579",
    fontSize: "14px",
    marginTop: "16px"
  },

  error: {
    color: "#dc2626",
    fontSize: "14px",
    marginTop: "16px"
  },

  footer: {
    textAlign: "center",
    color: "#94a3a0",
    fontSize: "12px",
    marginTop: "35px",
    paddingBottom: "10px"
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
    maxWidth: "450px",
    maxHeight: "90vh",
    overflowY: "auto",
    boxSizing: "border-box",
    background: "white",
    borderRadius: "14px",
    padding: "32px",
    boxShadow: "0 10px 35px rgba(0,0,0,0.18)"
  },

  closeButton: {
    position: "absolute",
    top: "15px",
    right: "17px",
    border: "none",
    background: "transparent",
    color: "#718579",
    fontSize: "19px",
    cursor: "pointer"
  },

  modalTitle: {
    color: "#064e3b",
    fontSize: "23px",
    margin: "0 0 9px"
  },

  modalSubtitle: {
    color: "#718579",
    fontSize: "14px",
    lineHeight: 1.6,
    marginBottom: "22px"
  },

  inputLabel: {
    display: "block",
    color: "#064e3b",
    fontSize: "14px",
    fontWeight: "bold",
    margin: "15px 0 8px"
  },

  formInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px",
    border: "1px solid #cce9d8",
    borderRadius: "8px",
    outline: "none",
    fontSize: "14px"
  },

  primaryButton: {
    width: "100%",
    marginTop: "22px",
    padding: "14px",
    border: "none",
    borderRadius: "8px",
    background: "#047857",
    color: "white",
    fontWeight: "bold",
    fontSize: "14px",
    cursor: "pointer"
  },

  formError: {
    color: "#dc2626",
    fontSize: "13px",
    marginTop: "12px"
  },

  formSuccess: {
    color: "#047857",
    fontSize: "13px",
    marginTop: "12px"
  },

  logoutIcon: {
    width: "52px",
    height: "52px",
    borderRadius: "50%",
    background: "#ecfdf5",
    color: "#047857",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "27px",
    marginBottom: "17px"
  },

  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "25px"
  },

  cancelButton: {
    padding: "12px 19px",
    border: "1px solid #d1fae5",
    borderRadius: "8px",
    background: "white",
    color: "#047857",
    cursor: "pointer",
    fontSize: "14px"
  },

  confirmLogoutButton: {
    padding: "12px 19px",
    border: "none",
    borderRadius: "8px",
    background: "#dc2626",
    color: "white",
    cursor: "pointer",
    fontSize: "14px"
  }
};

export default InstructorDashboard;

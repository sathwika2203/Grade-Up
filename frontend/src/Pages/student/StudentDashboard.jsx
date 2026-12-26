
import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

const menu = [
  ["Dashboard", "dashboard", "🏠"],
  ["My Courses", "courses", "📚"],
  ["Materials", "materials", "📄"],
  ["Assessments", "assessments", "📝"],
  ["Results", "results", "📊"],
  ["Recommendations", "recommendations", "🎯"],
];

function StudentDashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [student, setStudent] = useState(user);
  const [courses, setCourses] = useState([]);
  const [results, setResults] = useState([]);
  const [availableAssessments, setAvailableAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const [showMenu, setShowMenu] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const [profileName, setProfileName] = useState(user.name || "");
  const [profileEmail, setProfileEmail] = useState(user.email || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [notifications, setNotifications] = useState([]);
  const [search, setSearch] = useState("");

  const authHeader = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const getJson = async (path, fallbackMessage) => {
    const res = await fetch(`${API_URL}${path}`, {
      headers: authHeader(),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.message || fallbackMessage);
    }

    return data;
  };

  const toList = (value) => (Array.isArray(value) ? value : []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [coursesData, resultsData, assessmentsData] = await Promise.all([
        getJson("/api/student/courses", "Unable to load courses"),
        getJson("/api/student/results", "Unable to load assessment results"),
        getJson("/api/student/assessments", "Unable to load assessments"),
      ]);

      setCourses(toList(coursesData.courses));
      setResults(toList(resultsData.results));
      setAvailableAssessments(toList(assessmentsData.assessments));
    } catch (err) {
      console.error("Student Dashboard Error:", err);
      setError(err.message || "Couldn't load your dashboard.");
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentProfile = async () => {
    try {
      const data = await getJson(
        "/api/auth/student-profile",
        "Unable to load profile"
      );

      setStudent(data.user);
      setProfileName(data.user.name || "");
      setProfileEmail(data.user.email || "");

      localStorage.setItem("user", JSON.stringify(data.user));
    } catch (err) {
      console.error("Profile Error:", err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const data = await getJson(
        "/api/student/notifications",
        "Unable to load notifications"
      );

      setNotifications(toList(data.notifications));
    } catch (err) {
      console.error("Notification Error:", err);
      setNotifications([]);
    }
  };

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    fetchDashboardData();
    fetchStudentProfile();
    fetchNotifications();
  }, []);

  // Close menus on outside click or Escape
  useEffect(() => {
    const close = (e) => {
      const inside = e.target.closest?.(
        ".sd-notification-wrapper, .sd-profile-wrapper"
      );

      if (e.key === "Escape" || (e.type === "mousedown" && !inside)) {
        setShowMenu(false);
        setShowNotifications(false);

        if (e.key === "Escape") {
          setShowProfile(false);
        }
      }
    };

    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);

    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  const updateProfile = async (e) => {
    e.preventDefault();

    setSavingProfile(true);
    setProfileMessage("");
    setProfileError("");

    try {
      const res = await fetch(`${API_URL}/api/auth/student-profile`, {
        method: "PUT",
        headers: {
          ...authHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: profileName,
          email: profileEmail,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Unable to update profile");
      }

      setStudent(data.user);
      localStorage.setItem("user", JSON.stringify(data.user));

      setProfileName(data.user.name);
      setProfileEmail(data.user.email);
      setProfileMessage("Profile updated successfully!");

      setTimeout(() => {
        setShowProfile(false);
        setProfileMessage("");
      }, 1200);
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const assessmentsDone = results.length;

  const averageScore =
    results.length > 0
      ? (
          results.reduce((total, result) => {
            const score = Number(result.score || 0);
            const totalMarks = Number(result.total_marks || 0);

            return (
              total +
              (totalMarks > 0 ? (score / totalMarks) * 100 : 0)
            );
          }, 0) / results.length
        ).toFixed(1)
      : "0.0";

  const progress =
    availableAssessments.length > 0
      ? Math.min(
          100,
          Math.round(
            (assessmentsDone / availableAssessments.length) * 100
          )
        )
      : 0;

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const deleteAccount = async () => {
    if (
      !window.confirm(
        "Permanently delete your account and learning records? This cannot be undone."
      )
    ) {
      return;
    }

    setDeleting(true);

    try {
      const res = await fetch(`${API_URL}/api/auth/delete-account`, {
        method: "DELETE",
        headers: authHeader(),
      });

      const body = await res.json();

      if (!res.ok) {
        throw new Error(body.message || "Unable to delete account");
      }

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      alert("Your account has been deleted.");
      navigate("/signup");
    } catch (err) {
      alert(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const openNotification = () => {
    setShowNotifications(false);
    navigate("/student/assessments");
  };

  const stats = [
    ["Enrolled courses", courses.length, "📚", "courses"],
    ["Assessments done", assessmentsDone, "📝", "results"],
    ["Average score", `${averageScore}%`, "📊", "results"],
    ["Progress", `${progress}%`, "🎯", "assessments"],
  ];

  const filteredCourses = courses.filter((c) =>
    (c.course_name || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="sd">
      <style>{css}</style>

      <aside className="sd-side">
        <h2>Grade Up ↗</h2>

        <nav>
          {menu.map(([name, path, icon]) => (
            <NavLink key={path} to={`/student/${path}`}>
              {icon} {name}
            </NavLink>
          ))}
        </nav>

        <div className="sd-side-actions">
          <button className="sd-logout" onClick={logout}>
            Logout
          </button>

          <button
            className="sd-delete-side"
            onClick={deleteAccount}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "🗑️ Delete my account"}
          </button>
        </div>
      </aside>

      <main className="sd-main">
        <div className="sd-topbar">
          <span className="sd-topbar-label">STUDENT DASHBOARD</span>

          <div className="sd-top-actions">
            <div className="sd-notification-wrapper">
              <button
                className="sd-notification-btn"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowMenu(false);
                }}
                title="Notifications"
              >
                🔔

                {notifications.length > 0 && (
                  <span className="sd-notification-count">
                    {notifications.length > 99
                      ? "99+"
                      : notifications.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="sd-notification-panel">
                  <div className="sd-panel-heading">
                    <h3>Notifications</h3>

                    <button onClick={() => setShowNotifications(false)}>
                      ✕
                    </button>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="sd-panel-empty">
                      <div className="sd-empty-icon">🔔</div>

                      <strong>No notifications yet!</strong>

                      <p>
                        When your instructor publishes a new assessment,
                        you'll see the notification here.
                      </p>
                    </div>
                  ) : (
                    <div className="sd-notification-list">
                      {notifications.map((item) => (
                        <button
                          className="sd-notification-item"
                          key={item.assessment_id}
                          onClick={openNotification}
                        >
                          <span className="sd-notification-icon">📝</span>

                          <span className="sd-notification-content">
                            <strong>New assessment published!</strong>
                            <span>{item.title}</span>

                            <small>Course: {item.course_name}</small>

                            <small>
                              Instructor:{" "}
                              {item.instructor_name || "Instructor"}
                            </small>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    className="sd-view-assessments"
                    onClick={openNotification}
                  >
                    View assessments →
                  </button>
                </div>
              )}
            </div>

            <div className="sd-profile-wrapper">
              <button
                className="sd-profile-btn"
                onClick={() => {
                  setShowMenu(!showMenu);
                  setShowNotifications(false);
                }}
              >
                <span className="sd-avatar">
                  {(student.name || "S").charAt(0).toUpperCase()}
                </span>

                <span className="sd-profile-name">
                  {student.name || "Student"}
                </span>

                <span className="sd-dropdown-arrow">▾</span>
              </button>

              {showMenu && (
                <div className="sd-profile-menu">
                  <div className="sd-menu-user">
                    <strong>{student.name || "Student"}</strong>
                    <small>{student.email || ""}</small>
                  </div>

                  <button
                    onClick={() => {
                      setShowMenu(false);
                      setProfileError("");
                      setProfileMessage("");
                      setShowProfile(true);
                    }}
                  >
                    👤 Edit Profile
                  </button>

                  <button
                    onClick={() => {
                      setShowMenu(false);
                      setShowNotifications(true);
                    }}
                  >
                    🔔 Notifications

                    {notifications.length > 0 && (
                      <span className="sd-menu-count">
                        {notifications.length}
                      </span>
                    )}
                  </button>

                  <button className="sd-menu-logout" onClick={logout}>
                    🚪 Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <header className="sd-hero">
          <h1>Welcome back, {student.name || "Student"}! 👋</h1>
          <p>Every score is a step up.</p>

          <Link to="/student/assessments">
            Take an assessment →
          </Link>
        </header>

        {error && (
          <p className="sd-error" role="alert">
            {error}
          </p>
        )}

        <section className="sd-cards">
          {stats.map(([title, value, icon, path]) => (
            <Link
              key={title}
              className="sd-card"
              to={`/student/${path}`}
            >
              <span>{icon}</span>
              <p>{title}</p>
              <strong>{loading ? "..." : value}</strong>

              {title === "Progress" && (
                <div className="sd-bar">
                  <i style={{ width: `${progress}%` }} />
                </div>
              )}
            </Link>
          ))}
        </section>

        <section className="sd-box">
          <h2>My Assigned Courses 📚</h2>

          {courses.length > 0 && (
            <input
              className="sd-search"
              type="search"
              aria-label="Search courses"
              placeholder="Search your courses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}

          {loading ? (
            <p>Loading your courses...</p>
          ) : error ? (
            <p>Unable to load assigned courses.</p>
          ) : courses.length === 0 ? (
            <p>No courses assigned yet. Please contact your Admin.</p>
          ) : filteredCourses.length === 0 ? (
            <p>No course matches your search.</p>
          ) : (
            <div className="sd-course-list">
              {filteredCourses.map((course) => (
                <div className="sd-course" key={course.id}>
                  <div className="sd-course-details">
                    <h3>{course.course_name}</h3>

                    <p>
                      👩‍🏫 Instructor:{" "}
                      {course.instructor_name || "Not assigned"}
                    </p>

                    <p>⏳ Duration: {course.duration || "-"}</p>
                  </div>

                  <Link
                    to={`/student/materials?courseId=${course.id}`}
                  >
                    Study →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {showProfile && (
        <div
          className="sd-modal-overlay"
          onClick={() => setShowProfile(false)}
        >
          <div
            className="sd-profile-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sd-modal-heading">
              <div>
                <h2>Edit Profile</h2>
                <p>Update your student account details.</p>
              </div>

              <button onClick={() => setShowProfile(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={updateProfile}>
              <label>Full Name</label>

              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Enter your name"
                required
                minLength="2"
              />

              <label>Email Address</label>

              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />

              {profileError && (
                <p className="sd-form-error">{profileError}</p>
              )}

              {profileMessage && (
                <p className="sd-form-success">{profileMessage}</p>
              )}

              <div className="sd-modal-actions">
                <button
                  type="button"
                  className="sd-cancel-btn"
                  onClick={() => setShowProfile(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="sd-save-btn"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const css = `
.sd{
  display:flex;
  min-height:100vh;
  background:#f6fcf8;
  color:#14432d;
  font-family:"Segoe UI",sans-serif;
  text-align:left;
  font-size:14px;
}
.sd *{box-sizing:border-box;}
.sd h1,.sd h2{color:#14432d;margin:0;}
.sd h2{font-size:19px;}

.sd-side{
  width:205px;
  min-width:205px;
  padding:20px 12px;
  display:flex;
  flex-direction:column;
  gap:17px;
  background:#e3f7ea;
}
.sd-side h2{font-size:20px;}
.sd-side nav{display:flex;flex-direction:column;gap:6px;}
.sd-side a{
  padding:10px 11px;
  border-radius:7px;
  color:#24523b;
  text-decoration:none;
  font-size:14px;
  transition:.25s;
}
.sd-side a:hover{background:#cdeeda;transform:translateX(3px);}
.sd-side a.active{background:#2b8a5b;color:#fff;}
.sd-side-actions{
  margin-top:auto;
  display:flex;
  flex-direction:column;
  gap:9px;
}
.sd-side-actions button{
  width:100%;
  padding:10px;
  border-radius:7px;
  cursor:pointer;
  font-size:13px;
}
.sd-side .sd-logout{border:1px solid #2b8a5b;background:#fff;color:#1f7a4d;}
.sd-side .sd-logout:hover{background:#cdeeda;}
.sd-side .sd-delete-side{border:1px solid #e5a3a3;color:#b42318;background:#fff;}
.sd-side .sd-delete-side:hover{background:#feecec;}
.sd-side .sd-delete-side:disabled{opacity:.6;cursor:not-allowed;}

.sd-main{
  flex:1;
  min-width:0;
  padding:22px 24px;
}
.sd-topbar{
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:14px;
  margin-bottom:17px;
  position:relative;
  z-index:10;
}
.sd-topbar-label{
  font-size:13px;
  font-weight:700;
  letter-spacing:1.1px;
  color:#648574;
}
.sd-top-actions{display:flex;align-items:center;gap:12px;}
.sd-notification-wrapper,.sd-profile-wrapper{position:relative;}
.sd-notification-btn{
  width:40px;
  height:40px;
  border:1px solid #dcefe3;
  background:#fff;
  border-radius:50%;
  font-size:20px;
  cursor:pointer;
  position:relative;
}
.sd-notification-btn:hover{background:#e3f7ea;}
.sd-notification-count{
  position:absolute;
  top:-5px;
  right:-5px;
  min-width:19px;
  height:19px;
  padding:0 4px;
  border-radius:20px;
  background:#e53935;
  color:#fff;
  font-size:11px;
  display:flex;
  justify-content:center;
  align-items:center;
  font-weight:bold;
}
.sd-profile-btn{
  display:flex;
  align-items:center;
  gap:9px;
  padding:5px 11px 5px 6px;
  border:1px solid #dcefe3;
  background:#fff;
  border-radius:25px;
  cursor:pointer;
  color:#14432d;
}
.sd-profile-btn:hover{background:#eafaf0;}
.sd-avatar{
  width:32px;
  height:32px;
  border-radius:50%;
  display:flex;
  align-items:center;
  justify-content:center;
  background:#2b8a5b;
  color:#fff;
  font-weight:bold;
  font-size:15px;
}
.sd-profile-name{
  font-size:14px;
  font-weight:600;
  max-width:130px;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.sd-dropdown-arrow{font-size:13px;}

.sd-profile-menu{
  position:absolute;
  right:0;
  top:48px;
  width:225px;
  background:#fff;
  border:1px solid #dcefe3;
  border-radius:9px;
  box-shadow:0 8px 25px #14432d20;
  padding:8px;
  z-index:30;
}
.sd-menu-user{
  display:flex;
  flex-direction:column;
  gap:5px;
  padding:10px;
  border-bottom:1px solid #e5eee8;
  margin-bottom:6px;
  overflow:hidden;
}
.sd-menu-user strong{color:#14432d;font-size:14px;}
.sd-menu-user small{color:#789083;font-size:12px;overflow-wrap:anywhere;}
.sd-profile-menu button{
  width:100%;
  display:flex;
  align-items:center;
  gap:9px;
  padding:10px;
  border:0;
  background:#fff;
  color:#24523b;
  border-radius:6px;
  cursor:pointer;
  text-align:left;
  font-size:13px;
}
.sd-profile-menu button:hover{background:#eafaf0;}
.sd-profile-menu .sd-menu-logout{color:#b42318;}
.sd-menu-count{
  margin-left:auto;
  background:#2b8a5b;
  color:#fff;
  border-radius:15px;
  padding:2px 7px;
  font-size:11px;
}

.sd-notification-panel{
  position:absolute;
  top:48px;
  right:0;
  width:330px;
  max-height:420px;
  overflow-y:auto;
  background:#fff;
  border:1px solid #dcefe3;
  border-radius:10px;
  box-shadow:0 8px 25px #14432d20;
  padding:14px;
  z-index:30;
}
.sd-panel-heading{
  display:flex;
  justify-content:space-between;
  align-items:center;
  padding-bottom:10px;
  border-bottom:1px solid #e5eee8;
}
.sd-panel-heading h3{font-size:17px;color:#14432d;margin:0;}
.sd-panel-heading button{border:0;background:none;cursor:pointer;font-size:16px;color:#789083;}
.sd-panel-empty{text-align:center;padding:23px 14px;color:#789083;}
.sd-empty-icon{font-size:34px;margin-bottom:9px;}
.sd-panel-empty strong{display:block;color:#24523b;font-size:14px;margin-bottom:7px;}
.sd-panel-empty p{color:#789083;font-size:13px;line-height:1.6;margin:0;}
.sd-notification-list{display:flex;flex-direction:column;}
.sd-notification-item{
  width:100%;
  display:flex;
  align-items:flex-start;
  gap:10px;
  padding:11px 5px;
  background:#fff;
  border:0;
  border-bottom:1px solid #edf3ef;
  cursor:pointer;
  text-align:left;
}
.sd-notification-item:hover{background:#f6fcf8;}
.sd-notification-icon{
  width:32px;
  height:32px;
  min-width:32px;
  display:flex;
  justify-content:center;
  align-items:center;
  background:#e3f7ea;
  border-radius:50%;
  font-size:16px;
}
.sd-notification-content{display:flex;flex-direction:column;gap:5px;min-width:0;}
.sd-notification-content strong{color:#1f7a4d;font-size:13px;}
.sd-notification-content span{color:#14432d;font-size:13px;font-weight:600;overflow-wrap:anywhere;}
.sd-notification-content small{color:#789083;font-size:12px;}
.sd-view-assessments{
  width:100%;
  border:0;
  background:#e3f7ea;
  color:#1f7a4d;
  padding:10px;
  border-radius:7px;
  font-size:13px;
  font-weight:600;
  cursor:pointer;
  margin-top:10px;
}
.sd-view-assessments:hover{background:#cdeeda;}

.sd-hero{
  padding:19px 22px;
  min-height:105px;
  border-radius:11px;
  background:linear-gradient(120deg,#c9eed8,#eafaf0);
  animation:sd-up .6s ease-out;
}
.sd-hero h1{font-size:25px;margin-bottom:7px;}
.sd-hero p{font-size:15px;margin:7px 0 12px;}
.sd-hero a{
  display:inline-block;
  padding:10px 15px;
  border-radius:7px;
  background:#2b8a5b;
  color:#fff;
  text-decoration:none;
  font-size:14px;
}
.sd-error{color:#b42318;font-size:14px;}

.sd-cards{
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:14px;
  margin:17px 0 21px;
}
.sd-card,.sd-box{
  background:#fff;
  border:1px solid #dcefe3;
  border-radius:10px;
  padding:17px 18px;
  animation:sd-up .7s ease-out;
}
.sd-card{
  min-height:125px;
  transition:.25s;
}
.sd-card:hover{transform:translateY(-3px);box-shadow:0 8px 18px #1f7a4d1f;}
.sd-card span{font-size:22px;}
.sd-card p{margin:8px 0;font-size:13px;color:#5c7568;}
.sd-card strong{font-size:25px;}

.sd-box{margin-bottom:16px;}
.sd-box > h2{font-size:20px;margin-bottom:3px;}

/* Neatly arranged course cards */
.sd-course-list{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:13px;
  margin-top:14px;
}
.sd-course{
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:14px;
  min-height:112px;
  padding:15px 16px;
  border:1px solid #dcefe3;
  border-radius:9px;
  background:#f6fcf8;
}
.sd-course-details{min-width:0;}
.sd-course h3{
  font-size:16px;
  color:#174d32;
  margin:0 0 8px;
}
.sd-course p{
  color:#5c7568;
  font-size:14px;
  margin:5px 0;
  line-height:1.45;
}
.sd-course a{
  color:#1f7a4d;
  font-weight:bold;
  text-decoration:none;
  white-space:nowrap;
  font-size:14px;
  padding:8px 11px;
  border-radius:7px;
}

.sd-modal-overlay{
  position:fixed;
  inset:0;
  background:#00000070;
  display:flex;
  align-items:center;
  justify-content:center;
  padding:12px;
  z-index:1000;
}
.sd-profile-modal{
  width:100%;
  max-width:430px;
  background:#fff;
  border-radius:11px;
  padding:22px;
  box-shadow:0 15px 40px #00000030;
  animation:sd-up .25s ease-out;
}
.sd-modal-heading{
  display:flex;
  justify-content:space-between;
  align-items:flex-start;
  margin-bottom:18px;
}
.sd-modal-heading h2{font-size:21px;margin-bottom:6px;}
.sd-modal-heading p{color:#789083;font-size:13px;margin:0;}
.sd-modal-heading button{
  border:0;
  background:#f1f7f3;
  color:#24523b;
  border-radius:6px;
  padding:7px 10px;
  cursor:pointer;
}
.sd-profile-modal form{display:flex;flex-direction:column;gap:9px;}
.sd-profile-modal label{
  color:#24523b;
  font-size:14px;
  font-weight:600;
  margin-top:4px;
}
.sd-profile-modal input{
  width:100%;
  padding:11px;
  border:1px solid #cfe5d7;
  border-radius:7px;
  outline:none;
  font-size:14px;
  color:#14432d;
}
.sd-profile-modal input:focus{border-color:#2b8a5b;box-shadow:0 0 0 2px #2b8a5b20;}
.sd-form-error{color:#b42318;font-size:13px;margin:4px 0;}
.sd-form-success{color:#1f7a4d;font-size:13px;margin:4px 0;}
.sd-modal-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:13px;}
.sd-modal-actions button{
  padding:10px 14px;
  border-radius:7px;
  font-size:13px;
  font-weight:600;
  cursor:pointer;
}
.sd-cancel-btn{background:#fff;border:1px solid #cfe5d7;color:#24523b;}
.sd-save-btn{background:#2b8a5b;border:1px solid #2b8a5b;color:#fff;}
.sd-save-btn:hover{background:#216d48;}
.sd-save-btn:disabled{opacity:.6;cursor:not-allowed;}

/* Effects */
.sd a.sd-card{
  display:block;
  color:inherit;
  text-decoration:none;
  position:relative;
  overflow:hidden;
  animation-fill-mode:backwards;
}
.sd a.sd-card:nth-child(2){animation-delay:.08s;}
.sd a.sd-card:nth-child(3){animation-delay:.16s;}
.sd a.sd-card:nth-child(4){animation-delay:.24s;}
.sd a.sd-card::after{
  content:"";
  position:absolute;
  left:0;
  bottom:0;
  height:3px;
  width:100%;
  background:#2b8a5b;
  transform:scaleX(0);
  transform-origin:left;
  transition:transform .3s;
}
.sd a.sd-card:hover{transform:translateY(-5px);border-color:#2b8a5b;}
.sd a.sd-card:hover::after,.sd a.sd-card:focus-visible::after{transform:scaleX(1);}
.sd .sd-card span{display:inline-block;transition:transform .3s;}
.sd .sd-card:hover span{transform:scale(1.3) rotate(-8deg);}
.sd .sd-bar{height:7px;margin-top:10px;border-radius:6px;background:#e3f7ea;overflow:hidden;}
.sd .sd-bar i{display:block;height:100%;background:#2b8a5b;transition:width 1s ease;}

.sd .sd-search{
  width:100%;
  margin-top:12px;
  padding:12px;
  border:1px solid #cfe5d7;
  border-radius:7px;
  font-size:14px;
  color:#14432d;
  outline:none;
}
.sd .sd-search:focus{border-color:#2b8a5b;box-shadow:0 0 0 3px #2b8a5b20;}
.sd .sd-course{
  border-left:4px solid #2b8a5b;
  transition:transform .25s,box-shadow .25s;
}
.sd .sd-course:hover{transform:translateY(-3px);box-shadow:0 8px 18px #1f7a4d1f;}
.sd .sd-course a{transition:background .25s;}
.sd .sd-course a:hover{background:#cdeeda;}
.sd button{transition:transform .2s,background .2s;}
.sd button:active:not(:disabled){transform:scale(.95);}
.sd .sd-notification-btn:hover{animation:sd-ring .5s;}
.sd .sd-hero a{transition:transform .2s,box-shadow .2s;}
.sd .sd-hero a:hover{transform:translateY(-2px);box-shadow:0 6px 14px #1f7a4d40;}

@keyframes sd-ring{
  25%{transform:rotate(14deg);}
  75%{transform:rotate(-14deg);}
}
@keyframes sd-up{
  from{opacity:0;transform:translateY(12px);}
  to{opacity:1;transform:translateY(0);}
}

@media(max-width:1100px){
  .sd-cards{grid-template-columns:repeat(2,minmax(0,1fr));}
  .sd-course-list{grid-template-columns:repeat(2,minmax(0,1fr));}
}

@media(max-width:750px){
  .sd{flex-direction:column;}
  .sd-side{width:100%;min-width:0;gap:10px;padding:12px;}
  .sd-side nav{flex-direction:row;overflow-x:auto;}
  .sd-side a{white-space:nowrap;}
  .sd-main{padding:15px;}
  .sd-hero{min-height:85px;padding:14px;}
  .sd-hero h1{font-size:21px;}
  .sd-course-list{grid-template-columns:1fr;}
}

@media(max-width:450px){
  .sd-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;}
  .sd-card{min-height:105px;padding:12px;}
  .sd-card strong{font-size:21px;}
  .sd-card p{font-size:12px;}
  .sd-course{padding:13px;}
  .sd-course h3{font-size:15px;}
  .sd-course p{font-size:13px;}
}

@media(max-width:480px){
  .sd-course{align-items:flex-start;flex-direction:column;}
  .sd-topbar{align-items:flex-start;}
  .sd-top-actions{gap:7px;}
  .sd-profile-name{max-width:75px;}
  .sd-notification-panel{
    position:fixed;
    top:60px;
    right:10px;
    width:min(330px, calc(100vw - 20px));
  }
}

@media(prefers-reduced-motion:reduce){
  .sd *{animation:none !important;transition:none !important;}
}
`;

export default StudentDashboard;

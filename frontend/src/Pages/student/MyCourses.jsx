
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function MyCourses() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCourses();
  }, []);

  // FETCH STUDENT ASSIGNED COURSES
  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please login to view your courses.");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/student/courses`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to fetch your courses."
        );
      }

      setCourses(
        Array.isArray(result.courses) ? result.courses : []
      );

    } catch (err) {
      console.error("My Courses Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // SEARCH FILTER
  const filteredCourses = courses.filter((course) => {
    const searchText = search.toLowerCase();

    return (
      (course.course_name || "").toLowerCase().includes(searchText) ||
      (course.instructor_name || "").toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="mc">
      <style>{styles}</style>

      {/* HEADER */}
      <header className="mc-header">
        <div>
          <h1>My Courses 📚</h1>
          <p>
            Explore your Admin-assigned courses and learning materials.
          </p>
        </div>

        <Link to="/student/dashboard" className="mc-back">
          ← Dashboard
        </Link>
      </header>

      {/* STATISTICS */}
      <section className="mc-stats">
        <div className="mc-stat">
          <span>📚</span>
          <p>Assigned Courses</p>
          <h2>{loading ? "..." : courses.length}</h2>
        </div>

        <div className="mc-stat">
          <span>👩‍🏫</span>
          <p>Instructors</p>
          <h2>
            {loading
              ? "..."
              : new Set(
                  courses
                    .map((course) => course.instructor_name)
                    .filter(Boolean)
                ).size}
          </h2>
        </div>

        <div className="mc-stat">
          <span>🎯</span>
          <p>Learning Progress</p>
          <h2>—</h2>
        </div>
      </section>

      {/* SEARCH */}
      <section className="mc-controls">
        <input
          type="text"
          placeholder="Search course or instructor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </section>

      {/* COURSE LIST */}
      <div className="mc-section-title">
        <h2>My Assigned Courses</h2>

        <span>
          {loading
            ? "Loading..."
            : `${filteredCourses.length} courses found`}
        </span>
      </div>

      <section className="mc-grid">
        {loading ? (
          <div className="mc-empty">
            Loading your assigned courses...
          </div>
        ) : error ? (
          <div className="mc-empty mc-error">
            {error}

            <button onClick={fetchCourses}>
              Try Again
            </button>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="mc-empty">
            {courses.length === 0
              ? "No courses have been assigned to you yet. Please contact your Admin."
              : "No matching courses found."}
          </div>
        ) : (
          filteredCourses.map((course) => (
            <div className="mc-card" key={course.id}>

              {/* COURSE HEADER */}
              <div className="mc-card-top">
                <span className="mc-icon">📚</span>

                <span className="mc-status">
                  Assigned ✓
                </span>
              </div>

              {/* COURSE NAME */}
              <h3>{course.course_name}</h3>

              {/* INSTRUCTOR */}
              <p className="mc-instructor">
                👩‍🏫 Instructor:{" "}
                {course.instructor_name || "Not assigned"}
              </p>

              {/* DESCRIPTION */}
              <p className="mc-description">
                {course.description ||
                  "Your instructor will provide learning content for this course."}
              </p>

              {/* COURSE DURATION */}
              <div className="mc-info">
                <span>
                  ⏳ {course.duration || "Not specified"}
                </span>
              </div>

              {/* VIEW / HIDE DETAILS */}
              <button
                className="mc-details-btn"
                onClick={() =>
                  setExpanded(
                    expanded === course.id ? null : course.id
                  )
                }
              >
                {expanded === course.id
                  ? "Hide Details ▲"
                  : "View Details ▼"}
              </button>

              {/* EXPANDED DETAILS */}
              {expanded === course.id && (
                <div className="mc-details">
                  <p>
                    <strong>Course:</strong>{" "}
                    {course.course_name}
                  </p>

                  {/* COURSE-SPECIFIC LEARNING MATERIALS */}
                  <Link
                    to={`/student/materials?courseId=${encodeURIComponent(
                      course.id
                    )}`}
                    className="mc-materials-btn"
                  >
                    View Learning Materials →
                  </Link>
                </div>
              )}

            </div>
          ))
        )}
      </section>
    </div>
  );
}

// ========================================
// UPDATED STYLES
// ========================================
const styles = `
.mc {
  min-height: 100vh;
  background: #f3faf5;
  padding: 22px 24px;
  font-family: Arial, sans-serif;
  color: #26382c;
  font-size: 14px;
  box-sizing: border-box;
}

.mc * {
  box-sizing: border-box;
}

.mc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 21px;
}

.mc-header h1 {
  font-size: 26px;
  margin: 0 0 8px;
  color: #174d32;
}

.mc-header p {
  color: #718075;
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
}

.mc-back {
  text-decoration: none;
  color: #17683d;
  font-weight: bold;
  font-size: 14px;
  white-space: nowrap;
  padding: 9px 13px;
  border-radius: 7px;
  transition: background .2s;
}

.mc-back:hover {
  background: #e2f3e7;
}

.mc-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 21px;
}

.mc-stat {
  background: white;
  padding: 19px 20px;
  border: 1px solid #e1eee4;
  border-radius: 10px;
  min-height: 125px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.mc-stat span {
  font-size: 25px;
}

.mc-stat p {
  color: #718075;
  margin: 9px 0 7px;
  font-size: 14px;
}

.mc-stat h2 {
  color: #17683d;
  margin: 0;
  font-size: 27px;
}

.mc-controls {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.mc-controls input {
  width: 100%;
  padding: 13px 14px;
  border: 1px solid #d7e5da;
  border-radius: 8px;
  background: white;
  font-size: 14px;
  outline: none;
  color: #26382c;
}

.mc-controls input:focus {
  border-color: #17683d;
  box-shadow: 0 0 0 3px #17683d15;
}

.mc-section-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 15px;
}

.mc-section-title h2 {
  font-size: 20px;
  margin: 0;
  color: #174d32;
}

.mc-section-title span {
  color: #718075;
  font-size: 13px;
  white-space: nowrap;
}

.mc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 17px;
  align-items: stretch;
}

.mc-card {
  background: white;
  padding: 19px 20px;
  border: 1px solid #e1eee4;
  border-radius: 11px;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 255px;
  transition: transform .25s, box-shadow .25s;
}

.mc-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px #17683d12;
}

.mc-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 7px;
}

.mc-icon {
  font-size: 27px;
}

.mc-status {
  padding: 6px 11px;
  border-radius: 15px;
  font-size: 12px;
  background: #e4f5e9;
  color: #16713e;
  white-space: nowrap;
  font-weight: 600;
}

.mc-card h3 {
  font-size: 19px;
  color: #174d32;
  margin: 8px 0 9px;
  overflow-wrap: anywhere;
}

.mc-instructor {
  color: #64776a;
  font-size: 14px;
  margin: 0 0 10px;
}

.mc-description {
  color: #718075;
  line-height: 1.6;
  min-height: 45px;
  font-size: 13px;
  margin: 0 0 10px;
}

.mc-info {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  color: #64776a;
  margin: 9px 0 13px;
  font-size: 13px;
}

.mc-details-btn {
  width: 100%;
  padding: 11px;
  margin-top: auto;
  border: 1px solid #b9d9c3;
  border-radius: 8px;
  background: #eff8f1;
  color: #17683d;
  cursor: pointer;
  font-weight: bold;
  font-size: 13px;
  transition: background .2s, transform .2s;
}

.mc-details-btn:hover {
  background: #e2f3e7;
}

.mc-details {
  margin-top: 13px;
  padding: 14px;
  background: #f5faf6;
  border-radius: 8px;
  border: 1px solid #e1eee4;
}

.mc-details p {
  margin: 0;
  color: #52685a;
  font-size: 14px;
  line-height: 1.5;
}

.mc-materials-btn {
  display: inline-block;
  margin-top: 12px;
  color: #17683d;
  font-weight: bold;
  text-decoration: none;
  font-size: 13px;
}

.mc-materials-btn:hover {
  text-decoration: underline;
}

.mc-empty {
  grid-column: 1 / -1;
  background: white;
  padding: 35px 24px;
  text-align: center;
  border-radius: 10px;
  color: #718075;
  font-size: 14px;
  border: 1px solid #e1eee4;
}

.mc-error {
  color: #b42318;
}

.mc-error button {
  display: block;
  margin: 13px auto 0;
  padding: 10px 17px;
  border: none;
  border-radius: 7px;
  background: #17683d;
  color: white;
  cursor: pointer;
  font-size: 13px;
}

@media (max-width: 900px) {
  .mc-stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 11px;
  }

  .mc-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 13px;
  }

  .mc-card {
    padding: 16px;
  }
}

@media (max-width: 750px) {
  .mc {
    padding: 18px;
  }

  .mc-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mc-grid {
    grid-template-columns: 1fr;
  }

  .mc-card {
    min-height: auto;
  }
}

@media (max-width: 480px) {
  .mc {
    padding: 14px;
  }

  .mc-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 9px;
  }

  .mc-header h1 {
    font-size: 23px;
  }

  .mc-header p {
    font-size: 13px;
  }

  .mc-stats {
    gap: 9px;
  }

  .mc-stat {
    padding: 13px;
    min-height: 110px;
  }

  .mc-stat p {
    font-size: 12px;
  }

  .mc-stat h2 {
    font-size: 23px;
  }

  .mc-section-title {
    align-items: flex-start;
    flex-direction: column;
    gap: 5px;
  }

  .mc-section-title h2 {
    font-size: 18px;
  }

  .mc-card h3 {
    font-size: 17px;
  }
}
`;

export default MyCourses;

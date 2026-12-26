
import React, { useEffect, useState } from "react";

const API_URL =
  (import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app") +
  "/api/instructor";

function MyCourses() {
  const [search, setSearch] = useState("");
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        setError("");

        if (!token) {
          throw new Error("Please login again.");
        }

        const response = await fetch(`${API_URL}/courses`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch courses");
        }

        setCourses(data.courses || []);
      } catch (err) {
        console.error("My Courses error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, [token]);

  const filteredCourses = courses.filter((course) =>
    (course.course_name || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalStudents = courses.reduce(
    (total, course) =>
      total + Number(course.total_students || 0),
    0
  );

  const stats = [
    {
      title: "Total Courses",
      value: courses.length,
      icon: "📚"
    },
    {
      title: "Total Students",
      value: totalStudents,
      icon: "👨‍🎓"
    },
    {
      title: "Assigned Courses",
      value: courses.length,
      icon: "✅"
    }
  ];

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>INSTRUCTOR WORKSPACE</p>

          <h1 style={styles.heading}>My Courses 📚</h1>

          <p style={styles.subtitle}>
            View and manage your assigned courses.
          </p>
        </div>
      </header>

      <section style={styles.stats}>
        {stats.map((stat) => (
          <div key={stat.title} style={styles.statCard}>
            <span style={styles.statIcon}>{stat.icon}</span>

            <p style={styles.statText}>{stat.title}</p>

            <h2 style={styles.statNumber}>{stat.value}</h2>
          </div>
        ))}
      </section>

      <section style={styles.courseSection}>
        <div style={styles.sectionHeader}>
          <div>
            <h2 style={styles.sectionTitle}>Assigned Courses</h2>

            <p style={styles.subtitle}>
              Your teaching courses and details
            </p>
          </div>

          <input
            type="text"
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={styles.search}
          />
        </div>

        {loading ? (
          <p style={styles.empty}>Loading your courses...</p>
        ) : error ? (
          <p style={styles.error}>{error}</p>
        ) : (
          <div style={styles.cards}>
            {filteredCourses.length > 0 ? (
              filteredCourses.map((course) => (
                <div key={course.id} style={styles.card}>
                  <div style={styles.cardTop}>
                    <div style={styles.courseIcon}>📚</div>

                    <span style={styles.status}>Assigned</span>
                  </div>

                  <h2 style={styles.courseName}>
                    {course.course_name}
                  </h2>

                  <p style={styles.description}>
                    {course.description ||
                      "No course description available."}
                  </p>

                  <div style={styles.details}>
                    <p style={styles.detailRow}>
                      <span>⏳ Duration</span>
                      <strong>
                        {course.duration || "Not specified"}
                      </strong>
                    </p>

                    <p style={styles.detailRow}>
                      <span>👨‍🎓 Students</span>
                      <strong>
                        {course.total_students || 0}
                      </strong>
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p style={styles.empty}>
                {courses.length === 0
                  ? "No courses have been assigned to you yet."
                  : "No courses found."}
              </p>
            )}
          </div>
        )}
      </section>

      <footer style={styles.footer}>
        © 2026 Grade Up. Learn Better. Grow Smarter. Achieve More.
      </footer>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    padding: "18px 20px",
    background: "#f5fbf7",
    fontFamily: "Arial, sans-serif",
    fontSize: "13px"
  },

  header: {
    marginBottom: "16px"
  },

  eyebrow: {
    color: "#059669",
    fontSize: "10px",
    fontWeight: "bold",
    letterSpacing: "1px",
    margin: "0 0 5px"
  },

  heading: {
    color: "#064e3b",
    fontSize: "22px",
    margin: "5px 0"
  },

  subtitle: {
    color: "#718579",
    fontSize: "13px",
    margin: "4px 0"
  },

  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "12px",
    marginBottom: "16px"
  },

  statCard: {
    background: "white",
    padding: "16px",
    borderRadius: "8px",
    border: "1px solid #e1f2e8",
    boxShadow: "0 2px 5px rgba(0,0,0,0.03)"
  },

  statIcon: {
    fontSize: "20px"
  },

  statText: {
    color: "#718579",
    fontSize: "13px",
    margin: "8px 0 4px"
  },

  statNumber: {
    color: "#047857",
    fontSize: "22px",
    margin: 0
  },

  courseSection: {
    background: "white",
    padding: "16px",
    borderRadius: "8px",
    border: "1px solid #e1f2e8"
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "12px"
  },

  sectionTitle: {
    color: "#064e3b",
    fontSize: "16px",
    margin: "0 0 4px"
  },

  search: {
    padding: "10px 11px",
    border: "1px solid #ccebd9",
    borderRadius: "5px",
    outline: "none",
    fontSize: "13px",
    width: "190px"
  },

  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "12px"
  },

  card: {
    background: "#f8fdf9",
    padding: "14px",
    borderRadius: "7px",
    border: "1px solid #e1f2e8"
  },

  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center"
  },

  courseIcon: {
    fontSize: "18px",
    background: "#d1fae5",
    width: "34px",
    height: "34px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: "6px"
  },

  status: {
    padding: "4px 8px",
    borderRadius: "15px",
    fontSize: "11px",
    fontWeight: "bold",
    background: "#d1fae5",
    color: "#047857"
  },

  courseName: {
    color: "#064e3b",
    fontSize: "16px",
    marginTop: "10px",
    marginBottom: "6px"
  },

  description: {
    color: "#718579",
    fontSize: "13px",
    lineHeight: "1.5",
    minHeight: "38px",
    margin: "5px 0"
  },

  details: {
    borderTop: "1px solid #e1f2e8",
    marginTop: "10px",
    paddingTop: "6px"
  },

  detailRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: "8px",
    color: "#718579",
    fontSize: "13px",
    margin: "7px 0"
  },

  empty: {
    color: "#718579",
    padding: "12px",
    fontSize: "13px"
  },

  error: {
    color: "#dc2626",
    padding: "12px",
    fontSize: "13px"
  },

  footer: {
    textAlign: "center",
    color: "#94a3a0",
    fontSize: "12px",
    marginTop: "20px"
  }
};

export default MyCourses;

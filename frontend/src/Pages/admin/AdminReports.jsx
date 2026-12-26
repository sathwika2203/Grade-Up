
import React, { useEffect, useState } from "react";

function AdminReports() {
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState({
    students: 0,
    instructors: 0,
    courses: 0,
    assessments: 0
  });

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const API_URL =
    import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please login as Admin.");
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`
      };

      const [statsResponse, coursesResponse] = await Promise.all([
        fetch(`${API_URL}/api/admin/stats`, { headers }),
        fetch(`${API_URL}/api/admin/courses`, { headers })
      ]);

      const statsData = await statsResponse.json();
      const coursesData = await coursesResponse.json();

      if (!statsResponse.ok || !statsData.success) {
        throw new Error(
          statsData.message || "Unable to fetch statistics"
        );
      }

      if (!coursesResponse.ok || !coursesData.success) {
        throw new Error(
          coursesData.message || "Unable to fetch courses"
        );
      }

      const actualStats = statsData.stats || statsData;

      setStats({
        students: Number(actualStats.students ?? 0),
        instructors: Number(actualStats.instructors ?? 0),
        courses: Number(actualStats.courses ?? 0),
        assessments: Number(
          actualStats.assessments ??
          actualStats.activeAssessments ??
          0
        )
      });

      setCourses(
        Array.isArray(coursesData.courses)
          ? coursesData.courses
          : []
      );

    } catch (err) {
      console.error("Admin Reports Error:", err);
      setError(err.message || "Unable to load reports.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const reports = [
    {
      title: "Total Students",
      value: stats.students,
      icon: "👨‍🎓"
    },
    {
      title: "Total Instructors",
      value: stats.instructors,
      icon: "👩‍🏫"
    },
    {
      title: "Total Courses",
      value: stats.courses,
      icon: "📚"
    },
    {
      title: "Total Assessments",
      value: stats.assessments,
      icon: "📝"
    }
  ];

  const filteredCourses = courses.filter((course) =>
    (course.course_name || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div style={styles.container}>

      {/* HEADER */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>Admin Reports</h1>
          <p style={styles.subtitle}>
            Monitor live platform statistics and course information.
          </p>
        </div>

        <div style={styles.headerIcon}>📊</div>
      </div>

      {loading ? (
        <div style={styles.message}>
          Loading live reports...
        </div>
      ) : error ? (
        <div style={styles.error}>
          {error}
          <br />
          <button style={styles.button} onClick={fetchReports}>
            Retry
          </button>
        </div>
      ) : (
        <>

          {/* STATISTICS CARDS */}
          <div style={styles.cards}>
            {reports.map((report) => (
              <div style={styles.card} key={report.title}>
                <div style={styles.icon}>{report.icon}</div>

                <p style={styles.cardTitle}>
                  {report.title}
                </p>

                <h2 style={styles.cardValue}>
                  {report.value}
                </h2>
              </div>
            ))}
          </div>

          {/* COURSE OVERVIEW */}
          <div style={styles.overview}>
            <div>
              <h3 style={styles.overviewTitle}>
                Course Overview
              </h3>

              <p style={styles.overviewText}>
                Live information from courses created by Admin.
              </p>
            </div>

            <div style={styles.average}>
              <h2 style={styles.averageValue}>
                {courses.length}
              </h2>

              <span>Available Courses</span>
            </div>
          </div>

          {/* COURSE REPORTS */}
          <div style={styles.section}>

            <div style={styles.sectionHeader}>
              <div>
                <h2 style={styles.sectionTitle}>
                  Live Course Reports
                </h2>

                <p style={styles.subtitle}>
                  Actual courses, instructors and enrolled students.
                </p>
              </div>

              <input
                type="text"
                placeholder="Search course..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={styles.search}
              />
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Course Name</th>
                    <th style={styles.th}>Instructor</th>
                    <th style={styles.th}>Duration</th>
                    <th style={styles.th}>Students</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCourses.map((course) => (
                    <tr key={course.id}>
                      <td style={styles.td}>
                        <b style={{ color: "#14532d" }}>
                          {course.course_name}
                        </b>
                      </td>

                      <td style={styles.td}>
                        {course.instructor_name || "Not Assigned"}
                      </td>

                      <td style={styles.td}>
                        {course.duration || "-"}
                      </td>

                      <td style={styles.td}>
                        <b>
                          {Number(course.total_students || 0)}
                        </b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredCourses.length === 0 && (
              <div style={styles.empty}>
                {courses.length === 0
                  ? "No courses have been created yet."
                  : "No matching courses found."}
              </div>
            )}
          </div>

          {/* FOOTER ACTIONS */}
          <div style={styles.footer}>
            <p>
              📌 Reports are fetched from the platform database.
            </p>

            <div style={styles.footerActions}>
              <button
                style={styles.button}
                onClick={fetchReports}
              >
                🔄 Refresh
              </button>

              <button
                style={styles.button}
                onClick={() => window.print()}
              >
                🖨️ Print Report
              </button>
            </div>
          </div>

        </>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: "18px 20px",
    background: "#f3faf5",
    minHeight: "100vh",
    fontFamily: "Arial, sans-serif",
    color: "#14532d",
    fontSize: "13px"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px"
  },

  heading: {
    color: "#14532d",
    fontSize: "22px",
    margin: "0 0 5px"
  },

  subtitle: {
    color: "#64748b",
    fontSize: "13px",
    margin: 0
  },

  headerIcon: {
    fontSize: "22px",
    background: "#dcfce7",
    padding: "9px",
    borderRadius: "7px"
  },

  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "12px",
    marginBottom: "16px"
  },

  card: {
    background: "white",
    padding: "16px",
    borderRadius: "8px",
    border: "1px solid #dcfce7",
    boxShadow: "0 2px 7px rgba(22, 101, 52, 0.04)",
    minHeight: "90px"
  },

  icon: {
    fontSize: "20px",
    marginBottom: "5px"
  },

  cardTitle: {
    color: "#64748b",
    fontSize: "13px",
    margin: "0 0 5px"
  },

  cardValue: {
    color: "#15803d",
    fontSize: "22px",
    margin: 0
  },

  overview: {
    background: "#dcfce7",
    border: "1px solid #bbf7d0",
    padding: "14px 16px",
    borderRadius: "8px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "16px",
    color: "#166534",
    fontSize: "13px"
  },

  overviewTitle: {
    fontSize: "16px",
    margin: "0 0 5px"
  },

  overviewText: {
    fontSize: "13px",
    margin: 0
  },

  average: {
    textAlign: "center",
    background: "white",
    padding: "10px 16px",
    borderRadius: "7px",
    fontSize: "13px"
  },

  averageValue: {
    fontSize: "22px",
    margin: "0 0 3px"
  },

  section: {
    background: "white",
    padding: "16px",
    borderRadius: "9px",
    border: "1px solid #dcfce7",
    boxShadow: "0 2px 8px rgba(22, 101, 52, 0.04)"
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "12px"
  },

  sectionTitle: {
    color: "#14532d",
    fontSize: "16px",
    margin: "0 0 5px"
  },

  search: {
    padding: "10px 11px",
    border: "1px solid #bbf7d0",
    borderRadius: "5px",
    outline: "none",
    fontSize: "13px",
    minWidth: "180px"
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "480px"
  },

  th: {
    padding: "10px 11px",
    background: "#ecfdf5",
    color: "#166534",
    textAlign: "left",
    fontSize: "13px",
    fontWeight: "600"
  },

  td: {
    padding: "10px 11px",
    borderBottom: "1px solid #f0fdf4",
    color: "#475569",
    fontSize: "13px"
  },

  empty: {
    textAlign: "center",
    padding: "16px",
    color: "#64748b",
    fontSize: "13px"
  },

  message: {
    padding: "22px",
    textAlign: "center",
    color: "#166534",
    fontSize: "13px"
  },

  error: {
    padding: "16px",
    textAlign: "center",
    color: "#b91c1c",
    background: "#fee2e2",
    borderRadius: "7px",
    fontSize: "13px"
  },

  footer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "16px",
    color: "#64748b",
    fontSize: "13px"
  },

  footerActions: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap"
  },

  button: {
    padding: "9px 14px",
    background: "#16a34a",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "12px"
  }
};

export default AdminReports;

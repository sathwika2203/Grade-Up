
import React, { useEffect, useState } from "react";

const API_URL = "https://grade-up-production.up.railway.app/api/instructor";

function InstructorStudents() {
  const token = localStorage.getItem("token");

  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [error, setError] = useState("");

  // Fetch instructor's assigned courses
  useEffect(() => {
    const fetchCourses = async () => {
      try {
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

        const assignedCourses = data.courses || [];
        setCourses(assignedCourses);

        if (assignedCourses.length > 0) {
          setSelectedCourse(String(assignedCourses[0].id));
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingCourses(false);
      }
    };

    fetchCourses();
  }, [token]);

  // Fetch students for selected course
  useEffect(() => {
    const fetchStudents = async () => {
      if (!selectedCourse) {
        setStudents([]);
        return;
      }

      try {
        setLoadingStudents(true);
        setError("");

        const response = await fetch(
          `${API_URL}/courses/${selectedCourse}/students`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch students");
        }

        setStudents(data.students || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingStudents(false);
      }
    };

    fetchStudents();
  }, [selectedCourse, token]);

  const filteredStudents = students.filter((student) =>
    `${student.name} ${student.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <p style={styles.eyebrow}>INSTRUCTOR WORKSPACE</p>

        <h1 style={styles.heading}>My Students 👨‍🎓</h1>

        <p style={styles.subtitle}>
          View students enrolled in your assigned courses.
        </p>
      </header>

      <section style={styles.stats}>
        <div style={styles.statCard}>
          <span style={styles.icon}>📚</span>
          <p style={styles.statTitle}>My Courses</p>
          <h2 style={styles.statValue}>{courses.length}</h2>
        </div>

        <div style={styles.statCard}>
          <span style={styles.icon}>👨‍🎓</span>
          <p style={styles.statTitle}>Students in Selected Course</p>
          <h2 style={styles.statValue}>{students.length}</h2>
        </div>
      </section>

      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <div>
            <h2 style={styles.sectionTitle}>Enrolled Students</h2>
            <p style={styles.subtitle}>
              Select a course to view its students.
            </p>
          </div>

          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            style={styles.select}
            disabled={loadingCourses || courses.length === 0}
          >
            <option value="">Select Course</option>

            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.course_name}
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          placeholder="Search student name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.search}
        />

        {loadingCourses ? (
          <p style={styles.message}>Loading courses...</p>
        ) : error ? (
          <p style={styles.error}>{error}</p>
        ) : !selectedCourse ? (
          <p style={styles.message}>
            No courses have been assigned to you yet.
          </p>
        ) : loadingStudents ? (
          <p style={styles.message}>Loading students...</p>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>ID</th>
                  <th style={styles.th}>Student Name</th>
                  <th style={styles.th}>Email Address</th>
                  <th style={styles.th}>Enrollment Date</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.length > 0 ? (
                  filteredStudents.map((student) => (
                    <tr key={student.id}>
                      <td style={styles.td}>{student.id}</td>

                      <td style={styles.td}>
                        <strong>{student.name}</strong>
                      </td>

                      <td style={styles.td}>{student.email}</td>

                      <td style={styles.td}>
                        {student.enrolled_at
                          ? new Date(
                              student.enrolled_at
                            ).toLocaleDateString()
                          : "-"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" style={styles.empty}>
                      {students.length === 0
                        ? "No students enrolled in this course yet."
                        : "No matching students found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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
    fontFamily: "Arial, sans-serif"
  },

  header: {
    marginBottom: "18px"
  },

  eyebrow: {
    color: "#059669",
    fontSize: "11px",
    fontWeight: "bold",
    letterSpacing: "1px"
  },

  heading: {
    color: "#064e3b",
    fontSize: "22px",
    margin: "6px 0"
  },

  subtitle: {
    color: "#718579",
    fontSize: "13px"
  },

  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "12px",
    marginBottom: "18px"
  },

  statCard: {
    background: "white",
    padding: "16px",
    borderRadius: "8px",
    border: "1px solid #e1f2e8"
  },

  icon: {
    fontSize: "22px"
  },

  statTitle: {
    color: "#718579",
    fontSize: "13px",
    margin: "8px 0 5px"
  },

  statValue: {
    color: "#047857",
    fontSize: "22px",
    margin: 0
  },

  section: {
    background: "white",
    padding: "16px",
    borderRadius: "9px",
    border: "1px solid #e1f2e8"
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "14px"
  },

  sectionTitle: {
    color: "#064e3b",
    fontSize: "16px",
    margin: "0 0 5px"
  },

  select: {
    padding: "10px 11px",
    border: "1px solid #ccebd9",
    borderRadius: "6px",
    fontSize: "13px",
    maxWidth: "240px"
  },

  search: {
    width: "100%",
    maxWidth: "300px",
    boxSizing: "border-box",
    padding: "10px 11px",
    border: "1px solid #ccebd9",
    borderRadius: "6px",
    fontSize: "13px",
    marginBottom: "14px",
    outline: "none"
  },

  tableWrapper: {
    width: "100%",
    overflowX: "auto"
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "13px",
    textAlign: "left"
  },

  th: {
    padding: "10px 11px",
    background: "#ecfdf5",
    color: "#047857",
    borderBottom: "1px solid #d1fae5",
    fontSize: "13px"
  },

  td: {
    padding: "10px 11px",
    color: "#52665a",
    borderBottom: "1px solid #e1f2e8",
    fontSize: "13px"
  },

  empty: {
    textAlign: "center",
    padding: "20px",
    color: "#718579",
    fontSize: "13px"
  },

  message: {
    color: "#718579",
    fontSize: "13px",
    padding: "14px"
  },

  error: {
    color: "#dc2626",
    fontSize: "13px",
    padding: "14px"
  },

  footer: {
    textAlign: "center",
    color: "#94a3a0",
    fontSize: "12px",
    marginTop: "24px"
  }
};

export default InstructorStudents;

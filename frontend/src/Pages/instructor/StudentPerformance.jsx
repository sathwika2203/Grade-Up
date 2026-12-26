
import React, { useEffect, useState } from "react";

function StudentPerformance() {
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [students, setStudents] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const API_URL =
    (import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app") +
    "/api/instructor";

  const fetchPerformance = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/performance`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load performance data");
      }

      setStudents(
        (data.students || []).map(student => ({
          ...student,
          id: student.student_id,
          name: student.student_name,
          course: student.courses || "No course",
          attempted: Number(student.attempted) || 0,
          average: Number(student.average) || 0,
          highest: Number(student.highest) || 0
        }))
      );

      setAttempts(data.attempts || []);

    } catch (err) {
      console.error("Performance fetch error:", err);
      setError(err.message || "Unable to load student performance");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerformance();
  }, []);

  const getStatus = (score) => {
    if (score >= 75) return "Excellent";
    if (score >= 50) return "Good";
    return "Needs Improvement";
  };

  const courses = [
    ...new Set(
      students.flatMap(student =>
        (student.course || "")
          .split(",")
          .map(course => course.trim())
          .filter(Boolean)
      )
    )
  ];

  const filteredStudents = students.filter(student => {
    const matchesSearch =
      (student.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (student.email || "").toLowerCase().includes(search.toLowerCase());

    const studentCourses = (student.course || "")
      .split(",")
      .map(course => course.trim());

    const matchesCourse =
      courseFilter === "All" || studentCourses.includes(courseFilter);

    const matchesStatus =
      statusFilter === "All" ||
      getStatus(student.average) === statusFilter;

    return matchesSearch && matchesCourse && matchesStatus;
  });

  const averageScore = students.length
    ? Math.round(
        students.reduce((sum, student) => sum + student.average, 0) /
        students.length
      )
    : 0;

  const excellent = students.filter(
    student => student.average >= 75
  ).length;

  const needsImprovement = students.filter(
    student => student.average < 50
  ).length;

  const totalAttempts = students.reduce(
    (sum, student) => sum + student.attempted,
    0
  );

  const getStudentAttempts = (studentId) =>
    attempts.filter(
      attempt => Number(attempt.student_id) === Number(studentId)
    );

  const styles = {
    container: {
      padding: "18px 20px",
      background: "#f7faf8",
      minHeight: "100vh",
      fontFamily: "Arial, sans-serif",
      color: "#263b30"
    },
    card: {
      background: "#fff",
      padding: "16px",
      borderRadius: "9px",
      border: "1px solid #e5eee7"
    },
    input: {
      padding: "10px 11px",
      border: "1px solid #dce7df",
      borderRadius: "6px",
      fontSize: "13px",
      outline: "none",
      background: "#fff"
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={{ fontSize: "22px", margin: "0 0 6px" }}>
        Student Performance
      </h2>

      <p style={{
        fontSize: "13px",
        color: "#819087",
        marginBottom: "16px"
      }}>
        Monitor student progress and assessment performance
      </p>

      {loading ? (
        <p style={{ textAlign: "center", padding: "30px", fontSize: "13px" }}>
          Loading student performance...
        </p>
      ) : error ? (
        <div style={{
          ...styles.card,
          color: "#c43f3f",
          textAlign: "center",
          padding: "20px"
        }}>
          <p style={{ fontSize: "13px" }}>{error}</p>
          <button
            onClick={fetchPerformance}
            style={{
              padding: "9px 14px",
              background: "#398b55",
              color: "#fff",
              border: "none",
              borderRadius: "5px",
              cursor: "pointer",
              fontSize: "12px"
            }}
          >
            Try Again
          </button>
        </div>
      ) : (
        <>
          {/* Overview Cards */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))",
            gap: "12px",
            marginBottom: "16px"
          }}>
            {[
              ["Total Students", students.length, "👨‍🎓"],
              ["Assessments Attempted", totalAttempts, "📝"],
              ["Average Score", averageScore + "%", "📊"],
              ["Excellent Performance", excellent, "🏆"],
              ["Needs Improvement", needsImprovement, "⚠️"]
            ].map(([title, value, icon]) => (
              <div key={title} style={styles.card}>
                <div style={{ fontSize: "20px" }}>{icon}</div>
                <p style={{
                  fontSize: "13px",
                  color: "#829087",
                  margin: "7px 0"
                }}>
                  {title}
                </p>
                <h3 style={{ fontSize: "20px", margin: 0 }}>
                  {value}
                </h3>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div style={{
            ...styles.card,
            marginBottom: "16px",
            display: "flex",
            flexWrap: "wrap",
            gap: "10px"
          }}>
            <input
              style={{ ...styles.input, flex: "1", minWidth: "180px" }}
              placeholder="Search student name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <select
              style={styles.input}
              value={courseFilter}
              onChange={e => setCourseFilter(e.target.value)}
            >
              <option value="All">All Courses</option>
              {courses.map(course => (
                <option key={course} value={course}>
                  {course}
                </option>
              ))}
            </select>

            <select
              style={styles.input}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="All">All Performance</option>
              <option value="Excellent">Excellent</option>
              <option value="Good">Good</option>
              <option value="Needs Improvement">Needs Improvement</option>
            </select>
          </div>

          {/* Student Table */}
          <div style={{
            ...styles.card,
            overflowX: "auto"
          }}>
            <h3 style={{ fontSize: "16px", margin: "0 0 12px" }}>
              Student Performance Details
            </h3>

            <table style={{
              width: "100%",
              minWidth: "700px",
              borderCollapse: "collapse",
              textAlign: "left"
            }}>
              <thead>
                <tr style={{ background: "#eff7f0" }}>
                  {[
                    "Student",
                    "Course",
                    "Attempts",
                    "Average Score",
                    "Highest",
                    "Status",
                    "Action"
                  ].map(item => (
                    <th key={item} style={{
                      padding: "10px 11px",
                      fontSize: "13px",
                      color: "#46634d"
                    }}>
                      {item}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map(student => {
                  const status = getStatus(student.average);

                  return (
                    <tr key={student.id} style={{
                      borderBottom: "1px solid #edf1ed"
                    }}>
                      <td style={{ padding: "10px 11px", fontSize: "13px" }}>
                        <b>{student.name}</b>
                        <div style={{
                          fontSize: "12px",
                          color: "#89948d",
                          marginTop: "3px"
                        }}>
                          {student.email}
                        </div>
                      </td>

                      <td style={{ padding: "10px 11px", fontSize: "13px" }}>
                        {student.course}
                      </td>

                      <td style={{ padding: "10px 11px", fontSize: "13px" }}>
                        {student.attempted}
                      </td>

                      <td style={{ padding: "10px 11px", minWidth: "110px" }}>
                        <b style={{ fontSize: "13px" }}>
                          {student.average}%
                        </b>
                        <div style={{
                          background: "#e8eee9",
                          height: "6px",
                          borderRadius: "5px",
                          marginTop: "5px"
                        }}>
                          <div style={{
                            width: Math.min(student.average, 100) + "%",
                            height: "6px",
                            background: "#49a66a",
                            borderRadius: "5px"
                          }} />
                        </div>
                      </td>

                      <td style={{ padding: "10px 11px", fontSize: "13px" }}>
                        {student.highest}%
                      </td>

                      <td style={{ padding: "10px 11px" }}>
                        <span style={{
                          padding: "5px 8px",
                          borderRadius: "5px",
                          fontSize: "11px",
                          background: status === "Excellent"
                            ? "#e4f6e9"
                            : status === "Good"
                            ? "#fff3d9"
                            : "#fde8e8",
                          color: status === "Excellent"
                            ? "#248347"
                            : status === "Good"
                            ? "#a87516"
                            : "#c43f3f"
                        }}>
                          {status}
                        </span>
                      </td>

                      <td style={{ padding: "10px 11px" }}>
                        <button
                          onClick={() => setSelectedStudent(student)}
                          style={{
                            background: "#e8f5e9",
                            color: "#27834b",
                            border: "none",
                            borderRadius: "5px",
                            padding: "7px 11px",
                            fontSize: "12px",
                            cursor: "pointer"
                          }}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredStudents.length === 0 && (
              <p style={{
                textAlign: "center",
                padding: "20px",
                fontSize: "13px",
                color: "#87938a"
              }}>
                No students found.
              </p>
            )}
          </div>

          {/* Student Details Popup */}
          {selectedStudent && (
            <div style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              zIndex: 1000
            }}>
              <div style={{
                background: "#fff",
                padding: "18px",
                borderRadius: "9px",
                width: "100%",
                maxWidth: "410px",
                maxHeight: "85vh",
                overflowY: "auto"
              }}>
                <h3 style={{ fontSize: "18px", marginTop: 0 }}>
                  Student Performance
                </h3>

                <p style={{ fontSize: "14px" }}>
                  <b>{selectedStudent.name}</b>
                </p>

                <p style={{ fontSize: "13px", color: "#77857b" }}>
                  {selectedStudent.email}
                </p>

                <hr style={{
                  border: "none",
                  borderTop: "1px solid #eee"
                }} />

                <p style={{ fontSize: "13px" }}>
                  Course: <b>{selectedStudent.course}</b>
                </p>

                <p style={{ fontSize: "13px" }}>
                  Assessments Attempted: <b>{selectedStudent.attempted}</b>
                </p>

                <p style={{ fontSize: "13px" }}>
                  Average Score: <b>{selectedStudent.average}%</b>
                </p>

                <p style={{ fontSize: "13px" }}>
                  Highest Score: <b>{selectedStudent.highest}%</b>
                </p>

                <p style={{ fontSize: "14px", fontWeight: "bold" }}>
                  Assessment-wise Performance
                </p>

                {getStudentAttempts(selectedStudent.id).length > 0 ? (
                  getStudentAttempts(selectedStudent.id).map(attempt => (
                    <div key={attempt.attempt_id} style={{
                      fontSize: "13px",
                      background: "#f1f8f2",
                      padding: "12px",
                      borderRadius: "5px",
                      marginBottom: "9px"
                    }}>
                      <b>{attempt.assessment_title}</b>
                      <p style={{ margin: "6px 0" }}>
                        Course: {attempt.course_name}
                      </p>
                      <p style={{ margin: "6px 0" }}>
                        Marks: {attempt.score} / {attempt.total_marks}
                      </p>
                      <p style={{ margin: "6px 0" }}>
                        Percentage: {Number(attempt.percentage) || 0}%
                      </p>
                      <p style={{ margin: "6px 0" }}>
                        Submitted: {attempt.submitted_at
                          ? new Date(attempt.submitted_at).toLocaleString()
                          : "Not available"}
                      </p>
                    </div>
                  ))
                ) : (
                  <p style={{
                    fontSize: "13px",
                    color: "#87938a",
                    background: "#f1f8f2",
                    padding: "12px",
                    borderRadius: "5px"
                  }}>
                    This student has not attempted any published assessment yet.
                  </p>
                )}

                <button
                  onClick={() => setSelectedStudent(null)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    background: "#398b55",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "13px",
                    marginTop: "10px"
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <p style={{
        textAlign: "center",
        fontSize: "12px",
        color: "#9aa59c",
        marginTop: "18px"
      }}>
        © 2026 Grade Up | Student Performance Monitoring
      </p>
    </div>
  );
}

export default StudentPerformance;

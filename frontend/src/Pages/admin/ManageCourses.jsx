
import React, { useEffect, useState } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function ManageCourses() {
  const [courses, setCourses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [students, setStudents] = useState([]);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructorId, setInstructorId] = useState("");
  const [duration, setDuration] = useState("");
  const [search, setSearch] = useState("");

  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [assignedStudentIds, setAssignedStudentIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  // API REQUEST HELPER
  const apiRequest = async (url, options = {}) => {
    const response = await fetch(`${API_URL}/api/admin${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  };

  // FETCH COURSES, INSTRUCTORS AND STUDENTS
  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [courseData, instructorData, studentData] =
        await Promise.all([
          apiRequest("/courses"),
          apiRequest("/instructors"),
          apiRequest("/students")
        ]);

      setCourses(courseData.courses || []);
      setInstructors(instructorData.instructors || []);
      setStudents(studentData.students || []);

    } catch (error) {
      console.error("Fetch data error:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setError("Please log in again. Authentication token not found.");
      setLoading(false);
      return;
    }

    fetchData();
  }, []);

  // ADD COURSE
  const addCourse = async () => {
    if (!name.trim() || !instructorId || !duration.trim()) {
      alert("Please fill all required fields.");
      return;
    }

    try {
      setSaving(true);

      const data = await apiRequest("/courses", {
        method: "POST",
        body: JSON.stringify({
          course_name: name.trim(),
          description: description.trim(),
          duration: duration.trim(),
          instructor_id: Number(instructorId)
        })
      });

      alert(data.message || "Course added successfully!");

      setName("");
      setDescription("");
      setInstructorId("");
      setDuration("");

      await fetchData();

    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  // DELETE COURSE
  const deleteCourse = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this course?"
    );

    if (!confirmDelete) return;

    try {
      const data = await apiRequest(`/courses/${id}`, {
        method: "DELETE"
      });

      alert(data.message || "Course deleted successfully!");

      if (String(selectedCourse) === String(id)) {
        setSelectedCourse("");
        setSelectedStudents([]);
        setAssignedStudentIds([]);
      }

      await fetchData();

    } catch (error) {
      alert(error.message);
    }
  };

  // SELECT COURSE AND LOAD EXISTING ASSIGNMENTS
  const handleCourseSelection = async (courseId) => {
    setSelectedCourse(courseId);
    setSelectedStudents([]);
    setAssignedStudentIds([]);

    if (!courseId) return;

    try {
      const data = await apiRequest(
        `/courses/${courseId}/students`
      );

      const assignedIds = (data.students || []).map(
        student => Number(student.id)
      );

      setAssignedStudentIds(assignedIds);
      setSelectedStudents(assignedIds);

    } catch (error) {
      console.error("Fetch assigned students error:", error);
      alert(error.message);
    }
  };

  // HANDLE STUDENT CHECKBOX
  const toggleStudent = (studentId) => {
    const id = Number(studentId);

    if (assignedStudentIds.includes(id)) {
      return;
    }

    setSelectedStudents(previous =>
      previous.includes(id)
        ? previous.filter(student => student !== id)
        : [...previous, id]
    );
  };

  // ASSIGN COURSE TO STUDENTS
  const assignCourse = async () => {
    if (!selectedCourse) {
      alert("Please select a course.");
      return;
    }

    const newStudentIds = selectedStudents.filter(
      id => !assignedStudentIds.includes(Number(id))
    );

    if (newStudentIds.length === 0) return;

    try {
      setAssigning(true);

      const data = await apiRequest(
        `/courses/${selectedCourse}/students`,
        {
          method: "POST",
          body: JSON.stringify({
            studentIds: newStudentIds
          })
        }
      );

      const updatedAssignedIds = [
        ...new Set([
          ...assignedStudentIds,
          ...newStudentIds
        ])
      ];

      setAssignedStudentIds(updatedAssignedIds);
      setSelectedStudents(updatedAssignedIds);

      alert(
        `${data.message || "Course assigned successfully!"}\n` +
        `New assignments: ${data.assignedCount ?? newStudentIds.length}`
      );

      await fetchData();

    } catch (error) {
      console.error("Assign course error:", error);
      alert(error.message);
    } finally {
      setAssigning(false);
    }
  };

  const allSelectedAssigned =
    selectedStudents.length > 0 &&
    selectedStudents.every(id =>
      assignedStudentIds.includes(Number(id))
    );

  // SEARCH FILTER
  const filteredCourses = courses.filter(course => {
    const courseName = course.course_name || "";
    const instructorName = course.instructor_name || "";

    return (
      courseName.toLowerCase().includes(search.toLowerCase()) ||
      instructorName.toLowerCase().includes(search.toLowerCase())
    );
  });

  const assignedInstructorCount = new Set(
    courses
      .filter(course => course.instructor_id)
      .map(course => course.instructor_id)
  ).size;

  const selectedCourseName = courses.find(
    course => String(course.id) === String(selectedCourse)
  )?.course_name;

  // UI
  return (
    <div style={styles.container}>

      {/* HEADER */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>Manage Courses</h1>
          <p style={styles.subtitle}>
            Create, organize and manage Grade Up learning courses.
          </p>
        </div>

        <div style={styles.headerIcon}>📚</div>
      </div>

      {/* STATISTICS */}
      <div style={styles.stats}>
        <div style={styles.statCard}>
          <span style={styles.statIcon}>📖</span>
          <h2 style={styles.statValue}>{courses.length}</h2>
          <p style={styles.statLabel}>Total Courses</p>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>👨‍🏫</span>
          <h2 style={styles.statValue}>{assignedInstructorCount}</h2>
          <p style={styles.statLabel}>Instructors Assigned</p>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>🎓</span>
          <h2 style={styles.statValue}>{students.length}</h2>
          <p style={styles.statLabel}>Registered Students</p>
        </div>
      </div>

      {/* ADD COURSE */}
      <div style={styles.card}>
        <h2 style={styles.sectionTitle}>➕ Add New Course</h2>

        <p style={styles.sectionSubtitle}>
          Enter the course information below.
        </p>

        <div style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Course Name *</label>
            <input
              type="text"
              placeholder="Enter course name"
              value={name}
              onChange={e => setName(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Instructor *</label>
            <select
              value={instructorId}
              onChange={e => setInstructorId(e.target.value)}
              style={styles.input}
            >
              <option value="">Select Instructor</option>

              {instructors.map(instructor => (
                <option key={instructor.id} value={instructor.id}>
                  {instructor.name}
                </option>
              ))}
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Duration *</label>
            <input
              type="text"
              placeholder="Example: 3 Months"
              value={duration}
              onChange={e => setDuration(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Description</label>
            <input
              type="text"
              placeholder="Enter course description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              style={styles.input}
            />
          </div>
        </div>

        <button
          onClick={addCourse}
          disabled={saving || instructors.length === 0}
          style={{
            ...styles.addButton,
            opacity: saving || instructors.length === 0 ? 0.6 : 1
          }}
        >
          {saving ? "Adding..." : "+ Add Course"}
        </button>

        {instructors.length === 0 && !loading && (
          <p style={styles.warning}>
            No instructors available. Please check the instructor API.
          </p>
        )}
      </div>

      {/* ASSIGN COURSE TO STUDENTS */}
      <div style={styles.card}>
        <h2 style={styles.sectionTitle}>
          🎓 Assign Courses to Students
        </h2>

        <p style={styles.sectionSubtitle}>
          Select a course and choose the students who should be enrolled.
        </p>

        <div style={styles.field}>
          <label style={styles.label}>Select Course</label>

          <select
            value={selectedCourse}
            onChange={e => handleCourseSelection(e.target.value)}
            style={styles.input}
          >
            <option value="">Choose a course</option>

            {courses.map(course => (
              <option key={course.id} value={course.id}>
                {course.course_name}
              </option>
            ))}
          </select>
        </div>

        {selectedCourse && (
          <>
            <div style={styles.assignmentHeader}>
              <b style={{ color: "#14532d" }}>
                Students for {selectedCourseName}
              </b>

              <span style={styles.duration}>
                {assignedStudentIds.length} Assigned / {students.length} Students
              </span>
            </div>

            {students.length === 0 ? (
              <p style={styles.empty}>
                No registered students available.
              </p>
            ) : (
              <div style={styles.studentList}>
                {students.map(student => {
                  const isAssigned = assignedStudentIds.includes(
                    Number(student.id)
                  );

                  return (
                    <label
                      key={student.id}
                      style={{
                        ...styles.studentItem,
                        background: isAssigned ? "#dcfce7" : "#f3faf5"
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedStudents.includes(
                          Number(student.id)
                        )}
                        disabled={isAssigned}
                        onChange={() => toggleStudent(student.id)}
                      />

                      <span style={{ flex: 1 }}>
                        <b>{student.name}</b>
                        <small style={styles.studentEmail}>
                          {student.email}
                        </small>
                      </span>

                      {isAssigned && (
                        <span style={styles.assignedLabel}>
                          Assigned ✓
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            )}

            <button
              onClick={assignCourse}
              disabled={
                assigning ||
                students.length === 0 ||
                allSelectedAssigned ||
                selectedStudents.length === 0
              }
              style={{
                ...styles.addButton,
                marginTop: "10px",
                background: allSelectedAssigned ? "#15803d" : "#16a34a",
                opacity: assigning ? 0.6 : 1,
                cursor: allSelectedAssigned || assigning
                  ? "not-allowed"
                  : "pointer"
              }}
            >
              {assigning
                ? "Assigning..."
                : allSelectedAssigned
                  ? "Assigned ✓"
                  : "Assign Selected Students"}
            </button>
          </>
        )}
      </div>

      {/* COURSE LIST */}
      <div style={styles.card}>
        <div style={styles.listHeader}>
          <div>
            <h2 style={styles.sectionTitle}>Course List</h2>
            <p style={styles.sectionSubtitle}>
              Manage all available courses.
            </p>
          </div>

          <input
            type="text"
            placeholder="Search courses..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={styles.search}
          />
        </div>

        {loading ? (
          <p style={styles.empty}>Loading courses...</p>
        ) : error ? (
          <div style={styles.error}>{error}</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Course ID</th>
                  <th style={styles.th}>Course Name</th>
                  <th style={styles.th}>Instructor</th>
                  <th style={styles.th}>Duration</th>
                  <th style={styles.th}>Students</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredCourses.map(course => (
                  <tr key={course.id}>
                    <td style={styles.td}>#{course.id}</td>

                    <td style={styles.td}>
                      <b style={{ color: "#14532d" }}>
                        {course.course_name}
                      </b>
                    </td>

                    <td style={styles.td}>
                      {course.instructor_name || "Not assigned"}
                    </td>

                    <td style={styles.td}>
                      <span style={styles.duration}>
                        {course.duration || "-"}
                      </span>
                    </td>

                    <td style={styles.td}>
                      🎓 {Number(course.total_students || 0)}
                    </td>

                    <td style={styles.td}>
                      <button
                        onClick={() => deleteCourse(course.id)}
                        style={styles.deleteButton}
                      >
                        🗑 Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && filteredCourses.length === 0 && (
          <div style={styles.empty}>
            <div style={{ fontSize: "20px" }}>🔍</div>
            <h3 style={{ fontSize: "14px" }}>No courses found</h3>
            <p>Try another course or instructor name.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// UPDATED STYLES
const styles = {
  container: {
    padding: "18px 20px",
    minHeight: "100vh",
    background: "#f3faf5",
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

  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "12px",
    marginBottom: "16px"
  },

  statCard: {
    background: "white",
    padding: "13px 15px",
    borderRadius: "8px",
    border: "1px solid #dcfce7",
    boxShadow: "0 2px 7px rgba(22, 101, 52, 0.04)",
    minHeight: "85px"
  },

  statIcon: {
    fontSize: "19px"
  },

  statValue: {
    color: "#15803d",
    fontSize: "22px",
    margin: "4px 0"
  },

  statLabel: {
    color: "#64748b",
    fontSize: "13px",
    margin: 0
  },

  card: {
    background: "white",
    padding: "16px",
    borderRadius: "9px",
    border: "1px solid #dcfce7",
    boxShadow: "0 2px 8px rgba(22, 101, 52, 0.04)",
    marginBottom: "16px"
  },

  sectionTitle: {
    color: "#14532d",
    fontSize: "16px",
    margin: "0 0 5px"
  },

  sectionSubtitle: {
    color: "#64748b",
    fontSize: "13px",
    margin: "0 0 12px"
  },

  form: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "12px",
    marginBottom: "12px"
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    marginBottom: "10px"
  },

  label: {
    color: "#166534",
    fontSize: "13px",
    fontWeight: "bold"
  },

  input: {
    padding: "10px 11px",
    border: "1px solid #bbf7d0",
    borderRadius: "5px",
    outline: "none",
    fontSize: "13px",
    width: "100%",
    boxSizing: "border-box"
  },

  addButton: {
    padding: "9px 14px",
    background: "#16a34a",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "12px"
  },

  listHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "12px"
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
    minWidth: "580px"
  },

  th: {
    padding: "10px 11px",
    background: "#ecfdf5",
    color: "#166534",
    textAlign: "left",
    fontSize: "13px"
  },

  td: {
    padding: "10px 11px",
    borderBottom: "1px solid #f0fdf4",
    color: "#475569",
    fontSize: "13px"
  },

  duration: {
    background: "#dcfce7",
    color: "#15803d",
    padding: "4px 7px",
    borderRadius: "15px",
    fontSize: "12px"
  },

  assignedLabel: {
    background: "#bbf7d0",
    color: "#166534",
    padding: "4px 7px",
    borderRadius: "4px",
    fontSize: "12px",
    fontWeight: "bold"
  },

  deleteButton: {
    padding: "7px 12px",
    background: "#fee2e2",
    color: "#dc2626",
    border: "none",
    borderRadius: "4px",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "12px"
  },

  empty: {
    textAlign: "center",
    padding: "18px",
    color: "#64748b",
    fontSize: "13px"
  },

  warning: {
    color: "#dc2626",
    fontSize: "13px",
    marginTop: "10px"
  },

  error: {
    color: "#dc2626",
    background: "#fef2f2",
    padding: "12px",
    borderRadius: "5px",
    fontSize: "13px"
  },

  assignmentHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "12px",
    marginBottom: "10px",
    fontSize: "13px"
  },

  studentList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "8px",
    maxHeight: "240px",
    overflowY: "auto",
    padding: "10px",
    border: "1px solid #dcfce7",
    borderRadius: "6px"
  },

  studentItem: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    padding: "9px",
    borderRadius: "5px",
    cursor: "pointer",
    fontSize: "13px",
    color: "#14532d"
  },

  studentEmail: {
    display: "block",
    color: "#64748b",
    fontSize: "12px",
    marginTop: "3px"
  }
};

export default ManageCourses;

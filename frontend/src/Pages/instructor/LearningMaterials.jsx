
import React, { useState, useEffect } from "react";

const API_URL =
  (import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app") +
  "/api/instructor";

function LearningMaterials() {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [materials, setMaterials] = useState([]);

  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [search, setSearch] = useState("");

  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  // API REQUEST
  const apiRequest = async (url, options = {}) => {
    const response = await fetch(`${API_URL}${url}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  };

  // FETCH ASSIGNED COURSES
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoadingCourses(true);
        setError("");

        const data = await apiRequest("/courses");
        const assignedCourses = data.courses || [];

        setCourses(assignedCourses);

        if (assignedCourses.length > 0) {
          setCourseId(String(assignedCourses[0].id));
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingCourses(false);
      }
    };

    fetchCourses();
  }, []);

  // FETCH COURSE MATERIALS
  const fetchMaterials = async () => {
    if (!courseId) {
      setMaterials([]);
      return;
    }

    try {
      setLoadingMaterials(true);
      setError("");

      const data = await apiRequest(
        `/courses/${courseId}/materials`
      );

      setMaterials(data.materials || []);
    } catch (err) {
      setError(err.message);
      setMaterials([]);
    } finally {
      setLoadingMaterials(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, [courseId]);

  // SELECT PDF FILE
  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const extension = selectedFile.name
      .split(".")
      .pop()
      .toLowerCase();

    if (
      extension !== "pdf" ||
      selectedFile.type !== "application/pdf"
    ) {
      alert("Only PDF files are allowed.");
      e.target.value = "";
      setFile(null);
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      alert("PDF file size must be less than 10 MB.");
      e.target.value = "";
      setFile(null);
      return;
    }

    try {
      const signatureBuffer = await selectedFile
        .slice(0, 5)
        .arrayBuffer();

      const signature = new TextDecoder().decode(
        signatureBuffer
      );

      if (signature !== "%PDF-") {
        alert("Invalid PDF file. Please select a genuine PDF.");
        e.target.value = "";
        setFile(null);
        return;
      }

      setFile(selectedFile);
    } catch (err) {
      alert("Unable to validate the selected file.");
      e.target.value = "";
      setFile(null);
    }
  };

  // UPLOAD MATERIAL
  const addMaterial = async () => {
    if (!title.trim()) {
      alert("Please enter the material title.");
      return;
    }

    if (!courseId) {
      alert("Please select a course.");
      return;
    }

    if (!file) {
      alert("Please select a PDF file.");
      return;
    }

    const formData = new FormData();

    formData.append("title", title.trim());
    formData.append("file", file);

    try {
      setUploading(true);
      setError("");

      const data = await apiRequest(
        `/courses/${courseId}/materials`,
        {
          method: "POST",
          body: formData
        }
      );

      alert(data.message || "PDF uploaded successfully!");

      setTitle("");
      setFile(null);

      const fileInput = document.getElementById("materialFile");

      if (fileInput) {
        fileInput.value = "";
      }

      await fetchMaterials();
    } catch (err) {
      setError(err.message);
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  // DELETE MATERIAL
  const deleteMaterial = async (id) => {
    if (!window.confirm("Are you sure you want to delete this material?")) {
      return;
    }

    try {
      const data = await apiRequest(
        `/materials/${id}`,
        {
          method: "DELETE"
        }
      );

      alert(data.message || "Material deleted successfully.");

      await fetchMaterials();
    } catch (err) {
      alert(err.message);
    }
  };

  // SEARCH MATERIALS
  const filteredMaterials = materials.filter((item) =>
    item.title?.toLowerCase().includes(search.toLowerCase())
  );

  const selectedCourse = courses.find(
    (course) => String(course.id) === String(courseId)
  );

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <p style={styles.eyebrow}>INSTRUCTOR WORKSPACE</p>

        <h1 style={styles.heading}>
          Learning Materials 📂
        </h1>

        <p style={styles.subtitle}>
          Upload and manage PDF learning resources for your students.
        </p>
      </header>

      {/* STATISTICS */}
      <section style={styles.stats}>
        <div style={styles.statCard}>
          <span style={styles.statIcon}>📁</span>
          <p style={styles.statText}>Total Materials</p>
          <h2 style={styles.statNumber}>
            {materials.length}
          </h2>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>📚</span>
          <p style={styles.statText}>Courses Covered</p>
          <h2 style={styles.statNumber}>
            {materials.length > 0 ? 1 : 0}
          </h2>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>📄</span>
          <p style={styles.statText}>PDF Materials</p>
          <h2 style={styles.statNumber}>
            {materials.filter((m) =>
              m.file_path?.toLowerCase().endsWith(".pdf")
            ).length}
          </h2>
        </div>
      </section>

      {/* UPLOAD MATERIAL */}
      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>
          ＋ Upload New Material
        </h2>

        <p style={styles.subtitle}>
          Add PDF study materials to your assigned courses.
        </p>

        <div style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>
              Material Title
            </label>

            <input
              type="text"
              placeholder="Enter material title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={styles.input}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              Assigned Course
            </label>

            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              style={styles.input}
              disabled={loadingCourses || courses.length === 0}
            >
              <option value="">
                {loadingCourses
                  ? "Loading courses..."
                  : "Select Course"}
              </option>

              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.course_name}
                </option>
              ))}
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>
              Select PDF File
            </label>

            <input
              id="materialFile"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              style={styles.input}
            />
          </div>
        </div>

        {file && (
          <p style={styles.fileInfo}>
            Selected PDF: {file.name}
          </p>
        )}

        <p style={styles.fileNote}>
          Only genuine PDF files are allowed. Maximum size: 10 MB.
        </p>

        <button
          onClick={addMaterial}
          style={{
            ...styles.button,
            opacity: uploading || !courseId ? 0.6 : 1
          }}
          disabled={uploading || !courseId}
        >
          {uploading ? "Uploading..." : "+ Upload PDF"}
        </button>

        {error && (
          <p style={styles.error}>
            {error}
          </p>
        )}
      </section>

      {/* UPLOADED MATERIALS */}
      <section style={styles.card}>
        <div style={styles.tableHeader}>
          <div>
            <h2 style={styles.sectionTitle}>
              Uploaded Materials
            </h2>

            <p style={styles.subtitle}>
              {selectedCourse
                ? `Materials for ${selectedCourse.course_name}`
                : "Select an assigned course to view materials."}
            </p>
          </div>

          <input
            type="text"
            placeholder="Search materials..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={styles.search}
          />
        </div>

        {loadingMaterials ? (
          <p style={styles.empty}>
            Loading materials...
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Material Title</th>
                  <th style={styles.th}>Course</th>
                  <th style={styles.th}>File Type</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredMaterials.length > 0 ? (
                  filteredMaterials.map((item) => (
                    <tr key={item.id}>
                      <td style={styles.td}>
                        📄 {item.title}
                      </td>

                      <td style={styles.td}>
                        {selectedCourse?.course_name || "-"}
                      </td>

                      <td style={styles.td}>
                        <span style={styles.fileType}>
                          PDF
                        </span>
                      </td>

                      <td style={styles.td}>
                        <button
                          onClick={() => deleteMaterial(item.id)}
                          style={styles.deleteButton}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" style={styles.empty}>
                      {search
                        ? "No matching materials found."
                        : "No materials uploaded for this course yet."}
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

  statIcon: {
    fontSize: "22px"
  },

  statText: {
    color: "#718579",
    fontSize: "13px",
    margin: "8px 0 5px"
  },

  statNumber: {
    color: "#047857",
    fontSize: "22px",
    margin: 0
  },

  card: {
    background: "white",
    padding: "16px",
    borderRadius: "9px",
    border: "1px solid #e1f2e8",
    marginTop: "16px"
  },

  sectionTitle: {
    color: "#064e3b",
    fontSize: "16px",
    margin: "0 0 6px"
  },

  form: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "12px",
    margin: "14px 0"
  },

  field: {
    display: "flex",
    flexDirection: "column",
    gap: "6px"
  },

  label: {
    color: "#365b49",
    fontSize: "13px",
    fontWeight: "bold"
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 11px",
    border: "1px solid #ccebd9",
    borderRadius: "6px",
    outline: "none",
    fontSize: "13px",
    background: "#fbfefc"
  },

  fileInfo: {
    color: "#047857",
    fontSize: "13px"
  },

  fileNote: {
    color: "#718579",
    fontSize: "12px",
    marginBottom: "12px"
  },

  button: {
    padding: "10px 14px",
    background: "#059669",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "12px"
  },

  tableHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "14px"
  },

  search: {
    padding: "10px 11px",
    border: "1px solid #ccebd9",
    borderRadius: "6px",
    outline: "none",
    fontSize: "13px",
    width: "220px",
    boxSizing: "border-box"
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
    minWidth: "470px",
    fontSize: "13px"
  },

  th: {
    padding: "10px 11px",
    background: "#ecfdf5",
    color: "#065f46",
    fontSize: "13px"
  },

  td: {
    padding: "10px 11px",
    borderBottom: "1px solid #e5f2e9",
    color: "#365b49",
    fontSize: "13px"
  },

  fileType: {
    background: "#d1fae5",
    color: "#047857",
    padding: "4px 8px",
    borderRadius: "5px",
    fontSize: "11px",
    fontWeight: "bold"
  },

  deleteButton: {
    padding: "7px 12px",
    background: "#fee2e2",
    color: "#dc2626",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontSize: "12px"
  },

  empty: {
    textAlign: "center",
    padding: "16px",
    color: "#718579",
    fontSize: "13px"
  },

  error: {
    color: "#dc2626",
    fontSize: "13px",
    marginTop: "12px"
  },

  footer: {
    textAlign: "center",
    color: "#94a3a0",
    fontSize: "12px",
    marginTop: "24px"
  }
};

export default LearningMaterials;

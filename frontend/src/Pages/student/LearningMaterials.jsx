
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function LearningMaterials() {
  const [searchParams] = useSearchParams();

  const courseId = searchParams.get("courseId");

  const [materials, setMaterials] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // FETCH MATERIALS WHEN COURSE ID CHANGES
  useEffect(() => {
    fetchMaterials();
  }, [courseId]);

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      setError("");
      setSelectedMaterial(null);

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login to view learning materials.");
      }

      // COURSE-SPECIFIC API OR ALL MATERIALS API
      const materialsUrl = courseId
        ? `${API_URL}/api/student/materials?courseId=${encodeURIComponent(courseId)}`
        : `${API_URL}/api/student/materials`;

      const response = await fetch(materialsUrl, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load learning materials."
        );
      }

      setMaterials(
        Array.isArray(result.materials) ? result.materials : []
      );

    } catch (err) {
      console.error("Student Materials Error:", err);
      setError(err.message);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  };

  const getFileType = (filePath) => {
    if (!filePath) return "FILE";

    const extension = filePath.split(".").pop().toLowerCase();

    return extension.toUpperCase();
  };

  const getFileIcon = (filePath) => {
    const type = getFileType(filePath);

    if (type === "PDF") return "📕";
    if (["DOC", "DOCX"].includes(type)) return "📝";
    if (["PPT", "PPTX"].includes(type)) return "📊";
    if (type === "TXT") return "📄";

    return "📁";
  };

  const getFileUrl = (filePath) => {
    if (!filePath) return "";

    if (filePath.startsWith("http")) {
      return filePath;
    }

    return `${API_URL}${filePath.startsWith("/") ? "" : "/"}${filePath}`;
  };

  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "-";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const filteredMaterials = materials.filter((material) => {
    const searchText = search.toLowerCase();

    return (
      (material.title || "").toLowerCase().includes(searchText) ||
      (material.course_name || "").toLowerCase().includes(searchText) ||
      (material.instructor_name || "").toLowerCase().includes(searchText)
    );
  });

  // SELECTED COURSE NAME
  const selectedCourseName = materials.length > 0
    ? materials[0].course_name
    : "";

  return (
    <div className="lm">
      <style>{css}</style>

      {/* HEADER */}
      <header className="lm-header">
        <div>
          <span className="lm-label">
            YOUR LEARNING LIBRARY
          </span>

          <h1>Learning Materials 📚</h1>

          <p>
            {courseId
              ? selectedCourseName
                ? `Study materials for ${selectedCourseName}.`
                : "Access study materials for your selected course."
              : "Access study resources uploaded by your instructors."}
          </p>

          {courseId && (
            <span className="lm-course-badge">
              Selected Course
            </span>
          )}
        </div>

        <div className="lm-header-icon">📖</div>
      </header>

      {/* STATISTICS */}
      <section className="lm-stats">
        <div className="lm-stat">
          <span>📁</span>
          <p>Total Materials</p>
          <strong>{loading ? "..." : materials.length}</strong>
        </div>

        <div className="lm-stat">
          <span>📚</span>
          <p>Courses Covered</p>
          <strong>
            {loading
              ? "..."
              : new Set(materials.map(m => m.course_id)).size}
          </strong>
        </div>

        <div className="lm-stat">
          <span>📄</span>
          <p>PDF Resources</p>
          <strong>
            {loading
              ? "..."
              : materials.filter(
                  m => getFileType(m.file_path) === "PDF"
                ).length}
          </strong>
        </div>
      </section>

      {/* SEARCH */}
      <section className="lm-controls">
        <div className="lm-search">
          <span>🔍</span>

          <input
            type="text"
            placeholder="Search materials, courses or instructors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </section>

      {/* MATERIALS */}
      <section className="lm-section">
        <div className="lm-heading">
          <h2>
            {courseId
              ? "Course Study Materials"
              : "Available Study Materials"}
          </h2>

          <span>
            {loading ? "Loading..." : `${filteredMaterials.length} Resources`}
          </span>
        </div>

        {loading ? (
          <div className="lm-empty">
            <span>⏳</span>
            <h3>Loading learning materials...</h3>
          </div>
        ) : error ? (
          <div className="lm-empty">
            <span>⚠️</span>
            <h3>Unable to load materials</h3>
            <p>{error}</p>

            <button onClick={fetchMaterials}>
              Try Again
            </button>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="lm-empty">
            <span>📂</span>

            <h3>
              {materials.length === 0
                ? "No learning materials available"
                : "No materials found"}
            </h3>

            <p>
              {materials.length === 0
                ? courseId
                  ? "Your instructor has not uploaded materials for this course yet."
                  : "Your instructors have not uploaded materials for your assigned courses yet."
                : "Try searching with another keyword."}
            </p>

            {search && (
              <button onClick={() => setSearch("")}>
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <div className="lm-grid">
            {filteredMaterials.map((material) => (
              <div className="lm-card" key={material.id}>
                <div className="lm-card-top">
                  <div className="lm-icon">
                    {getFileIcon(material.file_path)}
                  </div>

                  <span className="lm-type">
                    {getFileType(material.file_path)}
                  </span>
                </div>

                <h3>{material.title}</h3>

                <p className="lm-description">
                  Course learning material uploaded by your instructor.
                </p>

                <div className="lm-info">
                  <span>
                    📚 {material.course_name}
                  </span>

                  <span>
                    👩‍🏫 {material.instructor_name || "Instructor"}
                  </span>

                  <span>
                    📅 {formatDate(material.created_at)}
                  </span>
                </div>

                <button
                  className="lm-button"
                  onClick={() => setSelectedMaterial(material)}
                >
                  View Details →
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MATERIAL DETAILS */}
      {selectedMaterial && (
        <div
          className="lm-overlay"
          onClick={() => setSelectedMaterial(null)}
        >
          <div
            className="lm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="lm-close"
              onClick={() => setSelectedMaterial(null)}
            >
              ✕
            </button>

            <div className="lm-modal-icon">
              {getFileIcon(selectedMaterial.file_path)}
            </div>

            <h2>{selectedMaterial.title}</h2>

            <div className="lm-modal-info">
              <p>
                <b>Course:</b> {selectedMaterial.course_name}
              </p>

              <p>
                <b>Instructor:</b>{" "}
                {selectedMaterial.instructor_name || "-"}
              </p>

              <p>
                <b>File Type:</b>{" "}
                {getFileType(selectedMaterial.file_path)}
              </p>

              <p>
                <b>Uploaded:</b>{" "}
                {formatDate(selectedMaterial.created_at)}
              </p>
            </div>

            {selectedMaterial.file_path ? (
              <div className="lm-file-actions">
                <a
                  href={getFileUrl(selectedMaterial.file_path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lm-button"
                >
                  Open Material ↗
                </a>

                <a
                  href={getFileUrl(selectedMaterial.file_path)}
                  download
                  className="lm-download"
                >
                  ⬇ Download Material
                </a>
              </div>
            ) : (
              <div className="lm-notice">
                The material file is not available.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOTIVATION */}
      <section className="lm-motivation">
        <span>🌱</span>

        <div>
          <h3>Knowledge grows when you keep learning!</h3>
          <p>Make time for one new concept every day.</p>
        </div>
      </section>
    </div>
  );
}

const css = `
.lm {
  min-height: 100vh;
  padding: 22px;
  background: #f6fcf8;
  color: #14432d;
  font-family: "Segoe UI", sans-serif;
}

.lm * {
  box-sizing: border-box;
}

.lm-header {
  padding: 22px;
  border-radius: 13px;
  background: linear-gradient(120deg, #c9eed8, #eafaf0);
  display: flex;
  align-items: center;
  justify-content: space-between;
  animation: lm-up .6s ease-out;
}

.lm-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.5px;
  color: #32845a;
}

.lm-header h1 {
  margin: 7px 0;
  font-size: 24px;
}

.lm-header p {
  color: #527362;
  font-size: 13px;
  margin-bottom: 0;
}

.lm-course-badge {
  display: inline-block;
  margin-top: 9px;
  padding: 6px 11px;
  border-radius: 15px;
  background: #d6f1df;
  color: #176b43;
  font-size: 11px;
  font-weight: 700;
}

.lm-header-icon {
  font-size: 42px;
}

.lm-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 14px;
  margin: 18px 0;
}

.lm-stat {
  background: white;
  border: 1px solid #dcefe3;
  border-radius: 11px;
  padding: 17px;
  transition: .25s;
  animation: lm-up .7s ease-out;
}

.lm-stat:hover {
  transform: translateY(-3px);
  box-shadow: 0 7px 17px #1f7a4d1f;
}

.lm-stat span {
  font-size: 20px;
}

.lm-stat p {
  color: #718477;
  font-size: 12px;
  margin: 8px 0;
}

.lm-stat strong {
  font-size: 23px;
}

.lm-controls {
  display: flex;
  gap: 10px;
  margin: 20px 0;
}

.lm-search {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  max-width: 450px;
  background: white;
  padding: 0 12px;
  border: 1px solid #dcefe3;
  border-radius: 8px;
}

.lm-search span {
  font-size: 14px;
}

.lm-search input {
  width: 100%;
  padding: 12px 0;
  border: none;
  outline: none;
  color: #14432d;
  font-size: 13px;
}

.lm-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.lm-heading h2 {
  font-size: 17px;
  margin: 0;
}

.lm-heading span {
  color: #718477;
  font-size: 12px;
}

.lm-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 15px;
}

.lm-card {
  background: white;
  border: 1px solid #dcefe3;
  border-radius: 12px;
  padding: 18px;
  transition: .25s;
  animation: lm-up .7s ease-out;
}

.lm-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px #1f7a4d1a;
}

.lm-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.lm-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: #e8f8ee;
  display: grid;
  place-items: center;
  font-size: 22px;
}

.lm-type {
  padding: 5px 10px;
  border-radius: 15px;
  background: #e6f5eb;
  color: #23834e;
  font-size: 10px;
  font-weight: 700;
}

.lm-card h3 {
  margin: 13px 0 7px;
  font-size: 15px;
}

.lm-description {
  min-height: 35px;
  color: #718477;
  font-size: 12px;
  line-height: 1.5;
}

.lm-info {
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 11px;
  color: #527362;
  margin: 14px 0;
}

.lm-button {
  display: block;
  width: 100%;
  padding: 10px;
  border: none;
  border-radius: 7px;
  background: #2b8a5b;
  color: white;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
  text-decoration: none;
  transition: .25s;
}

.lm-button:hover {
  background: #176b43;
}

.lm-empty {
  text-align: center;
  background: white;
  border-radius: 11px;
  padding: 32px 17px;
}

.lm-empty span {
  font-size: 29px;
}

.lm-empty h3 {
  font-size: 16px;
}

.lm-empty p {
  color: #718477;
  font-size: 13px;
}

.lm-empty button {
  padding: 9px 15px;
  border: none;
  border-radius: 7px;
  background: #2b8a5b;
  color: white;
  font-size: 12px;
  cursor: pointer;
}

.lm-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(15, 45, 29, .5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 15px;
}

.lm-modal {
  position: relative;
  width: 100%;
  max-width: 400px;
  background: white;
  border-radius: 13px;
  padding: 23px;
  box-shadow: 0 20px 50px #0002;
}

.lm-close {
  position: absolute;
  top: 11px;
  right: 11px;
  border: none;
  background: #edf8f0;
  color: #24784b;
  border-radius: 50%;
  width: 29px;
  height: 29px;
  font-size: 12px;
  cursor: pointer;
}

.lm-modal-icon {
  font-size: 32px;
  margin-bottom: 10px;
}

.lm-modal h2 {
  font-size: 18px;
  margin-bottom: 9px;
}

.lm-modal-info {
  background: #f2faf4;
  border-radius: 8px;
  padding: 11px;
  margin: 14px 0;
  font-size: 12px;
}

.lm-modal-info p {
  margin: 8px 0;
}

.lm-file-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.lm-download {
  display: block;
  text-align: center;
  padding: 10px;
  border: 1px solid #b9d9c3;
  border-radius: 7px;
  color: #17683d;
  text-decoration: none;
  font-size: 12px;
  font-weight: 600;
}

.lm-notice {
  padding: 10px;
  background: #fff8e8;
  color: #87621c;
  border-radius: 7px;
  font-size: 12px;
}

.lm-motivation {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  margin-top: 20px;
  background: #e3f7ea;
  border-radius: 11px;
}

.lm-motivation > span {
  font-size: 27px;
}

.lm-motivation h3 {
  margin: 0 0 6px;
  font-size: 15px;
}

.lm-motivation p {
  margin: 0;
  color: #527362;
  font-size: 12px;
}

@keyframes lm-up {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media(max-width: 650px) {
  .lm {
    padding: 13px;
  }

  .lm-header {
    padding: 16px;
  }

  .lm-header h1 {
    font-size: 19px;
  }

  .lm-header-icon {
    font-size: 30px;
  }

  .lm-heading {
    align-items: flex-start;
    gap: 7px;
    flex-direction: column;
  }

  .lm-grid {
    grid-template-columns: 1fr;
  }
}

@media(prefers-reduced-motion: reduce) {
  .lm-card, .lm-stat, .lm-header {
    animation: none;
  }
}
`;

export default LearningMaterials;

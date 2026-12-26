
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function MyAssessments() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [assessments, setAssessments] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAssessments = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        setError("Please login again to view assessments.");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/student/assessments`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch assessments");
      }

      setAssessments(data.assessments || []);
    } catch (err) {
      console.error("Assessment loading error:", err);
      setError(err.message || "Unable to load assessments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssessments();
  }, []);

  // Group assessments using their course names.
  const subjects = useMemo(() => {
    const grouped = {};

    assessments.forEach((assessment) => {
      const subject = assessment.course_name || "Other Courses";

      if (!grouped[subject]) {
        grouped[subject] = {
          name: subject,
          assessments: [],
          available: 0,
          completed: 0
        };
      }

      grouped[subject].assessments.push(assessment);

      if (assessment.attempt_id) {
        grouped[subject].completed += 1;
      } else {
        grouped[subject].available += 1;
      }
    });

    return Object.values(grouped).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [assessments]);

  const subjectAssessments = useMemo(() => {
    if (!selectedSubject) return [];

    return assessments.filter(
      (assessment) =>
        (assessment.course_name || "Other Courses") === selectedSubject
    );
  }, [assessments, selectedSubject]);

  const filteredAssessments = subjectAssessments.filter((assessment) => {
    const term = search.toLowerCase();

    const matchesSearch =
      (assessment.title || "").toLowerCase().includes(term) ||
      (assessment.course_name || "").toLowerCase().includes(term);

    const status = assessment.attempt_id ? "Completed" : "Available";

    return matchesSearch && (filter === "All" || status === filter);
  });

  const availableCount = subjectAssessments.filter(
    (a) => !a.attempt_id
  ).length;

  const completedCount = subjectAssessments.length - availableCount;

  const stats = [
    ["📚", subjectAssessments.length, "Total Assessments", "All"],
    ["⏳", availableCount, "Available", "Available"],
    ["✅", completedCount, "Completed", "Completed"]
  ];

  const resetFilters = () => {
    setSearch("");
    setFilter("All");
  };

  const openSubject = (subject) => {
    setSelectedSubject(subject);
    resetFilters();
  };

  const backToSubjects = () => {
    setSelectedSubject(null);
    resetFilters();
  };

  const handleAttempt = (assessment) => {
    if (assessment.attempt_id) return;

    navigate("/student/take-assessment", {
      state: {
        assessmentId: assessment.id,
        title: assessment.title,
        course: assessment.course_name,
        duration: assessment.duration_minutes,
        totalMarks: assessment.total_marks
      }
    });
  };

  const getSubjectIcon = (subject) => {
    const name = subject.toLowerCase();

    if (name.includes("java")) return "☕";
    if (name.includes("python")) return "🐍";
    if (name.includes("web")) return "🌐";
    if (name.includes("javascript")) return "💻";
    if (name.includes("database") || name.includes("sql")) return "🗄️";
    if (name.includes("spring")) return "🌱";

    return "📘";
  };

  return (
    <div style={styles.container}>
      <style>{css}</style>

      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>My Assessments</h1>
          <p style={styles.subtitle}>
            Test your knowledge and track your learning progress.
          </p>
        </div>

        <div className="ma-icon" style={styles.headerIcon}>
          📝
        </div>
      </div>

      {loading && (
        <div className="ma-loading" style={styles.empty}>
          <h3>Loading assessments...</h3>
          <p>Please wait while we fetch your assessments.</p>
        </div>
      )}

      {!loading && error && (
        <div style={styles.empty}>
          <div style={{ fontSize: "22px" }}>⚠️</div>
          <h3>Unable to load assessments</h3>
          <p>{error}</p>

          <button
            className="ma-button"
            onClick={fetchAssessments}
            style={styles.retryButton}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* SUBJECT SELECTION PAGE */}
          {!selectedSubject && (
            <>
              <div style={styles.subjectHeading}>
                <div>
                  <h2 style={styles.sectionTitle}>Choose Your Subject</h2>
                  <p style={styles.subtitle}>
                    Select a subject to view its assessments.
                  </p>
                </div>

                <span style={styles.countBadge}>
                  {subjects.length} Subjects
                </span>
              </div>

              {subjects.length === 0 ? (
                <div style={styles.empty}>
                  <div style={{ fontSize: "28px" }}>📚</div>
                  <h3>No assessments available</h3>
                  <p>
                    Your instructor has not published any assessments
                    for your assigned courses yet.
                  </p>
                </div>
              ) : (
                <div style={styles.subjectGrid}>
                  {subjects.map((subject, index) => (
                    <div
                      key={subject.name}
                      role="button"
                      tabIndex={0}
                      className="ma-card ma-subject"
                      style={{
                        ...styles.subjectCard,
                        animationDelay: `${Math.min(index, 8) * 0.07}s`
                      }}
                      onClick={() => openSubject(subject.name)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openSubject(subject.name);
                        }
                      }}
                    >
                      <div style={styles.subjectTop}>
                        <div
                          className="ma-icon"
                          style={styles.subjectIcon}
                        >
                          {getSubjectIcon(subject.name)}
                        </div>

                        <span style={styles.subjectArrow}>→</span>
                      </div>

                      <h3 style={styles.subjectTitle}>
                        {subject.name}
                      </h3>

                      <p style={styles.subjectDescription}>
                        {subject.assessments.length} Assessments
                      </p>

                      <div style={styles.subjectStats}>
                        <span>
                          ⏳ {subject.available} Available
                        </span>
                        <span>
                          ✅ {subject.completed} Completed
                        </span>
                      </div>

                      <div style={styles.progressTrack}>
                        <div
                          style={{
                            ...styles.progressFill,
                            width: `${
                              subject.assessments.length
                                ? (subject.completed /
                                    subject.assessments.length) *
                                  100
                                : 0
                            }%`
                          }}
                        />
                      </div>

                      <p style={styles.viewText}>
                        View Assessments →
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* SELECTED SUBJECT ASSESSMENTS PAGE */}
          {selectedSubject && (
            <>
              <button
                className="ma-button"
                onClick={backToSubjects}
                style={styles.backButton}
              >
                ← Back to Subjects
              </button>

              <div style={styles.selectedSubjectHeader}>
                <div
                  className="ma-icon"
                  style={styles.selectedSubjectIcon}
                >
                  {getSubjectIcon(selectedSubject)}
                </div>

                <div>
                  <h2 style={styles.sectionTitle}>
                    {selectedSubject}
                  </h2>
                  <p style={styles.subtitle}>
                    View and attempt assessments for this subject.
                  </p>
                </div>
              </div>

              <div style={styles.statsGrid}>
                {stats.map(([icon, count, label, value]) => (
                  <div
                    key={value}
                    role="button"
                    tabIndex={0}
                    aria-pressed={filter === value}
                    className={`ma-card ma-stat ${
                      filter === value ? "ma-active" : ""
                    }`}
                    style={styles.statCard}
                    onClick={() => setFilter(value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setFilter(value);
                      }
                    }}
                  >
                    <div style={styles.statIcon}>{icon}</div>
                    <h2 style={styles.statNumber}>
                      {count}
                    </h2>
                    <p>{label}</p>
                  </div>
                ))}
              </div>

              <div style={styles.filterSection}>
                <input
                  type="search"
                  className="ma-field"
                  aria-label="Search assessments"
                  placeholder="Search assessments..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={styles.search}
                />

                <select
                  className="ma-field"
                  aria-label="Filter by status"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  style={styles.select}
                >
                  <option value="All">All Assessments</option>
                  <option value="Available">Available</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div style={styles.sectionHeader}>
                <h2>Assessment List</h2>
                <span>
                  {filteredAssessments.length} assessments found
                </span>
              </div>

              <div style={styles.grid}>
                {filteredAssessments.length > 0 ? (
                  filteredAssessments.map((assessment, index) => {
                    const completed = Boolean(assessment.attempt_id);
                    const total = Number(assessment.total_marks);

                    const percent =
                      total > 0
                        ? Math.min(
                            100,
                            (Number(assessment.score || 0) / total) * 100
                          )
                        : 0;

                    return (
                      <div
                        key={assessment.id}
                        className="ma-card ma-item"
                        style={{
                          ...styles.card,
                          animationDelay: `${Math.min(index, 8) * 0.07}s`
                        }}
                      >
                        <div style={styles.cardTop}>
                          <div
                            className="ma-icon"
                            style={styles.assessmentIcon}
                          >
                            📝
                          </div>

                          <span
                            style={{
                              ...styles.status,
                              background: completed
                                ? "#e5e7eb"
                                : "#dcfce7",
                              color: completed
                                ? "#4b5563"
                                : "#15803d"
                            }}
                          >
                            {completed ? "Completed" : "Available"}
                          </span>
                        </div>

                        <h3 style={styles.cardTitle}>
                          {assessment.title}
                        </h3>

                        <p style={styles.course}>
                          📚 {assessment.course_name}
                        </p>

                        <p style={styles.instructor}>
                          Instructor:{" "}
                          {assessment.instructor_name || "Not specified"}
                        </p>

                        <div style={styles.details}>
                          <div>
                            <span>⏱️</span>
                            <p>
                              {assessment.duration_minutes} Minutes
                            </p>
                          </div>

                          <div>
                            <span>🏆</span>
                            <p>{assessment.total_marks} Marks</p>
                          </div>
                        </div>

                        {completed && assessment.score != null && (
                          <>
                            <div style={styles.score}>
                              Your Score: {assessment.score} /{" "}
                              {assessment.total_marks}
                            </div>

                            <div className="ma-bar">
                              <i style={{ width: `${percent}%` }} />
                            </div>
                          </>
                        )}

                        <button
                          className="ma-button"
                          onClick={() => handleAttempt(assessment)}
                          disabled={completed}
                          style={{
                            ...styles.button,
                            background: completed
                              ? "#d1d5db"
                              : "#16a34a",
                            cursor: completed
                              ? "not-allowed"
                              : "pointer"
                          }}
                        >
                          {completed
                            ? "Assessment Completed ✓"
                            : "Attempt Assessment →"}
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div style={styles.empty}>
                    <div style={{ fontSize: "23px" }}>🔍</div>

                    <h3>
                      {subjectAssessments.length === 0
                        ? "No assessments available"
                        : "No assessments found"}
                    </h3>

                    <p>
                      {subjectAssessments.length === 0
                        ? "No assessments are available for this subject."
                        : "Try changing your search or filter."}
                    </p>

                    {subjectAssessments.length > 0 && (
                      <button
                        className="ma-button"
                        onClick={resetFilters}
                        style={styles.retryButton}
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

const css = `
.ma-card {
  transition: transform .25s, box-shadow .25s, border-color .25s;
}

.ma-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 18px rgba(22,101,52,.15) !important;
}

.ma-subject {
  cursor: pointer;
  user-select: none;
  display: flex;
  flex-direction: column;
  animation: ma-up .45s ease-out backwards;
}

.ma-subject:focus-visible,
.ma-stat:focus-visible {
  outline: 2px solid #16a34a;
  outline-offset: 2px;
}

.ma-active {
  border-color: #16a34a !important;
  box-shadow: 0 0 0 2px #bbf7d0 !important;
}

.ma-item {
  display: flex;
  flex-direction: column;
  animation: ma-up .45s ease-out backwards;
}

.ma-item button {
  margin-top: auto !important;
}

.ma-icon {
  display: inline-block;
  transition: transform .3s;
}

.ma-card:hover .ma-icon {
  transform: rotate(-10deg) scale(1.15);
}

.ma-field {
  transition: box-shadow .2s;
}

.ma-field:focus {
  box-shadow: 0 0 0 3px #bbf7d0;
}

.ma-button {
  transition: transform .2s, box-shadow .2s;
}

.ma-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 5px 12px rgba(22,101,52,.25);
}

.ma-button:active:not(:disabled) {
  transform: scale(.96);
}

.ma-bar {
  height: 6px;
  background: #dcfce7;
  border-radius: 5px;
  overflow: hidden;
  margin-bottom: 9px;
}

.ma-bar i {
  display: block;
  height: 100%;
  background: #16a34a;
  animation: ma-grow .9s ease-out;
}

.ma-loading {
  animation: ma-pulse 1.2s ease-in-out infinite;
}

@keyframes ma-up {
  from { opacity: 0; transform: translateY(10px); }
}

@keyframes ma-grow {
  from { width: 0; }
}

@keyframes ma-pulse {
  50% { opacity: .5; }
}

@media(prefers-reduced-motion: reduce) {
  .ma-card,
  .ma-icon,
  .ma-button,
  .ma-bar i,
  .ma-loading {
    animation: none !important;
    transition: none !important;
  }
}
`;

const styles = {
  container: {
    padding: "18px 20px",
    minHeight: "100vh",
    background: "#f3faf5",
    fontFamily: "Arial, sans-serif",
    fontSize: "13px"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px"
  },

  heading: {
    color: "#14532d",
    fontSize: "24px",
    margin: "0 0 6px"
  },

  subtitle: {
    color: "#64748b",
    margin: 0,
    fontSize: "13px"
  },

  headerIcon: {
    fontSize: "24px",
    background: "#dcfce7",
    padding: "9px",
    borderRadius: "8px"
  },

  subjectHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "16px"
  },

  sectionTitle: {
    color: "#14532d",
    fontSize: "19px",
    margin: "0 0 6px"
  },

  countBadge: {
    background: "#dcfce7",
    color: "#15803d",
    padding: "7px 12px",
    borderRadius: "20px",
    fontWeight: "bold",
    fontSize: "12px"
  },

  subjectGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "14px"
  },

  subjectCard: {
    background: "white",
    padding: "17px",
    borderRadius: "10px",
    border: "1px solid #dcfce7",
    boxShadow: "0 2px 7px rgba(22,101,52,.05)"
  },

  subjectTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px"
  },

  subjectIcon: {
    fontSize: "27px",
    background: "#ecfdf5",
    padding: "9px",
    borderRadius: "9px"
  },

  subjectArrow: {
    color: "#16a34a",
    fontSize: "21px",
    fontWeight: "bold"
  },

  subjectTitle: {
    color: "#14532d",
    fontSize: "17px",
    margin: "0 0 6px"
  },

  subjectDescription: {
    color: "#64748b",
    fontSize: "13px",
    margin: "0 0 14px"
  },

  subjectStats: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "7px",
    color: "#64748b",
    fontSize: "11px",
    marginBottom: "11px"
  },

  progressTrack: {
    height: "6px",
    background: "#dcfce7",
    borderRadius: "5px",
    overflow: "hidden"
  },

  progressFill: {
    height: "100%",
    background: "#16a34a",
    borderRadius: "5px",
    transition: "width .3s"
  },

  viewText: {
    color: "#15803d",
    fontWeight: "bold",
    fontSize: "12px",
    margin: "13px 0 0"
  },

  backButton: {
    background: "#166534",
    color: "white",
    border: "none",
    borderRadius: "7px",
    padding: "9px 14px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "bold",
    marginBottom: "15px"
  },

  selectedSubjectHeader: {
    display: "flex",
    alignItems: "center",
    gap: "13px",
    background: "white",
    border: "1px solid #dcfce7",
    borderRadius: "9px",
    padding: "14px",
    marginBottom: "16px"
  },

  selectedSubjectIcon: {
    fontSize: "26px",
    background: "#ecfdf5",
    padding: "9px",
    borderRadius: "9px"
  },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
    gap: "10px",
    marginBottom: "15px"
  },

  statCard: {
    background: "white",
    padding: "13px 14px",
    borderRadius: "8px",
    border: "1px solid #dcfce7",
    boxShadow: "0 2px 7px rgba(22,101,52,.05)"
  },

  statIcon: {
    fontSize: "18px",
    marginBottom: "4px"
  },

  statNumber: {
    color: "#15803d",
    fontSize: "23px",
    margin: "4px 0"
  },

  filterSection: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
    marginBottom: "14px"
  },

  search: {
    flex: 1,
    minWidth: "190px",
    padding: "10px 12px",
    border: "1px solid #bbf7d0",
    borderRadius: "7px",
    outline: "none",
    fontSize: "13px"
  },

  select: {
    padding: "10px 12px",
    border: "1px solid #bbf7d0",
    borderRadius: "7px",
    background: "white",
    color: "#166534",
    fontSize: "13px"
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "8px",
    marginBottom: "11px",
    color: "#14532d",
    fontSize: "13px"
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "12px"
  },

  card: {
    background: "white",
    padding: "15px",
    borderRadius: "9px",
    border: "1px solid #dcfce7",
    boxShadow: "0 2px 7px rgba(22,101,52,.05)"
  },

  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "10px"
  },

  assessmentIcon: {
    fontSize: "19px",
    background: "#ecfdf5",
    padding: "7px",
    borderRadius: "7px"
  },

  status: {
    padding: "5px 9px",
    borderRadius: "15px",
    fontSize: "11px",
    fontWeight: "bold"
  },

  cardTitle: {
    color: "#14532d",
    fontSize: "16px",
    marginBottom: "6px"
  },

  course: {
    color: "#64748b",
    fontSize: "13px"
  },

  instructor: {
    color: "#64748b",
    fontSize: "12px"
  },

  details: {
    display: "flex",
    justifyContent: "space-between",
    gap: "8px",
    marginTop: "10px",
    padding: "9px 0",
    borderTop: "1px solid #f0fdf4",
    borderBottom: "1px solid #f0fdf4",
    fontSize: "12px"
  },

  score: {
    color: "#15803d",
    fontSize: "13px",
    fontWeight: "bold",
    margin: "9px 0"
  },

  button: {
    width: "100%",
    padding: "10px",
    color: "white",
    border: "none",
    borderRadius: "7px",
    fontSize: "12px",
    fontWeight: "bold",
    marginTop: "10px"
  },

  retryButton: {
    background: "#16a34a",
    color: "white",
    border: "none",
    borderRadius: "7px",
    padding: "9px 15px",
    cursor: "pointer",
    fontSize: "12px"
  },

  empty: {
    gridColumn: "1 / -1",
    textAlign: "center",
    padding: "28px 16px",
    background: "white",
    borderRadius: "9px",
    color: "#64748b",
    fontSize: "13px"
  }
};

export default MyAssessments;


import React, { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function Recommendations() {
  const [search, setSearch] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const headers = {
        Authorization: `Bearer ${token}`
      };

      const [resultsResponse, materialsResponse] = await Promise.all([
        fetch(`${API_URL}/api/student/results`, { headers }),
        fetch(`${API_URL}/api/student/materials`, { headers })
      ]);

      const resultsData = await resultsResponse.json();
      const materialsData = await materialsResponse.json();

      if (!resultsResponse.ok || !resultsData.success) {
        throw new Error(
          resultsData.message || "Unable to fetch assessment results."
        );
      }

      const results = resultsData.results || [];

      const materials =
        materialsResponse.ok && materialsData.success
          ? materialsData.materials || []
          : [];

      const courseMap = {};

      results.forEach((item) => {
        const courseId = item.course_id;

        if (!courseMap[courseId]) {
          courseMap[courseId] = {
            courseId,
            subject: item.course_name,
            totalPercentage: 0,
            assessmentCount: 0,
            materials: []
          };
        }

        const totalMarks = Number(item.total_marks);
        const score = Number(item.score);

        const percentage =
          totalMarks > 0 ? (score / totalMarks) * 100 : 0;

        courseMap[courseId].totalPercentage += percentage;
        courseMap[courseId].assessmentCount += 1;
      });

      materials.forEach((material) => {
        const courseId = material.course_id;

        if (courseMap[courseId]) {
          courseMap[courseId].materials.push(material.title);
        }
      });

      const generatedRecommendations = Object.values(courseMap).map(
        (course) => {
          const score =
            course.assessmentCount > 0
              ? course.totalPercentage / course.assessmentCount
              : 0;

          let level;
          let suggestion;
          let color;

          if (score >= 75) {
            level = "Excellent";
            color = "#16a34a";
            suggestion =
              "You are performing well in this course. Continue practising and explore advanced concepts.";
          } else if (score >= 50) {
            level = "Practice More";
            color = "#d97706";
            suggestion =
              "Your performance is moderate. Revise the learning materials and practise more assessment questions.";
          } else {
            level = "Needs Improvement";
            color = "#dc2626";
            suggestion =
              "Your performance needs improvement. Revisit the course materials, strengthen your fundamentals and attempt more practice questions.";
          }

          return {
            id: course.courseId,
            subject: course.subject,
            score: Number(score.toFixed(1)),
            level,
            suggestion,
            materials: course.materials,
            assessmentCount: course.assessmentCount,
            color,
            icon: "📘"
          };
        }
      );

      setRecommendations(generatedRecommendations);
    } catch (err) {
      console.error("Recommendation error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const averageScore =
    recommendations.length > 0
      ? recommendations.reduce(
          (sum, item) => sum + item.score,
          0
        ) / recommendations.length
      : 0;

  const strongTopics = recommendations.filter(
    (item) => item.score >= 75
  ).length;

  const weakTopics = recommendations.filter(
    (item) => item.score < 50
  ).length;

  const filteredRecommendations = recommendations.filter(
    (item) =>
      (item.subject || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>AI Learning Recommendations</h1>
          <p style={styles.subtitle}>
            Improve your skills with personalized learning guidance.
          </p>
        </div>

        <div style={styles.headerIcon}>🤖</div>
      </div>

      <div style={styles.info}>
        <div style={styles.infoIcon}>✨</div>
        <div>
          <h3 style={styles.infoHeading}>
            Personalized Learning Guidance
          </h3>
          <p style={styles.infoText}>
            Recommendations are generated using your actual
            assessment performance and available course materials.
          </p>
        </div>
      </div>

      <div style={styles.summary}>
        <div style={styles.summaryCard}>
          <span style={styles.summaryIcon}>📊</span>
          <h2 style={styles.summaryNumber}>
            {averageScore.toFixed(1)}%
          </h2>
          <p style={styles.summaryText}>Average Performance</p>
        </div>

        <div style={styles.summaryCard}>
          <span style={styles.summaryIcon}>🌟</span>
          <h2 style={styles.summaryNumber}>{strongTopics}</h2>
          <p style={styles.summaryText}>Strong Courses</p>
        </div>

        <div style={styles.summaryCard}>
          <span style={styles.summaryIcon}>📚</span>
          <h2 style={styles.summaryNumber}>{weakTopics}</h2>
          <p style={styles.summaryText}>Courses to Improve</p>
        </div>
      </div>

      <div style={styles.sectionHeader}>
        <div>
          <h2 style={styles.sectionTitle}>
            Recommended Learning Path
          </h2>
          <p style={styles.sectionSubtitle}>
            Course-wise performance and suggested actions
          </p>
        </div>

        <input
          type="text"
          placeholder="Search subject..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.search}
        />
      </div>

      {loading && (
        <div style={styles.empty}>
          <h3>Generating recommendations...</h3>
          <p>Please wait while we analyse your performance.</p>
        </div>
      )}

      {!loading && error && (
        <div style={styles.empty}>
          <div style={{ fontSize: "22px" }}>⚠️</div>
          <h3>Unable to load recommendations</h3>
          <p>{error}</p>
          <button
            onClick={fetchRecommendations}
            style={styles.retryButton}
          >
            Try Again
          </button>
        </div>
      )}

      {!loading && !error && (
        <div style={styles.grid}>
          {filteredRecommendations.length > 0 ? (
            filteredRecommendations.map((item) => (
              <div key={item.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <div style={styles.subjectIcon}>{item.icon}</div>

                  <span
                    style={{
                      ...styles.badge,
                      color: item.color,
                      background:
                        item.score >= 75
                          ? "#dcfce7"
                          : item.score >= 50
                          ? "#fef3c7"
                          : "#fee2e2"
                    }}
                  >
                    {item.level}
                  </span>
                </div>

                <h2 style={styles.subject}>{item.subject}</h2>

                <div style={styles.scoreRow}>
                  <span>Performance Score</span>
                  <strong style={{ color: item.color }}>
                    {item.score}%
                  </strong>
                </div>

                <div style={styles.progressBackground}>
                  <div
                    style={{
                      ...styles.progress,
                      width: `${Math.min(
                        Math.max(item.score, 0),
                        100
                      )}%`,
                      background: item.color
                    }}
                  />
                </div>

                <div style={styles.topicBox}>
                  <h4 style={styles.boxHeading}>
                    📚 Available Learning Materials
                  </h4>

                  {item.materials.length > 0 ? (
                    <ul style={styles.materialList}>
                      {item.materials.map((material, index) => (
                        <li key={index}>{material}</li>
                      ))}
                    </ul>
                  ) : (
                    <p style={styles.boxText}>
                      No learning materials uploaded yet.
                    </p>
                  )}
                </div>

                <div style={styles.suggestion}>
                  <h4 style={styles.boxHeading}>
                    💡 Recommended Action
                  </h4>
                  <p style={styles.boxText}>{item.suggestion}</p>
                </div>

                <p style={styles.assessmentCount}>
                  Based on {item.assessmentCount} completed
                  {item.assessmentCount === 1
                    ? " assessment"
                    : " assessments"}
                </p>
              </div>
            ))
          ) : (
            <div style={styles.empty}>
              <div style={{ fontSize: "22px" }}>📚</div>
              <h3>
                {recommendations.length === 0
                  ? "No recommendations available yet"
                  : "No subjects found"}
              </h3>
              <p>
                {recommendations.length === 0
                  ? "Complete an assessment to receive personalized learning recommendations."
                  : "Try searching for another subject."}
              </p>
            </div>
          )}
        </div>
      )}

      <div style={styles.footerNote}>
        <span>📌</span>
        <p>
          Recommendations are generated from actual assessment
          scores using performance-based rules. Complete more
          assessments to receive updated guidance.
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "18px 20px",
    minHeight: "100vh",
    background: "#f3faf5",
    fontFamily: "Arial, sans-serif"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "17px"
  },

  heading: {
    color: "#14532d",
    fontSize: "24px",
    margin: "0 0 6px"
  },

  subtitle: {
    color: "#64748b",
    fontSize: "13px",
    margin: 0
  },

  headerIcon: {
    fontSize: "23px",
    background: "#dcfce7",
    padding: "10px",
    borderRadius: "9px"
  },

  info: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    background: "#dcfce7",
    padding: "14px 16px",
    borderRadius: "9px",
    marginBottom: "17px",
    border: "1px solid #bbf7d0"
  },

  infoIcon: {
    fontSize: "22px"
  },

  infoHeading: {
    color: "#166534",
    fontSize: "16px",
    margin: "0 0 5px"
  },

  infoText: {
    color: "#475569",
    fontSize: "12px",
    margin: 0,
    lineHeight: "1.5"
  },

  summary: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))",
    gap: "13px",
    marginBottom: "19px"
  },

  summaryCard: {
    background: "white",
    padding: "15px 16px",
    borderRadius: "9px",
    border: "1px solid #dcfce7",
    boxShadow: "0 2px 7px rgba(22, 101, 52, 0.05)"
  },

  summaryIcon: {
    fontSize: "20px"
  },

  summaryNumber: {
    color: "#15803d",
    fontSize: "24px",
    margin: "7px 0 5px"
  },

  summaryText: {
    color: "#64748b",
    fontSize: "12px",
    margin: 0
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "15px",
    color: "#14532d"
  },

  sectionTitle: {
    fontSize: "19px",
    margin: "0 0 5px"
  },

  sectionSubtitle: {
    fontSize: "12px",
    color: "#64748b",
    margin: 0
  },

  search: {
    padding: "10px 12px",
    border: "1px solid #bbf7d0",
    borderRadius: "7px",
    outline: "none",
    fontSize: "13px",
    minWidth: "190px"
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "14px"
  },

  card: {
    background: "white",
    padding: "17px",
    borderRadius: "9px",
    border: "1px solid #dcfce7",
    boxShadow: "0 2px 7px rgba(22, 101, 52, 0.05)"
  },

  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px"
  },

  subjectIcon: {
    fontSize: "20px",
    background: "#ecfdf5",
    padding: "8px",
    borderRadius: "8px"
  },

  badge: {
    padding: "5px 9px",
    borderRadius: "20px",
    fontSize: "11px",
    fontWeight: "bold"
  },

  subject: {
    color: "#14532d",
    fontSize: "17px",
    margin: "0 0 13px"
  },

  scoreRow: {
    display: "flex",
    justifyContent: "space-between",
    color: "#64748b",
    fontSize: "12px",
    marginBottom: "7px"
  },

  progressBackground: {
    width: "100%",
    height: "7px",
    background: "#e5e7eb",
    borderRadius: "10px",
    overflow: "hidden"
  },

  progress: {
    height: "100%",
    borderRadius: "10px"
  },

  topicBox: {
    background: "#f0fdf4",
    padding: "12px",
    borderRadius: "7px",
    marginTop: "14px"
  },

  materialList: {
    fontSize: "12px",
    lineHeight: "1.7",
    color: "#64748b",
    paddingLeft: "18px",
    margin: "6px 0 0"
  },

  suggestion: {
    background: "#f8fafc",
    padding: "12px",
    borderRadius: "7px",
    marginTop: "10px"
  },

  boxHeading: {
    fontSize: "13px",
    margin: "0 0 6px",
    color: "#166534"
  },

  boxText: {
    fontSize: "12px",
    lineHeight: "1.6",
    color: "#64748b",
    margin: 0
  },

  assessmentCount: {
    color: "#94a3b8",
    fontSize: "11px",
    margin: "12px 0 0"
  },

  retryButton: {
    background: "#16a34a",
    color: "white",
    border: "none",
    borderRadius: "6px",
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
  },

  footerNote: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
    background: "white",
    padding: "13px",
    borderRadius: "8px",
    marginTop: "17px",
    border: "1px solid #dcfce7",
    color: "#64748b",
    fontSize: "12px",
    lineHeight: "1.6"
  }
};

export default Recommendations;

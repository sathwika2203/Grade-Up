
import React, { useEffect, useState } from "react";

const API_URL = "https://grade-up-production.up.railway.app";

function MyResults() {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ========================================
  // FETCH REAL RESULTS
  // ========================================
  const fetchResults = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again to view your results.");
      }

      const response = await fetch(
        `${API_URL}/api/student/results`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch results.");
      }

      setResults(data.results || []);

    } catch (err) {
      console.error("Results loading error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, []);

  // ========================================
  // CALCULATE STATISTICS
  // ========================================
  const average =
    results.length > 0
      ? results.reduce((sum, item) => {
          const percentage =
            Number(item.total_marks) > 0
              ? (Number(item.score) / Number(item.total_marks)) * 100
              : 0;

          return sum + percentage;
        }, 0) / results.length
      : 0;

  const highestScore =
    results.length > 0
      ? Math.max(
          ...results.map(item =>
            Number(item.total_marks) > 0
              ? (Number(item.score) / Number(item.total_marks)) * 100
              : 0
          )
        )
      : 0;

  // ========================================
  // PERFORMANCE STATUS
  // ========================================
  const getStatus = (percentage) => {
    if (percentage >= 75) return "Excellent";
    if (percentage >= 50) return "Good";
    return "Needs Improvement";
  };

  // ========================================
  // FORMAT DATE
  // ========================================
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  // ========================================
  // SEARCH RESULTS
  // ========================================
  const filteredResults = results.filter(
    (item) =>
      item.assessment_title
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      item.course_name
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  return (
    <div style={styles.container}>

      {/* HEADER */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>
            My Assessment Results
          </h1>

          <p style={styles.subtitle}>
            Track your scores and monitor your learning performance.
          </p>
        </div>

        <div style={styles.headerIcon}>🏆</div>
      </div>

      {/* SUMMARY CARDS */}
      <div style={styles.summary}>

        <div style={styles.card}>
          <div style={styles.icon}>📝</div>
          <h2 style={styles.number}>
            {results.length}
          </h2>
          <p style={styles.cardText}>
            Total Assessments
          </p>
        </div>

        <div style={styles.card}>
          <div style={styles.icon}>📊</div>
          <h2 style={styles.number}>
            {average.toFixed(1)}%
          </h2>
          <p style={styles.cardText}>
            Average Score
          </p>
        </div>

        <div style={styles.card}>
          <div style={styles.icon}>⭐</div>
          <h2 style={styles.number}>
            {highestScore.toFixed(1)}%
          </h2>
          <p style={styles.cardText}>
            Highest Score
          </p>
        </div>

        <div style={styles.card}>
          <div style={styles.icon}>🎯</div>
          <h2 style={styles.performance}>
            {results.length > 0
              ? getStatus(average)
              : "No Results"}
          </h2>
          <p style={styles.cardText}>
            Overall Performance
          </p>
        </div>

      </div>

      {/* ASSESSMENT HISTORY */}
      <div style={styles.tableContainer}>

        <div style={styles.tableHeader}>
          <div>
            <h2 style={styles.sectionTitle}>
              Assessment History
            </h2>

            <p style={styles.subtitle}>
              Your previous assessment scores
            </p>
          </div>

          <input
            type="text"
            placeholder="Search assessment or course..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={styles.search}
          />
        </div>

        {/* LOADING */}
        {loading && (
          <div style={styles.empty}>
            <h3>Loading results...</h3>
            <p>Please wait while we fetch your scores.</p>
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div style={styles.empty}>
            <div style={{ fontSize: "28px" }}>⚠️</div>

            <h3>Unable to load results</h3>
            <p>{error}</p>

            <button
              onClick={fetchResults}
              style={styles.retryButton}
            >
              Try Again
            </button>
          </div>
        )}

        {/* RESULTS TABLE */}
        {!loading && !error && (
          <>
            {filteredResults.length > 0 ? (

              <div style={{ overflowX: "auto" }}>
                <table style={styles.table}>

                  <thead>
                    <tr>
                      <th style={styles.headingCell}>
                        Assessment
                      </th>

                      <th style={styles.headingCell}>
                        Course
                      </th>

                      <th style={styles.headingCell}>
                        Marks
                      </th>

                      <th style={styles.headingCell}>
                        Percentage
                      </th>

                      <th style={styles.headingCell}>
                        Date
                      </th>

                      <th style={styles.headingCell}>
                        Performance
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredResults.map((item) => {

                      const percentage =
                        Number(item.total_marks) > 0
                          ? (Number(item.score) /
                              Number(item.total_marks)) * 100
                          : 0;

                      const status = getStatus(percentage);

                      return (
                        <tr key={item.attempt_id}>

                          <td style={styles.cell}>
                            <b>{item.assessment_title}</b>
                          </td>

                          <td style={styles.cell}>
                            {item.course_name}
                          </td>

                          <td style={styles.cell}>
                            {item.score}/{item.total_marks}
                          </td>

                          <td style={styles.cell}>
                            <div style={styles.scoreContainer}>
                              <b>{percentage.toFixed(1)}%</b>

                              <div style={styles.progressBackground}>
                                <div
                                  style={{
                                    ...styles.progress,
                                    width: `${Math.min(
                                      Math.max(percentage, 0),
                                      100
                                    )}%`
                                  }}
                                />
                              </div>
                            </div>
                          </td>

                          <td style={styles.cell}>
                            {formatDate(item.submitted_at)}
                          </td>

                          <td style={styles.cell}>
                            <span
                              style={{
                                ...styles.status,
                                background:
                                  percentage >= 75
                                    ? "#dcfce7"
                                    : percentage >= 50
                                    ? "#fef3c7"
                                    : "#fee2e2",
                                color:
                                  percentage >= 75
                                    ? "#15803d"
                                    : percentage >= 50
                                    ? "#b45309"
                                    : "#b91c1c"
                              }}
                            >
                              {status}
                            </span>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>

                </table>
              </div>

            ) : (

              <div style={styles.empty}>
                <div style={{ fontSize: "28px" }}>🔍</div>

                <h3>
                  {results.length === 0
                    ? "No assessment results yet"
                    : "No results found"}
                </h3>

                <p>
                  {results.length === 0
                    ? "Complete an assessment to see your scores here."
                    : "Try searching with another assessment or course name."}
                </p>
              </div>

            )}
          </>
        )}

      </div>
    </div>
  );
}

// ========================================
// STYLES
// ========================================
const styles = {
  container: {
    padding: "22px",
    minHeight: "100vh",
    background: "#f3faf5",
    fontFamily: "Arial, sans-serif",
    fontSize: "13px"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "23px"
  },

  heading: {
    color: "#14532d",
    fontSize: "25px",
    margin: "0 0 7px"
  },

  subtitle: {
    color: "#64748b",
    fontSize: "13px",
    margin: "5px 0"
  },

  headerIcon: {
    fontSize: "28px",
    background: "#dcfce7",
    padding: "12px",
    borderRadius: "10px"
  },

  summary: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))",
    gap: "15px",
    marginBottom: "23px"
  },

  card: {
    background: "white",
    padding: "19px",
    borderRadius: "11px",
    border: "1px solid #dcfce7",
    boxShadow: "0 3px 12px rgba(22, 101, 52, 0.05)"
  },

  icon: {
    fontSize: "23px",
    marginBottom: "9px"
  },

  number: {
    color: "#15803d",
    fontSize: "26px",
    margin: "6px 0"
  },

  performance: {
    color: "#15803d",
    fontSize: "17px",
    margin: "11px 0"
  },

  cardText: {
    color: "#64748b",
    fontSize: "12px",
    margin: 0
  },

  tableContainer: {
    background: "white",
    padding: "21px",
    borderRadius: "11px",
    border: "1px solid #dcfce7",
    boxShadow: "0 3px 12px rgba(22, 101, 52, 0.05)"
  },

  tableHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    marginBottom: "17px"
  },

  sectionTitle: {
    color: "#14532d",
    fontSize: "19px",
    margin: "0 0 5px"
  },

  search: {
    padding: "11px 13px",
    border: "1px solid #bbf7d0",
    borderRadius: "7px",
    outline: "none",
    minWidth: "220px",
    fontSize: "13px"
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "650px"
  },

  headingCell: {
    padding: "13px 12px",
    background: "#ecfdf5",
    color: "#166534",
    textAlign: "left",
    fontSize: "12px",
    whiteSpace: "nowrap"
  },

  cell: {
    padding: "13px 12px",
    borderBottom: "1px solid #f0fdf4",
    color: "#475569",
    fontSize: "12px"
  },

  scoreContainer: {
    minWidth: "75px"
  },

  progressBackground: {
    width: "65px",
    height: "6px",
    background: "#dcfce7",
    borderRadius: "10px",
    marginTop: "6px",
    overflow: "hidden"
  },

  progress: {
    height: "100%",
    background: "#16a34a",
    borderRadius: "10px"
  },

  status: {
    padding: "5px 9px",
    borderRadius: "15px",
    fontSize: "11px",
    fontWeight: "bold",
    whiteSpace: "nowrap"
  },

  retryButton: {
    background: "#16a34a",
    color: "white",
    border: "none",
    borderRadius: "7px",
    padding: "10px 17px",
    cursor: "pointer",
    fontSize: "13px"
  },

  empty: {
    textAlign: "center",
    padding: "32px 16px",
    color: "#64748b",
    fontSize: "13px"
  }
};

export default MyResults;

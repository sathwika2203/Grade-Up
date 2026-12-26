
import React, { useEffect, useState } from "react";

function CreateAssessment() {
  const API_URL =
    (import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app") +
    "/api/instructor";

  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState("");
  const [totalMarks, setTotalMarks] = useState("");
  const [difficulty, setDifficulty] = useState("Easy");
  const [count, setCount] = useState(5);

  const [questions, setQuestions] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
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

      if (data.courses?.length > 0) {
        setCourseId(String(data.courses[0].id));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const generateQuestions = async () => {
    if (!courseId || !title.trim() || !topic.trim()) {
      alert("Please select a course and enter assessment title and topic.");
      return;
    }

    if (
      !duration ||
      Number(duration) <= 0 ||
      !totalMarks ||
      Number(totalMarks) <= 0
    ) {
      alert("Enter valid duration and total marks.");
      return;
    }

    if (count < 1 || count > 20) {
      alert("Generate between 1 and 20 questions.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess("");
      setQuestions([]);

      const response = await fetch(`${API_URL}/generate-questions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          courseId,
          topic,
          difficulty,
          count
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "AI generation failed");
      }

      if (!data.questions?.length) {
        throw new Error("No questions were generated.");
      }

      const formattedQuestions = data.questions.map((question, index) => ({
        id: question.id || Date.now() + index,
        question: question.question || "",
        options: question.options || ["", "", "", ""],
        answer: question.answer || "A",
        explanation: question.explanation || "",
        difficulty
      }));

      setQuestions(formattedQuestions);
      alert("AI questions generated successfully!");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateQuestion = (id, field, value) => {
    setQuestions(previous =>
      previous.map(question =>
        question.id === id
          ? { ...question, [field]: value }
          : question
      )
    );
  };

  const updateOption = (id, index, value) => {
    setQuestions(previous =>
      previous.map(question => {
        if (question.id !== id) return question;

        const options = [...question.options];
        options[index] = value;

        return { ...question, options };
      })
    );
  };

  const removeQuestion = (id) => {
    setQuestions(previous =>
      previous.filter(question => question.id !== id)
    );
  };

  const saveAssessment = async (status) => {
    if (!courseId || !title.trim() || !duration || !totalMarks) {
      alert("Please complete all assessment details.");
      return;
    }

    if (questions.length === 0) {
      alert("Please generate AI questions before saving.");
      return;
    }

    if (questions.some(q =>
      !q.question.trim() ||
      q.options.length !== 4 ||
      q.options.some(option => !String(option).trim()) ||
      !["A", "B", "C", "D"].includes(q.answer)
    )) {
      alert("Please check all questions, options and correct answers.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/assessments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          courseId,
          title,
          duration,
          totalMarks,
          status,
          questions: questions.map(q => ({
            question: q.question,
            options: q.options,
            answer: q.answer,
            difficulty: q.difficulty
          }))
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save assessment");
      }

      setSuccess(`${data.message} Assessment ID: ${data.assessmentId}`);
      alert(data.message);

      if (status === "Published") {
        setQuestions([]);
        setTitle("");
        setTopic("");
        setDuration("");
        setTotalMarks("");
        setDifficulty("Easy");
        setCount(5);
        setSearch("");
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredQuestions = questions.filter(question =>
    question.question.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <p style={styles.eyebrow}>INSTRUCTOR WORKSPACE</p>

        <h1 style={styles.heading}>Create Assessment 📝</h1>

        <p style={styles.subtitle}>
          Create assessments with AI-generated questions.
        </p>
      </header>

      <section style={styles.stats}>
        <div style={styles.statCard}>
          <span style={styles.statIcon}>📝</span>
          <p style={styles.statLabel}>Generated Questions</p>
          <h2 style={styles.statNumber}>{questions.length}</h2>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>📚</span>
          <p style={styles.statLabel}>Assigned Courses</p>
          <h2 style={styles.statNumber}>{courses.length}</h2>
        </div>

        <div style={styles.statCard}>
          <span style={styles.statIcon}>🤖</span>
          <p style={styles.statLabel}>AI Question Status</p>
          <h2 style={styles.statNumber}>
            {loading ? "Generating" : questions.length ? "Ready" : "Waiting"}
          </h2>
        </div>
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>＋ Assessment Details</h2>

        <p style={styles.subtitle}>
          Enter assessment information and generate questions.
        </p>

        <div style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Assessment Title</label>

            <input
              style={styles.input}
              placeholder="Example: Java Fundamentals Test"
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Assigned Course</label>

            <select
              style={styles.input}
              value={courseId}
              onChange={e => setCourseId(e.target.value)}
            >
              <option value="">Select Course</option>

              {courses.map(course => (
                <option key={course.id} value={course.id}>
                  {course.course_name}
                </option>
              ))}
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Assessment Topic</label>

            <input
              style={styles.input}
              placeholder="Example: Java OOP Concepts"
              value={topic}
              onChange={e => setTopic(e.target.value)}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Duration (minutes)</label>

            <input
              style={styles.input}
              type="number"
              min="1"
              value={duration}
              onChange={e => setDuration(e.target.value)}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Total Marks</label>

            <input
              style={styles.input}
              type="number"
              min="1"
              value={totalMarks}
              onChange={e => setTotalMarks(e.target.value)}
            />
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Difficulty Level</label>

            <select
              style={styles.input}
              value={difficulty}
              onChange={e => setDifficulty(e.target.value)}
            >
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Number of Questions</label>

            <input
              style={styles.input}
              type="number"
              min="1"
              max="20"
              value={count}
              onChange={e =>
                setCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
              }
            />
          </div>
        </div>

        <button
          onClick={generateQuestions}
          style={styles.button}
          disabled={loading || saving}
        >
          {loading ? "Generating Questions..." : "🤖 Generate AI Questions"}
        </button>

        {error && <p style={styles.error}>⚠️ {error}</p>}
        {success && <p style={styles.success}>✓ {success}</p>}
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>AI Generated Questions</h2>

        <p style={styles.subtitle}>
          Review and edit questions before saving the assessment.
        </p>

        <input
          style={styles.search}
          placeholder="Search questions..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        {filteredQuestions.length === 0 ? (
          <div style={styles.empty}>
            No questions generated yet. Enter the assessment details and click
            Generate AI Questions.
          </div>
        ) : (
          filteredQuestions.map((item, index) => (
            <div key={item.id} style={styles.question}>
              <label style={styles.label}>Question {index + 1}</label>

              <textarea
                style={styles.questionInput}
                value={item.question}
                onChange={e =>
                  updateQuestion(item.id, "question", e.target.value)
                }
              />

              {item.options.map((option, i) => {
                const letter = String.fromCharCode(65 + i);

                return (
                  <div key={i} style={styles.optionRow}>
                    <b>{letter}.</b>

                    <input
                      style={styles.input}
                      value={option}
                      onChange={e =>
                        updateOption(item.id, i, e.target.value)
                      }
                    />
                  </div>
                );
              })}

              <div style={styles.field}>
                <label style={styles.label}>Correct Answer</label>

                <select
                  style={styles.input}
                  value={item.answer}
                  onChange={e =>
                    updateQuestion(item.id, "answer", e.target.value)
                  }
                >
                  {["A", "B", "C", "D"].map(letter => (
                    <option key={letter} value={letter}>
                      {letter}
                    </option>
                  ))}
                </select>
              </div>

              <p style={styles.answer}>
                Explanation: {item.explanation}
              </p>

              <button
                onClick={() => removeQuestion(item.id)}
                style={styles.deleteButton}
              >
                Remove Question
              </button>
            </div>
          ))
        )}

        {questions.length > 0 && (
          <div style={styles.actions}>
            <button
              onClick={() => saveAssessment("Draft")}
              style={styles.draftButton}
              disabled={saving || loading}
            >
              {saving ? "Saving..." : "💾 Save as Draft"}
            </button>

            <button
              onClick={() => saveAssessment("Published")}
              style={styles.publishButton}
              disabled={saving || loading}
            >
              {saving ? "Publishing..." : "🚀 Publish Assessment"}
            </button>
          </div>
        )}

        {error && <p style={styles.error}>⚠️ {error}</p>}
        {success && <p style={styles.success}>✓ {success}</p>}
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
    fontSize: "13px",
    margin: "5px 0"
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

  statLabel: {
    fontSize: "13px",
    color: "#718579",
    margin: "7px 0"
  },

  statNumber: {
    fontSize: "22px",
    color: "#064e3b",
    margin: "4px 0"
  },

  card: {
    background: "white",
    padding: "16px",
    borderRadius: "9px",
    border: "1px solid #e1f2e8",
    marginBottom: "16px"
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
    gap: "6px",
    marginBottom: "10px"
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
    background: "#fbfefc",
    fontSize: "13px"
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

  search: {
    width: "100%",
    maxWidth: "320px",
    boxSizing: "border-box",
    padding: "10px 11px",
    border: "1px solid #ccebd9",
    borderRadius: "6px",
    margin: "12px 0",
    fontSize: "13px"
  },

  question: {
    padding: "16px",
    marginTop: "12px",
    background: "#f8fdf9",
    border: "1px solid #e1f2e8",
    borderRadius: "8px"
  },

  questionInput: {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 11px",
    margin: "8px 0",
    border: "1px solid #ccebd9",
    borderRadius: "6px",
    fontSize: "13px",
    minHeight: "65px"
  },

  optionRow: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    margin: "8px 0"
  },

  answer: {
    color: "#047857",
    fontSize: "13px",
    marginTop: "10px"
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

  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginTop: "16px"
  },

  draftButton: {
    padding: "9px 14px",
    background: "#64748b",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "bold"
  },

  publishButton: {
    padding: "9px 14px",
    background: "#059669",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "bold"
  },

  success: {
    color: "#047857",
    fontSize: "13px",
    marginTop: "12px"
  },

  error: {
    color: "#dc2626",
    fontSize: "13px",
    marginTop: "12px"
  },

  empty: {
    textAlign: "center",
    padding: "20px",
    color: "#718579",
    fontSize: "13px"
  },

  footer: {
    textAlign: "center",
    color: "#94a3a0",
    fontSize: "12px",
    marginTop: "24px"
  }
};

export default CreateAssessment;

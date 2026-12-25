
import React, { useState, useRef } from "react";

function AIQuestionGenerator() {
  const [course, setCourse] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Easy");
  const [count, setCount] = useState(5);
  const [questions, setQuestions] = useState([]);
  const [search, setSearch] = useState("");
  const [listeningField, setListeningField] = useState("");

  const recognitionRef = useRef(null);

  const sampleQuestions = [
    {
      id: 1,
      question: "Which keyword is used to inherit a class in Java?",
      options: ["this", "extends", "static", "final"],
      answer: "extends",
      status: "Pending"
    },
    {
      id: 2,
      question: "Which method is the entry point of a Java program?",
      options: ["start()", "run()", "main()", "execute()"],
      answer: "main()",
      status: "Pending"
    }
  ];

  // MICROPHONE VOICE INPUT
  const startListening = (field, setter) => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice input is not supported. Please use Google Chrome.");
      return;
    }

    if (listeningField === field && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setListeningField(field);
    };

    recognition.onresult = (event) => {
      const spokenText = event.results[0][0].transcript;

      setter((previous) =>
        field === "search" && previous
          ? previous + " " + spokenText
          : spokenText
      );
    };

    recognition.onerror = () => {
      alert("Microphone error. Please check microphone permission.");
    };

    recognition.onend = () => {
      setListeningField("");
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const generateQuestions = () => {
    if (!course.trim() || !topic.trim()) {
      alert("Please enter the course and topic.");
      return;
    }

    alert(
      "AI question generation will work after connecting the Gemini API backend."
    );
  };

  const approveQuestion = (id) => {
    setQuestions(
      questions.map((item) =>
        item.id === id ? { ...item, status: "Approved" } : item
      )
    );
  };

  const rejectQuestion = (id) => {
    setQuestions(
      questions.map((item) =>
        item.id === id ? { ...item, status: "Rejected" } : item
      )
    );
  };

  const loadSampleQuestions = () => {
    setQuestions(
      sampleQuestions.map((item) => ({
        ...item,
        id: Date.now() + item.id
      }))
    );
  };

  const filteredQuestions = questions.filter((item) =>
    item.question.toLowerCase().includes(search.toLowerCase())
  );

  const micButton = (field, setter) => (
    <button
      type="button"
      title={listeningField === field ? "Stop listening" : "Speak"}
      onClick={() => startListening(field, setter)}
      style={{
        ...styles.micButton,
        background:
          listeningField === field ? "#fee2e2" : "#ecfdf5",
        color:
          listeningField === field ? "#dc2626" : "#047857"
      }}
    >
      {listeningField === field ? "⏹" : "🎙️"}
    </button>
  );

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <p style={styles.eyebrow}>INSTRUCTOR WORKSPACE</p>
        <h1 style={styles.heading}>AI Question Generator 🤖</h1>
        <p style={styles.subtitle}>
          Create assessment questions and review them before approval.
        </p>
      </header>

      <section style={styles.infoBanner}>
        <span style={{ fontSize: "21px" }}>✨</span>
        <div>
          <h3 style={styles.infoHeading}>
            AI-Powered Question Creation
          </h3>
          <p style={styles.infoText}>
            Generate questions based on course topics and difficulty levels.
            Instructor approval is required before questions are used.
          </p>
        </div>
      </section>

      <section style={styles.card}>
        <h2 style={styles.sectionTitle}>Question Settings</h2>
        <p style={styles.subtitle}>
          Enter the details to prepare your question generation request.
        </p>

        <div style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Course Name</label>
            <div style={styles.inputRow}>
              <input
                style={styles.input}
                placeholder="Example: Java Full Stack"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              />
              {micButton("course", setCourse)}
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Topic</label>
            <div style={styles.inputRow}>
              <input
                style={styles.input}
                placeholder="Example: OOP Concepts"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
              {micButton("topic", setTopic)}
            </div>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>Difficulty Level</label>
            <select
              style={styles.input}
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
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
              onChange={(e) =>
                setCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
              }
            />
          </div>
        </div>

        <button onClick={generateQuestions} style={styles.button}>
          🤖 Generate Questions
        </button>
      </section>

      <section style={styles.card}>
        <div style={styles.previewHeader}>
          <div>
            <h2 style={styles.sectionTitle}>Question Preview</h2>
            <p style={styles.subtitle}>
              Review and manage questions before assessment use.
            </p>
          </div>

          <button onClick={loadSampleQuestions} style={styles.sampleButton}>
            View Sample Questions
          </button>
        </div>

        <div style={styles.inputRow}>
          <input
            style={styles.search}
            placeholder="Search questions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {micButton("search", setSearch)}
        </div>

        {filteredQuestions.length > 0 ? (
          filteredQuestions.map((item, index) => (
            <div key={item.id} style={styles.question}>
              <div style={styles.questionHeader}>
                <h3 style={styles.questionTitle}>
                  {index + 1}. {item.question}
                </h3>

                <span
                  style={{
                    ...styles.status,
                    background:
                      item.status === "Approved"
                        ? "#d1fae5"
                        : item.status === "Rejected"
                        ? "#fee2e2"
                        : "#fef3c7",
                    color:
                      item.status === "Approved"
                        ? "#047857"
                        : item.status === "Rejected"
                        ? "#dc2626"
                        : "#92400e"
                  }}
                >
                  {item.status}
                </span>
              </div>

              {item.options.map((option, i) => (
                <p key={i} style={styles.option}>
                  <b>{String.fromCharCode(65 + i)}.</b> {option}
                </p>
              ))}

              <p style={styles.answer}>
                Correct Answer: {item.answer}
              </p>

              {item.status === "Pending" && (
                <div style={styles.actions}>
                  <button
                    onClick={() => approveQuestion(item.id)}
                    style={styles.approveButton}
                  >
                    ✓ Approve
                  </button>

                  <button
                    onClick={() => rejectQuestion(item.id)}
                    style={styles.rejectButton}
                  >
                    ✕ Reject
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <div style={styles.empty}>
            No questions available. Click "View Sample Questions" to see the
            review interface.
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
    padding: "22px",
    background: "#f5fbf7",
    fontFamily: "Arial, sans-serif"
  },
  header: {
    marginBottom: "18px"
  },
  eyebrow: {
    color: "#059669",
    fontSize: "9px",
    fontWeight: "bold",
    letterSpacing: "1.2px"
  },
  heading: {
    color: "#064e3b",
    fontSize: "23px",
    margin: "7px 0"
  },
  subtitle: {
    color: "#718579",
    fontSize: "11px"
  },
  infoBanner: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "14px",
    background: "#ecfdf5",
    border: "1px solid #a7f3d0",
    borderRadius: "9px",
    marginBottom: "18px"
  },
  infoHeading: {
    margin: "0 0 5px",
    color: "#065f46",
    fontSize: "13px"
  },
  infoText: {
    margin: 0,
    color: "#527563",
    fontSize: "10px",
    lineHeight: "1.5"
  },
  card: {
    background: "white",
    padding: "18px",
    borderRadius: "11px",
    border: "1px solid #e1f2e8",
    marginBottom: "18px"
  },
  sectionTitle: {
    color: "#064e3b",
    fontSize: "16px",
    margin: "0 0 6px"
  },
  form: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "13px",
    margin: "17px 0"
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "6px"
  },
  label: {
    color: "#365b49",
    fontSize: "11px",
    fontWeight: "bold"
  },
  input: {
    padding: "9px",
    border: "1px solid #ccebd9",
    borderRadius: "7px",
    outline: "none",
    background: "#fbfefc",
    fontSize: "11px",
    boxSizing: "border-box",
    width: "100%",
    minWidth: 0
  },
  inputRow: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    width: "100%"
  },
  micButton: {
    padding: "8px 10px",
    border: "1px solid #a7f3d0",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "13px",
    minWidth: "36px"
  },
  button: {
    padding: "9px 15px",
    background: "#059669",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "11px"
  },
  previewHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "10px"
  },
  sampleButton: {
    padding: "9px 11px",
    background: "#ecfdf5",
    color: "#047857",
    border: "1px solid #a7f3d0",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "10px"
  },
  search: {
    flex: 1,
    minWidth: 0,
    boxSizing: "border-box",
    padding: "9px",
    margin: "14px 0",
    border: "1px solid #ccebd9",
    borderRadius: "7px",
    outline: "none",
    fontSize: "11px"
  },
  question: {
    padding: "14px",
    marginTop: "11px",
    background: "#f8fdf9",
    border: "1px solid #e1f2e8",
    borderRadius: "8px"
  },
  questionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "10px",
    flexWrap: "wrap"
  },
  questionTitle: {
    color: "#064e3b",
    fontSize: "12px",
    flex: 1
  },
  status: {
    padding: "5px 8px",
    borderRadius: "20px",
    fontSize: "9px",
    fontWeight: "bold"
  },
  option: {
    color: "#526b5b",
    fontSize: "11px",
    marginLeft: "10px"
  },
  answer: {
    color: "#047857",
    fontWeight: "bold",
    fontSize: "11px",
    marginTop: "12px"
  },
  actions: {
    display: "flex",
    gap: "8px",
    marginTop: "12px"
  },
  approveButton: {
    padding: "7px 11px",
    background: "#059669",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "10px"
  },
  rejectButton: {
    padding: "7px 11px",
    background: "#fee2e2",
    color: "#dc2626",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "10px"
  },
  empty: {
    padding: "22px",
    textAlign: "center",
    color: "#718579",
    fontSize: "11px"
  },
  footer: {
    textAlign: "center",
    color: "#94a3a0",
    fontSize: "10px",
    marginTop: "28px"
  }
};

export default AIQuestionGenerator;

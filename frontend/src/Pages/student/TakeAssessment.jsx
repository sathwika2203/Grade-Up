
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function TakeAssessment() {
  const location = useLocation();
  const navigate = useNavigate();

  const assessmentId =
    location.state?.assessmentId ||
    new URLSearchParams(location.search).get("assessmentId");

  const [assessment, setAssessment] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [deadline, setDeadline] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  // FULL-SCREEN STATES
  const [started, setStarted] = useState(false);
  const [fullscreenBlocked, setFullscreenBlocked] = useState(false);
  const [violationCount, setViolationCount] = useState(0);
  const [violationMessage, setViolationMessage] = useState("");

  const submittedRef = useRef(false);
  const submittingRef = useRef(false);
  const answersRef = useRef({});
  const saveRequests = useRef({});

  const startedRef = useRef(false);
  const exitHandledRef = useRef(false);
  const violationCountRef = useRef(0);
  const resultRef = useRef(false);

  const getToken = () => {
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("studentToken") ||
      localStorage.getItem("student_token")
    );
  };

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`
  });

  // ========================================
  // LOAD ASSESSMENT AND RESTORE SESSION
  // ========================================
  useEffect(() => {
    const loadAssessment = async () => {
      try {
        if (!assessmentId) {
          setError("Assessment ID is missing. Please open the assessment again.");
          setLoading(false);
          return;
        }

        const token = getToken();

        if (!token) {
          setError("Login session not found. Please log in again.");
          setLoading(false);
          return;
        }

        const response = await fetch(
          `${API_URL}/api/student/assessments/${assessmentId}`,
          {
            headers: getHeaders()
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load assessment");
        }

        setAssessment(data.assessment);
        setQuestions(data.questions || []);

        // Restore saved answers.
        const restoredAnswers = {};

        (data.savedAnswers || []).forEach((answer) => {
          restoredAnswers[answer.question_id] =
            answer.selected_answer;
        });

        answersRef.current = restoredAnswers;
        setAnswers(restoredAnswers);

        // Restore timer.
        const expiresAt = Number(data.session.expires_at_ms);

        setDeadline(expiresAt);

        setTimeLeft(
          Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000))
        );

        // Restore full-screen violation count.
        const previousViolations = Number(data.violationCount || 0);

        violationCountRef.current = previousViolations;
        setViolationCount(previousViolations);

        if (previousViolations >= 3) {
          setViolationMessage(
            "Maximum full-screen exits reached. Your assessment will be submitted."
          );
        }

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadAssessment();
  }, [assessmentId]);

  // ========================================
  // SUBMIT ASSESSMENT
  // ========================================
  const submitAssessment = useCallback(async (automatic = false) => {
    if (submittedRef.current || submittingRef.current) {
      return;
    }

    submittedRef.current = true;
    submittingRef.current = true;

    setSubmitting(true);
    setError("");

    try {
      // Wait for pending answer saves.
      await Promise.all(
        Object.values(saveRequests.current).map((request) =>
          request.catch(() => {})
        )
      );

      const submittedAnswers = Object.entries(answersRef.current).map(
        ([questionId, selectedAnswer]) => ({
          question_id: Number(questionId),
          selected_answer: selectedAnswer
        })
      );

      const response = await fetch(
        `${API_URL}/api/student/assessments/${assessmentId}/submit`,
        {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({
            answers: submittedAnswers,
            automatic
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit assessment");
      }

      resultRef.current = true;
      setResult(data.result);

      // Exit full-screen after submission.
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }

    } catch (err) {
      submittedRef.current = false;
      setError(err.message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [assessmentId]);

  // ========================================
  // AUTO SUBMIT IF 3 VIOLATIONS ALREADY EXIST
  // ========================================
  useEffect(() => {
    if (
      !loading &&
      assessment &&
      violationCount >= 3 &&
      !result &&
      !submittedRef.current
    ) {
      submitAssessment(true);
    }
  }, [loading, assessment, violationCount, result, submitAssessment]);

  // ========================================
  // START ASSESSMENT IN FULL-SCREEN
  // ========================================
  const startAssessment = async () => {
    try {
      if (violationCount >= 3) {
        await submitAssessment(true);
        return;
      }

      setError("");

      // Mark as started before requesting full-screen.
      startedRef.current = true;

      await document.documentElement.requestFullscreen();

      setStarted(true);
      setFullscreenBlocked(false);
      setViolationMessage("");

    } catch (err) {
      startedRef.current = false;

      setError(
        "Full-screen mode could not be started. Please allow full-screen mode and try again."
      );
    }
  };

  // ========================================
  // RETURN TO FULL-SCREEN
  // ========================================
  const returnToFullscreen = async () => {
    try {
      setError("");

      await document.documentElement.requestFullscreen();

      setFullscreenBlocked(false);
      setViolationMessage("");

    } catch (err) {
      setError(
        "Unable to enter full-screen mode. Please try again."
      );
    }
  };

  // ========================================
  // RECORD FULL-SCREEN VIOLATION
  // ========================================
  const recordViolation = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/student/assessments/${assessmentId}/violation`,
        {
          method: "POST",
          headers: getHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to record violation");
      }

      const count = Number(data.violationCount || 0);

      violationCountRef.current = count;
      setViolationCount(count);

      setViolationMessage(data.message || "");

      if (data.shouldSubmit || count >= 3) {
        setViolationMessage(
          "You have exited full-screen three times. Your assessment is being submitted."
        );

        await submitAssessment(true);
      }

    } catch (err) {
      setError(err.message);
    }
  };

  // ========================================
  // DETECT FULL-SCREEN EXIT
  // ========================================
  useEffect(() => {
    const handleFullscreenChange = () => {
      // Student entered full-screen again.
      if (document.fullscreenElement) {
        exitHandledRef.current = false;

        if (startedRef.current) {
          setFullscreenBlocked(false);
          setViolationMessage("");
        }

        return;
      }

      // Ignore initial page load and refresh.
      if (!startedRef.current) {
        return;
      }

      // Ignore submission and completed assessment.
      if (
        submittedRef.current ||
        submittingRef.current ||
        resultRef.current
      ) {
        return;
      }

      // Prevent duplicate counting for the same exit.
      if (exitHandledRef.current) {
        return;
      }

      exitHandledRef.current = true;

      setFullscreenBlocked(true);

      recordViolation();
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, [assessmentId, submitAssessment]);

  // ========================================
  // SAVE ANSWER TO DATABASE
  // ========================================
  const saveAnswer = async (questionId, selectedAnswer) => {
    try {
      setSaving(true);

      // Keep requests for each question in order.
      const previousRequest =
        saveRequests.current[questionId] || Promise.resolve();

      const currentRequest = previousRequest
        .catch(() => {})
        .then(async () => {
          const response = await fetch(
            `${API_URL}/api/student/assessments/${assessmentId}/answers`,
            {
              method: "PUT",
              headers: getHeaders(),
              body: JSON.stringify({
                question_id: questionId,
                selected_answer: selectedAnswer
              })
            }
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Unable to save answer");
          }
        });

      saveRequests.current[questionId] = currentRequest;

      await currentRequest;

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // SELECT ANSWER
  // ========================================
  const handleAnswer = (questionId, selectedAnswer) => {
    if (
      !started ||
      fullscreenBlocked ||
      !document.fullscreenElement ||
      submitting ||
      submittedRef.current ||
      timeLeft <= 0
    ) {
      return;
    }

    const updatedAnswers = {
      ...answersRef.current,
      [questionId]: selectedAnswer
    };

    answersRef.current = updatedAnswers;
    setAnswers(updatedAnswers);

    saveAnswer(questionId, selectedAnswer);
  };

  // ========================================
  // TIMER USING SERVER-SAVED DEADLINE
  // ========================================
  useEffect(() => {
    if (!deadline || result || submittedRef.current) {
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000)
      );

      setTimeLeft(remaining);

      if (remaining <= 0) {
        submitAssessment(true);
      }
    };

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [deadline, result, submitAssessment]);

  // ========================================
  // FORMAT TIMER
  // ========================================
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  // ========================================
  // LOADING
  // ========================================
  if (loading) {
    return (
      <div style={styles.center}>
        <h3>Loading assessment...</h3>
      </div>
    );
  }

  // ========================================
  // ERROR WHILE LOADING
  // ========================================
  if (error && !assessment) {
    return (
      <div style={styles.center}>
        <h3>Unable to load assessment</h3>

        <p style={{ color: "red" }}>{error}</p>

        <button
          onClick={() => navigate(-1)}
          style={styles.button}
        >
          Go Back
        </button>
      </div>
    );
  }

  // ========================================
  // RESULT PAGE
  // ========================================
  if (result) {
    return (
      <div style={styles.center}>
        <div style={styles.resultCard}>
          <h2>Assessment Submitted!</h2>

          <h3>{assessment?.title}</h3>

          <h1 style={{ color: "#15803d", fontSize: "42px" }}>
            {result.score} / {result.total_marks}
          </h1>

          <p>Your answers have been evaluated successfully.</p>

          <button
            onClick={() => navigate("/student/results")}
            style={styles.button}
          >
            View Results
          </button>
        </div>
      </div>
    );
  }

  // ========================================
  // THREE VIOLATIONS
  // ========================================
  if (violationCount >= 3) {
    return (
      <div style={styles.center}>
        <div style={styles.resultCard}>
          <h2>Assessment Submission</h2>

          <p>
            You have reached the maximum number of full-screen exits.
          </p>

          <p>{violationMessage}</p>

          {error && (
            <p style={{ color: "red" }}>{error}</p>
          )}

          <button
            style={styles.button}
            onClick={() => submitAssessment(true)}
            disabled={submitting}
          >
            {submitting ? "Submitting..." : "Submit Assessment"}
          </button>
        </div>
      </div>
    );
  }

  // ========================================
  // START ASSESSMENT SCREEN
  // ========================================
  if (!started) {
    return (
      <div style={styles.center}>
        <div style={styles.resultCard}>
          <h2>{assessment?.title}</h2>

          <p>{assessment?.course_name}</p>

          <p>
            Duration: {assessment?.duration_minutes} minutes
          </p>

          <p>
            Total Marks: {assessment?.total_marks}
          </p>

          <p>
            Questions: {questions.length}
          </p>

          <div
            style={{
              background: "#ffffff",
              padding: "12px",
              borderRadius: "8px",
              margin: "15px 0",
              textAlign: "left"
            }}
          >
            <strong>Assessment Instructions</strong>

            <p>1. The assessment must be taken in full-screen mode.</p>
            <p>2. You are allowed a maximum of 3 full-screen exits.</p>
            <p>3. On the third exit, your assessment will be submitted automatically.</p>
            <p>4. Your answers are saved automatically.</p>
            <p>5. The timer continues even if you leave full-screen.</p>
          </div>

          {violationCount > 0 && (
            <p style={{ color: "#b45309" }}>
              Previous full-screen exits: {violationCount}/3
            </p>
          )}

          {error && (
            <p style={{ color: "red" }}>{error}</p>
          )}

          <button
            onClick={startAssessment}
            style={styles.button}
          >
            {violationCount > 0 ? "Resume Assessment" : "Start Assessment"}
          </button>
        </div>
      </div>
    );
  }

  // ========================================
  // FULL-SCREEN EXIT WARNING
  // ========================================
  if (fullscreenBlocked) {
    return (
      <div style={styles.center}>
        <div style={styles.resultCard}>
          <h2 style={{ color: "#b45309" }}>
            Full-Screen Exit Detected!
          </h2>

          <h3>
            Warning: {violationCount}/3
          </h3>

          <p>
            {violationMessage ||
              "Please return to full-screen mode to continue your assessment."}
          </p>

          {error && (
            <p style={{ color: "red" }}>{error}</p>
          )}

          <button
            onClick={returnToFullscreen}
            style={styles.button}
          >
            Return to Full Screen
          </button>
        </div>
      </div>
    );
  }

  // ========================================
  // ASSESSMENT QUESTIONS
  // ========================================
  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h2>{assessment?.title}</h2>
          <p>{assessment?.course_name}</p>
        </div>

        <div style={styles.timer}>
          <span>Time Remaining</span>
          <h2>{formatTime(timeLeft)}</h2>
        </div>
      </div>

      <div style={styles.status}>
        {saving
          ? "Saving answer..."
          : "Answers are saved automatically"}
      </div>

      <div style={styles.status}>
        Full-screen exits: {violationCount}/3
      </div>

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      {questions.map((question, index) => (
        <div key={question.id} style={styles.questionCard}>
          <h3>
            Q{index + 1}. {question.question_text}
          </h3>

          {["A", "B", "C", "D"].map((option) => {
            const optionText =
              question[`option_${option.toLowerCase()}`];

            return (
              <label
                key={option}
                style={{
                  ...styles.option,
                  background:
                    answers[question.id] === option
                      ? "#dcfce7"
                      : "#ffffff",
                  borderColor:
                    answers[question.id] === option
                      ? "#16a34a"
                      : "#dddddd"
                }}
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option}
                  checked={answers[question.id] === option}
                  disabled={
                    submitting ||
                    timeLeft <= 0 ||
                    fullscreenBlocked
                  }
                  onChange={() =>
                    handleAnswer(question.id, option)
                  }
                />

                <span>
                  <strong>{option}.</strong> {optionText}
                </span>
              </label>
            );
          })}
        </div>
      ))}

      <div style={styles.footer}>
        <p>
          Answered: {Object.keys(answers).length} / {questions.length}
        </p>

        <button
          style={styles.button}
          disabled={submitting}
          onClick={() => submitAssessment(false)}
        >
          {submitting ? "Submitting..." : "Submit Assessment"}
        </button>
      </div>
    </div>
  );
}

// ========================================
// EXISTING STYLES - UNCHANGED
// ========================================
const styles = {
  page: {
    padding: "18px",
    maxWidth: "900px",
    margin: "auto",
    color: "#222",
    fontSize: "13px"
  },
  center: {
    minHeight: "75vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "column",
    padding: "15px",
    fontSize: "13px"
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
    background: "#f0fdf4",
    padding: "13px 17px",
    borderRadius: "9px",
    marginBottom: "10px"
  },
  timer: {
    textAlign: "center",
    background: "#ffffff",
    padding: "7px 15px",
    borderRadius: "8px",
    color: "#15803d",
    fontSize: "12px"
  },
  status: {
    color: "#15803d",
    fontSize: "11px",
    marginBottom: "12px"
  },
  questionCard: {
    background: "#ffffff",
    padding: "14px 17px",
    marginBottom: "12px",
    borderRadius: "9px",
    border: "1px solid #e5e7eb",
    boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
    fontSize: "13px"
  },
  option: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    padding: "8px 11px",
    border: "1px solid #ddd",
    borderRadius: "7px",
    marginTop: "7px",
    cursor: "pointer",
    fontSize: "12px"
  },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
    padding: "12px 0",
    fontSize: "12px"
  },
  button: {
    background: "#15803d",
    color: "#ffffff",
    padding: "9px 17px",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontSize: "12px",
    fontWeight: "bold"
  },
  resultCard: {
    textAlign: "center",
    background: "#f0fdf4",
    padding: "25px",
    borderRadius: "12px",
    fontSize: "13px"
  }
};

export default TakeAssessment;

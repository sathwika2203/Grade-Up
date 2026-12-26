
import React, { useEffect, useState } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function ManageInstructors() {
  const [instructors, setInstructors] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const token = localStorage.getItem("token");

  const fetchInstructors = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/instructors`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch instructors");
      }

      setInstructors(data.instructors || []);
    } catch (error) {
      alert(error.message);
    }
  };

  useEffect(() => {
    fetchInstructors();
  }, []);

  const addInstructor = async () => {
    if (!name.trim() || !email.trim() || !password) {
      alert("Please fill all fields");
      return;
    }

    if (password.length < 8) {
      alert("Password must contain at least 8 characters");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/admin/instructors`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            name,
            email,
            password
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to add instructor");
      }

      alert("Instructor account created successfully!");

      setName("");
      setEmail("");
      setPassword("");

      await fetchInstructors();
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const removeInstructor = async (instructor) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove instructor ${instructor.name} (${instructor.email})?`
    );

    if (!confirmed) return;

    try {
      setRemovingId(instructor.id);

      const response = await fetch(
        `${API_URL}/api/admin/instructors/${instructor.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to remove instructor");
      }

      alert("Instructor removed successfully!");

      await fetchInstructors();
    } catch (error) {
      alert(error.message);
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.heading}>Manage Instructors</h1>

      <p style={styles.subtitle}>
        Create and manage Grade Up instructor accounts.
      </p>

      <div style={styles.card}>
        <h2 style={styles.cardHeading}>Add New Instructor</h2>

        <input
          placeholder="Instructor Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={styles.input}
        />

        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={styles.input}
        />

        <input
          type="password"
          placeholder="Temporary Password (minimum 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={styles.input}
        />

        <button
          onClick={addInstructor}
          disabled={loading}
          style={{
            ...styles.button,
            opacity: loading ? 0.7 : 1,
            cursor: loading ? "not-allowed" : "pointer"
          }}
        >
          {loading ? "Creating..." : "Create Instructor Account"}
        </button>
      </div>

      <div style={styles.card}>
        <h2 style={styles.cardHeading}>Instructor List</h2>

        <div style={{ overflowX: "auto" }}>
          <table style={styles.table}>
            <thead>
              <tr style={{ background: "#dcfce7" }}>
                <th style={styles.cell}>ID</th>
                <th style={styles.cell}>Name</th>
                <th style={styles.cell}>Email</th>
                <th style={styles.cell}>Assigned Course</th>
                <th style={styles.cell}>Action</th>
              </tr>
            </thead>

            <tbody>
              {instructors.map((instructor) => (
                <tr key={instructor.id}>
                  <td style={styles.cell}>{instructor.id}</td>
                  <td style={styles.cell}>{instructor.name}</td>
                  <td style={styles.cell}>{instructor.email}</td>
                  <td style={styles.cell}>
                    {instructor.course || "Not assigned"}
                  </td>
                  <td style={styles.cell}>
                    <button
                      onClick={() => removeInstructor(instructor)}
                      disabled={removingId === instructor.id}
                      style={{
                        ...styles.removeButton,
                        opacity:
                          removingId === instructor.id ? 0.6 : 1
                      }}
                    >
                      {removingId === instructor.id
                        ? "Removing..."
                        : "Remove"}
                    </button>
                  </td>
                </tr>
              ))}

              {instructors.length === 0 && (
                <tr>
                  <td colSpan="5" style={styles.empty}>
                    No instructors registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p style={styles.total}>
          Total Instructors: {instructors.length}
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "18px 20px",
    background: "#f0fdf4",
    minHeight: "100vh",
    fontFamily: "Segoe UI, sans-serif",
    color: "#14432d"
  },

  heading: {
    fontSize: "22px",
    fontWeight: "600",
    margin: "0 0 6px"
  },

  subtitle: {
    fontSize: "13px",
    color: "#64748b",
    margin: "0 0 15px"
  },

  card: {
    background: "white",
    padding: "16px",
    borderRadius: "9px",
    marginBottom: "15px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
  },

  cardHeading: {
    fontSize: "16px",
    fontWeight: "600",
    margin: "0 0 13px",
    color: "#14532d"
  },

  input: {
    display: "block",
    width: "100%",
    maxWidth: "360px",
    padding: "10px 11px",
    margin: "9px 0",
    border: "1px solid #bbf7d0",
    borderRadius: "5px",
    boxSizing: "border-box",
    fontSize: "13px",
    outline: "none"
  },

  button: {
    padding: "9px 14px",
    background: "#059669",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontSize: "12px",
    marginTop: "5px"
  },

  removeButton: {
    padding: "7px 12px",
    background: "#dc2626",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontSize: "12px"
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left"
  },

  cell: {
    padding: "10px 11px",
    borderBottom: "1px solid #e5e7eb",
    fontSize: "13px",
    color: "#334155",
    whiteSpace: "nowrap"
  },

  empty: {
    textAlign: "center",
    padding: "15px",
    fontSize: "13px",
    color: "#64748b"
  },

  total: {
    marginTop: "13px",
    fontSize: "13px",
    color: "#64748b"
  }
};

export default ManageInstructors;

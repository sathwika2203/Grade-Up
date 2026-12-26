
import React, { useEffect, useState } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/api/admin/students`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch students");
      }

      setStudents(data.students || []);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const deleteStudent = async (id, name) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete ${name}'s account?`
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `${API_URL}/api/admin/students/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete student");
      }

      alert("Student account deleted successfully!");
      fetchStudents();
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <div style={pageStyle}>
      <h1 style={headingStyle}>Manage Students</h1>

      <p style={subtitleStyle}>
        View and manage registered Grade Up student accounts.
      </p>

      <div style={cardStyle}>
        <h2 style={cardHeadingStyle}>Registered Students</h2>

        {loading && (
          <p style={messageStyle}>Loading students...</p>
        )}

        {error && (
          <p style={{ ...messageStyle, color: "#dc2626" }}>
            {error}
          </p>
        )}

        {!loading && !error && students.length === 0 && (
          <p style={messageStyle}>
            No registered students found.
          </p>
        )}

        {!loading && students.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table style={tableStyle}>
              <thead>
                <tr style={{ background: "#dcfce7" }}>
                  <th style={cellStyle}>ID</th>
                  <th style={cellStyle}>Name</th>
                  <th style={cellStyle}>Email</th>
                  <th style={cellStyle}>Registered On</th>
                  <th style={cellStyle}>Action</th>
                </tr>
              </thead>

              <tbody>
                {students.map((student) => (
                  <tr key={student.id}>
                    <td style={cellStyle}>{student.id}</td>
                    <td style={cellStyle}>{student.name}</td>
                    <td style={cellStyle}>{student.email}</td>

                    <td style={cellStyle}>
                      {student.created_at
                        ? new Date(
                            student.created_at
                          ).toLocaleDateString()
                        : "-"}
                    </td>

                    <td style={cellStyle}>
                      <button
                        onClick={() =>
                          deleteStudent(student.id, student.name)
                        }
                        style={deleteButtonStyle}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p style={totalStyle}>
          Total Registered Students: {students.length}
        </p>
      </div>
    </div>
  );
}

const pageStyle = {
  padding: "18px 20px",
  background: "#f0fdf4",
  minHeight: "100vh",
  fontFamily: "Segoe UI, sans-serif",
  color: "#14432d"
};

const headingStyle = {
  fontSize: "22px",
  margin: "0 0 6px",
  fontWeight: "600"
};

const subtitleStyle = {
  fontSize: "13px",
  color: "#64748b",
  margin: "0 0 15px"
};

const cardStyle = {
  background: "white",
  padding: "16px",
  borderRadius: "9px",
  marginTop: "14px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
};

const cardHeadingStyle = {
  fontSize: "16px",
  fontWeight: "600",
  margin: "0 0 13px",
  color: "#14532d"
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse",
  textAlign: "left"
};

const cellStyle = {
  padding: "10px 11px",
  borderBottom: "1px solid #e5e7eb",
  fontSize: "13px",
  color: "#334155",
  whiteSpace: "nowrap"
};

const deleteButtonStyle = {
  padding: "7px 12px",
  background: "#dc2626",
  color: "white",
  border: "none",
  borderRadius: "4px",
  fontSize: "12px",
  cursor: "pointer"
};

const messageStyle = {
  fontSize: "13px",
  color: "#64748b"
};

const totalStyle = {
  marginTop: "13px",
  color: "#64748b",
  fontSize: "13px"
};

export default ManageStudents;

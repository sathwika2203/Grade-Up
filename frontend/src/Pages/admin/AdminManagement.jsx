
import React, { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://grade-up-production.up.railway.app";

function AdminManagement() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [user, setUser] = useState({});

  const token = localStorage.getItem("token");

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem("user") || "{}"));
    } catch {
      setUser({});
    }
  }, []);

  const getCurrentAdminId = () =>
    Number(user.id || user.userId || user.user_id);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      setError("");

      if (!token) {
        window.location.href = "/login";
        return;
      }

      const response = await fetch(`${API_URL}/api/admin/admins`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to fetch admins");
      }

      setAdmins(result.admins || []);
    } catch (err) {
      setError(err.message || "Unable to load admin accounts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const createAdmin = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError("Please fill all fields.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/api/admin/admins`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to create admin");
      }

      setMessage("Admin account created successfully!");

      setForm({
        name: "",
        email: "",
        password: ""
      });

      await fetchAdmins();

    } catch (err) {
      setError(err.message || "Unable to create admin account");
    } finally {
      setSaving(false);
    }
  };

  const deleteAdmin = async (adminId) => {
    if (Number(adminId) === getCurrentAdminId()) {
      setError("You cannot delete your own account.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this admin account?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/api/admin/admins/${adminId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete admin");
      }

      setMessage("Admin account deleted successfully!");

      await fetchAdmins();

    } catch (err) {
      setError(err.message || "Unable to delete admin");
    }
  };

  return (
    <div className="am-page">
      <style>{styles}</style>

      <header className="am-header">
        <div>
          <h1>Admin Management</h1>
          <p>Create and manage Grade Up administrator accounts.</p>
        </div>

        <a href="/admin/dashboard" className="am-back">
          ← Dashboard
        </a>
      </header>

      {error && (
        <div className="am-alert am-error">
          {error}
        </div>
      )}

      {message && (
        <div className="am-alert am-success">
          {message}
        </div>
      )}

      <div className="am-layout">

        <section className="am-card">
          <h2>Create New Admin</h2>

          <p className="am-description">
            Only an existing logged-in admin can create another admin.
          </p>

          <form onSubmit={createAdmin}>
            <label>Full Name</label>

            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter admin name"
              maxLength={100}
              required
            />

            <label>Email Address</label>

            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter admin email"
              required
            />

            <label>Password</label>

            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              minLength={8}
              required
            />

            <button
              type="submit"
              disabled={saving}
              className="am-create"
            >
              {saving ? "Creating..." : "+ Create Admin Account"}
            </button>
          </form>
        </section>

        <section className="am-card am-list-card">
          <div className="am-list-heading">
            <div>
              <h2>Registered Admins</h2>
              <p className="am-description">
                Total administrators: {admins.length}
              </p>
            </div>

            <button
              className="am-refresh"
              onClick={fetchAdmins}
              disabled={loading}
            >
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <p className="am-empty">Loading admin accounts...</p>
          ) : admins.length === 0 ? (
            <p className="am-empty">No admin accounts found.</p>
          ) : (
            <div className="am-table-wrap">
              <table className="am-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Admin</th>
                    <th>Email</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {admins.map((admin) => {
                    const isCurrent =
                      Number(admin.id) === getCurrentAdminId();

                    return (
                      <tr key={admin.id}>
                        <td>{admin.id}</td>

                        <td>
                          <div className="am-admin-name">
                            <span className="am-avatar">
                              {(admin.name || "A")
                                .charAt(0)
                                .toUpperCase()}
                            </span>

                            <span>{admin.name}</span>

                            {isCurrent && (
                              <span className="am-you">You</span>
                            )}
                          </div>
                        </td>

                        <td>{admin.email}</td>

                        <td>
                          {isCurrent ? (
                            <span className="am-current">
                              Current Admin
                            </span>
                          ) : (
                            <button
                              className="am-delete"
                              onClick={() => deleteAdmin(admin.id)}
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const styles = `
.am-page {
  min-height:100vh;
  padding:18px 20px;
  background:#f5fbf7;
  color:#14432d;
  font-family:"Segoe UI",sans-serif;
  font-size:13px;
}

.am-page * {
  box-sizing:border-box;
}

.am-header {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  flex-wrap:wrap;
  margin-bottom:16px;
}

.am-header h1 {
  font-size:22px;
  margin:0;
}

.am-header p {
  color:#718579;
  font-size:13px;
  margin:5px 0 0;
}

.am-back {
  text-decoration:none;
  background:#2b8a5b;
  color:white;
  padding:9px 14px;
  border-radius:7px;
  font-size:12px;
}

.am-layout {
  display:grid;
  grid-template-columns:minmax(240px,310px) minmax(0,1fr);
  gap:16px;
  align-items:start;
}

.am-card {
  background:white;
  padding:16px;
  border:1px solid #dcefe3;
  border-radius:11px;
  box-shadow:0 3px 12px #14432d09;
  min-width:0;
}

.am-card h2 {
  font-size:16px;
  margin:0;
}

.am-description {
  color:#718579;
  font-size:13px;
  margin:5px 0 13px;
}

.am-card form {
  display:flex;
  flex-direction:column;
  gap:8px;
}

.am-card label {
  font-size:13px;
  font-weight:600;
  margin-top:3px;
}

.am-card input {
  width:100%;
  padding:10px 11px;
  border:1px solid #cde3d4;
  border-radius:7px;
  outline:none;
  font-size:13px;
}

.am-card input:focus {
  border-color:#2b8a5b;
  box-shadow:0 0 0 2px #e3f7ea;
}

.am-create {
  margin-top:10px;
  padding:9px 14px;
  background:#2b8a5b;
  border:0;
  border-radius:7px;
  color:white;
  font-size:12px;
  font-weight:600;
}

.am-create:hover {
  background:#176b42;
}

.am-create:disabled,
.am-refresh:disabled {
  opacity:.6;
  cursor:not-allowed;
}

.am-list-heading {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  flex-wrap:wrap;
}

.am-list-heading .am-description {
  margin-bottom:0;
}

.am-refresh {
  padding:9px 14px;
  border:1px solid #cde3d4;
  border-radius:6px;
  color:#1f7a4d;
  background:#f5fbf7;
  font-size:12px;
}

.am-table-wrap {
  width:100%;
  overflow-x:auto;
  margin-top:15px;
}

.am-table {
  width:100%;
  border-collapse:collapse;
  text-align:left;
}

.am-table th,
.am-table td {
  padding:10px 11px;
  border-bottom:1px solid #e5f0e8;
  white-space:nowrap;
  font-size:13px;
}

.am-table th {
  color:#668071;
  background:#f5fbf7;
  font-weight:600;
}

.am-admin-name {
  display:flex;
  align-items:center;
  gap:8px;
}

.am-avatar {
  width:28px;
  height:28px;
  border-radius:50%;
  background:#dff4e6;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  color:#1f7a4d;
  font-weight:700;
  font-size:13px;
}

.am-you {
  color:#1f7a4d;
  background:#e3f7ea;
  padding:3px 6px;
  border-radius:4px;
  font-size:11px;
}

.am-current {
  color:#1f7a4d;
  font-size:12px;
  font-weight:600;
}

.am-delete {
  background:#fff0ef;
  color:#b42318;
  border:1px solid #f3c5c1;
  border-radius:5px;
  padding:7px 12px;
  font-size:12px;
  cursor:pointer;
}

.am-delete:hover {
  background:#b42318;
  color:white;
}

.am-empty {
  padding:20px 5px;
  text-align:center;
  color:#718579;
  font-size:13px;
}

.am-alert {
  padding:10px 12px;
  border-radius:7px;
  margin-bottom:14px;
  font-size:13px;
}

.am-error {
  background:#fff0ef;
  color:#b42318;
}

.am-success {
  background:#e3f7ea;
  color:#176b42;
}

@media(max-width:900px) {
  .am-layout {
    grid-template-columns:1fr;
  }
}

@media(max-width:600px) {
  .am-page {
    padding:12px;
  }

  .am-header h1 {
    font-size:20px;
  }

  .am-card {
    padding:14px;
  }
}
`;

export default AdminManagement;

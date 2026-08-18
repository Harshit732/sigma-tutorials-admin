import { Fragment, useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import styles from "@/styles/Admin.module.css";

const EMPTY_EDIT = { firstName: "", lastName: "", email: "", phone: "", dob: "" };
const EMPTY_ADD = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  dob: "",
  password: "",
  approved: true,
};

export default function AdminDashboard() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_EDIT);
  const [saving, setSaving] = useState(false);

  const [feedbackId, setFeedbackId] = useState(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [savingFeedback, setSavingFeedback] = useState(false);

  const [resetId, setResetId] = useState(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetError, setResetError] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState(EMPTY_ADD);
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/me");
      const data = await res.json();
      if (!data.isAdmin) {
        router.replace("/login");
        return;
      }
      setChecking(false);
      loadUsers();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadUsers() {
    setLoadingUsers(true);
    setError("");
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load students.");
        return;
      }
      setUsers(data.users);
    } catch {
      setError("Network error while loading students.");
    } finally {
      setLoadingUsers(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/logout", { method: "POST" });
    router.replace("/login");
  }

  async function toggleApproved(user) {
    try {
      const res = await fetch(`/api/users/${user._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: !user.approved }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update approval.");
        return;
      }
      setUsers((prev) => prev.map((u) => (u._id === user._id ? data.user : u)));
    } catch {
      setError("Network error while updating approval.");
    }
  }

  function startEdit(user) {
    setEditingId(user._id);
    setEditForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      dob: user.dob ? user.dob.slice(0, 10) : "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(EMPTY_EDIT);
  }

  async function saveEdit(id) {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update student.");
        return;
      }
      setUsers((prev) => prev.map((u) => (u._id === id ? data.user : u)));
      cancelEdit();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  function startFeedback(user) {
    setFeedbackId(user._id);
    setFeedbackText(user.feedback || "");
  }

  function cancelFeedback() {
    setFeedbackId(null);
    setFeedbackText("");
  }

  async function saveFeedback(id) {
    setSavingFeedback(true);
    setError("");
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedback: feedbackText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save feedback.");
        return;
      }
      setUsers((prev) => prev.map((u) => (u._id === id ? data.user : u)));
      cancelFeedback();
    } catch {
      setError("Network error while saving feedback.");
    } finally {
      setSavingFeedback(false);
    }
  }

  function startReset(user) {
    setResetId(user._id);
    setResetPassword("");
    setResetError("");
  }

  function cancelReset() {
    setResetId(null);
    setResetPassword("");
    setResetError("");
  }

  async function saveReset(id) {
    if (resetPassword.length < 8) {
      setResetError("Password must be at least 8 characters.");
      return;
    }
    setResettingPassword(true);
    setResetError("");
    try {
      const res = await fetch(`/api/users/${id}/password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: resetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResetError(data.error || "Failed to reset password.");
        return;
      }
      cancelReset();
    } catch {
      setResetError("Network error while resetting password.");
    } finally {
      setResettingPassword(false);
    }
  }

  async function handleDelete(user) {
    const confirmed = window.confirm(
      `Delete ${user.firstName} ${user.lastName} (${user.email})? This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/users/${user._id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete student.");
        return;
      }
      setUsers((prev) => prev.filter((u) => u._id !== user._id));
    } catch {
      setError("Network error while deleting.");
    }
  }

  async function handleAddSubmit(e) {
    e.preventDefault();
    setAddError("");
    setAdding(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || "Failed to add student.");
        return;
      }
      setUsers((prev) => [data.user, ...prev]);
      setAddForm(EMPTY_ADD);
      setShowAddForm(false);
    } catch {
      setAddError("Network error while adding student.");
    } finally {
      setAdding(false);
    }
  }

  if (checking) {
    return (
      <div className={styles.center}>
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Admin Dashboard | Sigma Tutorials</title>
      </Head>
      <div className={styles.page}>
        <header className={styles.topbar}>
          <span className={styles.brand}>Sigma Tutorials · Admin</span>
          <button className="btn btn-outline" onClick={handleLogout}>
            Logout
          </button>
        </header>

        <main className={styles.content}>
          <div className={styles.headRow}>
            <div>
              <h1>Registered Students</h1>
              <p className={styles.muted}>
                {users.length} student{users.length === 1 ? "" : "s"} ·{" "}
                {users.filter((u) => u.approved).length} approved
              </p>
            </div>
            <button className="btn btn-primary" onClick={() => setShowAddForm((s) => !s)}>
              {showAddForm ? "Cancel" : "+ Register Student"}
            </button>
          </div>

          {error && <div className={styles.error}>{error}</div>}

          {showAddForm && (
            <form className={`card ${styles.addForm}`} onSubmit={handleAddSubmit}>
              <h3>Register a New Student</h3>
              {addError && <div className={styles.error}>{addError}</div>}
              <div className={styles.addGrid}>
                <input
                  placeholder="First Name"
                  required
                  value={addForm.firstName}
                  onChange={(e) => setAddForm((f) => ({ ...f, firstName: e.target.value }))}
                />
                <input
                  placeholder="Last Name"
                  required
                  value={addForm.lastName}
                  onChange={(e) => setAddForm((f) => ({ ...f, lastName: e.target.value }))}
                />
                <input
                  type="email"
                  placeholder="Email"
                  required
                  value={addForm.email}
                  onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                />
                <input
                  placeholder="Phone"
                  required
                  value={addForm.phone}
                  onChange={(e) => setAddForm((f) => ({ ...f, phone: e.target.value }))}
                />
                <input
                  type="date"
                  required
                  value={addForm.dob}
                  onChange={(e) => setAddForm((f) => ({ ...f, dob: e.target.value }))}
                />
                <input
                  type="text"
                  placeholder="Initial Password"
                  minLength={8}
                  required
                  value={addForm.password}
                  onChange={(e) => setAddForm((f) => ({ ...f, password: e.target.value }))}
                />
              </div>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={addForm.approved}
                  onChange={(e) => setAddForm((f) => ({ ...f, approved: e.target.checked }))}
                />
                Approved (can sign in immediately)
              </label>
              <button type="submit" className="btn btn-primary" disabled={adding}>
                {adding ? "Registering…" : "Register Student"}
              </button>
            </form>
          )}

          {loadingUsers ? (
            <p>Loading students…</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th></th>
                    <th>First Name</th>
                    <th>Last Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Date of Birth</th>
                    <th>Approved</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <Fragment key={user._id}>
                      {editingId === user._id ? (
                        <tr key={user._id}>
                          <td>
                            <Avatar user={user} />
                          </td>
                          <td>
                            <input
                              value={editForm.firstName}
                              onChange={(e) => setEditForm((f) => ({ ...f, firstName: e.target.value }))}
                            />
                          </td>
                          <td>
                            <input
                              value={editForm.lastName}
                              onChange={(e) => setEditForm((f) => ({ ...f, lastName: e.target.value }))}
                            />
                          </td>
                          <td>
                            <input
                              type="email"
                              value={editForm.email}
                              onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                            />
                          </td>
                          <td>
                            <input
                              value={editForm.phone}
                              onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                            />
                          </td>
                          <td>
                            <input
                              type="date"
                              value={editForm.dob}
                              onChange={(e) => setEditForm((f) => ({ ...f, dob: e.target.value }))}
                            />
                          </td>
                          <td>—</td>
                          <td className={styles.actionsCell}>
                            <button className="btn btn-primary" disabled={saving} onClick={() => saveEdit(user._id)}>
                              {saving ? "Saving…" : "Save"}
                            </button>
                            <button className="btn btn-outline" onClick={cancelEdit}>
                              Cancel
                            </button>
                          </td>
                        </tr>
                      ) : (
                        <tr key={user._id}>
                          <td>
                            <Avatar user={user} />
                          </td>
                          <td>{user.firstName}</td>
                          <td>{user.lastName}</td>
                          <td>{user.email}</td>
                          <td>{user.phone}</td>
                          <td>{user.dob ? new Date(user.dob).toLocaleDateString() : "—"}</td>
                          <td>
                            <label className={styles.approveToggle}>
                              <input
                                type="checkbox"
                                checked={!!user.approved}
                                onChange={() => toggleApproved(user)}
                              />
                              {user.approved ? "Approved" : "Pending"}
                            </label>
                          </td>
                          <td className={styles.actionsCell}>
                            <button className="btn btn-outline" onClick={() => startEdit(user)}>
                              Edit
                            </button>
                            <button className="btn btn-outline" onClick={() => startFeedback(user)}>
                              Feedback
                            </button>
                            <button className="btn btn-outline" onClick={() => startReset(user)}>
                              Reset Password
                            </button>
                            <button className={styles.deleteBtn} onClick={() => handleDelete(user)}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      )}

                      {feedbackId === user._id && (
                        <tr key={`${user._id}-feedback`}>
                          <td colSpan={8} className={styles.feedbackRow}>
                            <textarea
                              rows={3}
                              placeholder="Write feedback for this student — they'll see it on their dashboard."
                              value={feedbackText}
                              onChange={(e) => setFeedbackText(e.target.value)}
                            />
                            <div className={styles.actionsCell}>
                              <button
                                className="btn btn-primary"
                                disabled={savingFeedback}
                                onClick={() => saveFeedback(user._id)}
                              >
                                {savingFeedback ? "Saving…" : "Save Feedback"}
                              </button>
                              <button className="btn btn-outline" onClick={cancelFeedback}>
                                Cancel
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                      {resetId === user._id && (
                        <tr key={`${user._id}-reset`}>
                          <td colSpan={8} className={styles.feedbackRow}>
                            {resetError && <div className={styles.error}>{resetError}</div>}
                            <input
                              type="text"
                              className={styles.resetInput}
                              placeholder="New password (visible, min 8 characters)"
                              value={resetPassword}
                              onChange={(e) => setResetPassword(e.target.value)}
                            />
                            <div className={styles.actionsCell}>
                              <button
                                className="btn btn-primary"
                                disabled={resettingPassword}
                                onClick={() => saveReset(user._id)}
                              >
                                {resettingPassword ? "Saving…" : "Save New Password"}
                              </button>
                              <button className="btn btn-outline" onClick={cancelReset}>
                                Cancel
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={8} className={styles.emptyRow}>
                        No students have registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </>
  );
}

function Avatar({ user }) {
  return (
    <div className={styles.avatar}>
      {user.profilePicture ? (
        <img src={user.profilePicture} alt="" />
      ) : (
        <span>
          {user.firstName?.charAt(0)}
          {user.lastName?.charAt(0)}
        </span>
      )}
    </div>
  );
}

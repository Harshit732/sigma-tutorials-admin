import { Fragment, useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import styles from "@/styles/Admin.module.css";
import { PACKAGES } from "@/lib/packages";
import { QUESTIONS_PER_MOCK } from "@/lib/errorCodes";

const EMPTY_EDIT = { firstName: "", lastName: "", email: "", phone: "", dob: "" };

// Stored phone numbers look like "+919876543210"; the edit/add forms only
// ever show/collect the 10-digit local number, with +91 as a fixed prefix.
function last10Digits(phone) {
  return (phone || "").replace(/\D/g, "").slice(-10);
}

function onlyDigits(value) {
  return value.replace(/\D/g, "").slice(0, 10);
}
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

  const [packageEditId, setPackageEditId] = useState(null);
  const [packageForm, setPackageForm] = useState({ packageId: "", totalMocks: 0 });
  const [packageError, setPackageError] = useState("");
  const [savingPackage, setSavingPackage] = useState(false);

  const [mockEditId, setMockEditId] = useState(null);
  const [mockForm, setMockForm] = useState({ mockNumber: 1, sealToken: "", answerKey: "" });
  const [mockError, setMockError] = useState("");
  const [mockNotice, setMockNotice] = useState("");
  const [savingMock, setSavingMock] = useState(false);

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
      phone: last10Digits(user.phone),
      dob: user.dob ? user.dob.slice(0, 10) : "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(EMPTY_EDIT);
  }

  async function saveEdit(id) {
    if (editForm.phone.length !== 10) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editForm, phone: `+91${editForm.phone}` }),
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

  function startPackageEdit(user) {
    setPackageEditId(user._id);
    setPackageForm({
      packageId: user.package?.packageId || PACKAGES[0].id,
      totalMocks: user.package?.totalMocks ?? PACKAGES[0].defaultMocks,
    });
    setPackageError("");
  }

  function cancelPackageEdit() {
    setPackageEditId(null);
    setPackageError("");
  }

  function selectPackage(packageId) {
    const pkg = PACKAGES.find((p) => p.id === packageId);
    setPackageForm({ packageId, totalMocks: pkg ? pkg.defaultMocks : 0 });
  }

  async function savePackage(id) {
    setSavingPackage(true);
    setPackageError("");
    try {
      const res = await fetch(`/api/users/${id}/package`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(packageForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setPackageError(data.error || "Failed to assign package.");
        return;
      }
      setUsers((prev) => prev.map((u) => (u._id === id ? data.user : u)));
      cancelPackageEdit();
    } catch {
      setPackageError("Network error while assigning package.");
    } finally {
      setSavingPackage(false);
    }
  }


  function mockOf(user, number) {
    return (user.mocks || []).find((m) => m.number === number) || null;
  }

  function startMockEdit(user, number) {
    const first = number ?? (user.mocks?.[0]?.number || 1);
    const mock = mockOf(user, first);
    setMockEditId(user._id);
    setMockForm({
      mockNumber: first,
      // The stored value is the full CLAT-M<n>-<token>; the mentor only ever
      // types the token part, so strip the prefix rather than making them
      // retype a format the system generates anyway.
      sealToken: (mock?.sealCode || "").replace(/^CLAT-M\d+-/, ""),
      answerKey: (mock?.answerKey || []).map((k) => k.correct).join(""),
    });
    setMockError("");
    setMockNotice("");
  }

  function selectMockNumber(user, number) {
    const mock = mockOf(user, number);
    setMockForm({
      mockNumber: number,
      sealToken: (mock?.sealCode || "").replace(/^CLAT-M\d+-/, ""),
      answerKey: (mock?.answerKey || []).map((k) => k.correct).join(""),
    });
    setMockError("");
    setMockNotice("");
  }

  function cancelMockEdit() {
    setMockEditId(null);
    setMockError("");
    setMockNotice("");
  }

  async function saveMock(id) {
    setSavingMock(true);
    setMockError("");
    setMockNotice("");
    try {
      const res = await fetch(`/api/users/${id}/mock`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mockNumber: mockForm.mockNumber,
          sealToken: mockForm.sealToken,
          answerKey: mockForm.answerKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMockError(data.error || "Failed to update this mock.");
        return;
      }
      setUsers((prev) => prev.map((u) => (u._id === id ? data.user : u)));
      setMockNotice(`Mock ${mockForm.mockNumber} saved.`);
    } catch {
      setMockError("Network error while updating the mock.");
    } finally {
      setSavingMock(false);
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
    if (addForm.phone.length !== 10) {
      setAddError("Enter a valid 10-digit phone number.");
      return;
    }
    setAdding(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...addForm, phone: `+91${addForm.phone}` }),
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
                <div className={styles.phoneRow}>
                  <span className={styles.countryCode}>+91</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    placeholder="10-digit number"
                    maxLength={10}
                    required
                    value={addForm.phone}
                    onChange={(e) => setAddForm((f) => ({ ...f, phone: onlyDigits(e.target.value) }))}
                  />
                </div>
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
                    <th>Package</th>
                    <th>Mocks</th>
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
                            <div className={styles.phoneRow}>
                              <span className={styles.countryCode}>+91</span>
                              <input
                                type="tel"
                                inputMode="numeric"
                                maxLength={10}
                                value={editForm.phone}
                                onChange={(e) => setEditForm((f) => ({ ...f, phone: onlyDigits(e.target.value) }))}
                              />
                            </div>
                          </td>
                          <td>
                            <input
                              type="date"
                              value={editForm.dob}
                              onChange={(e) => setEditForm((f) => ({ ...f, dob: e.target.value }))}
                            />
                          </td>
                          <td>—</td>
                          <td>—</td>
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
                          <td>{user.package?.name || "—"}</td>
                          <td>
                            <MockProgress user={user} />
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
                            <button className="btn btn-outline" onClick={() => startPackageEdit(user)}>
                              Package
                            </button>
                            <button
                              className="btn btn-outline"
                              disabled={!(user.mocks || []).length}
                              onClick={() => startMockEdit(user)}
                            >
                              Mocks
                            </button>
                            <button className={styles.deleteBtn} onClick={() => handleDelete(user)}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      )}

                      {feedbackId === user._id && (
                        <tr key={`${user._id}-feedback`}>
                          <td colSpan={10} className={styles.feedbackRow}>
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
                          <td colSpan={10} className={styles.feedbackRow}>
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
                      {packageEditId === user._id && (
                        <tr key={`${user._id}-package`}>
                          <td colSpan={10} className={styles.feedbackRow}>
                            {packageError && <div className={styles.error}>{packageError}</div>}
                            <div className={styles.packageEditRow}>
                              <select
                                value={packageForm.packageId}
                                onChange={(e) => selectPackage(e.target.value)}
                              >
                                {PACKAGES.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                min={0}
                                className={styles.mockCountInput}
                                value={packageForm.totalMocks}
                                onChange={(e) =>
                                  setPackageForm((f) => ({ ...f, totalMocks: Number(e.target.value) }))
                                }
                              />
                              <span className={styles.muted}>mocks</span>
                            </div>
                            <div className={styles.actionsCell}>
                              <button
                                className="btn btn-primary"
                                disabled={savingPackage}
                                onClick={() => savePackage(user._id)}
                              >
                                {savingPackage ? "Saving…" : "Assign Package"}
                              </button>
                              <button className="btn btn-outline" onClick={cancelPackageEdit}>
                                Cancel
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                      {mockEditId === user._id && (
                        <tr key={`${user._id}-mock`}>
                          <td colSpan={10} className={styles.feedbackRow}>
                            {mockError && <div className={styles.error}>{mockError}</div>}
                            {mockNotice && <div className={styles.notice}>{mockNotice}</div>}

                            <div className={styles.mockPicker}>
                              {(user.mocks || []).map((m) => {
                                const ready = !!m.sealCode && (m.answerKey || []).length > 0;
                                return (
                                  <button
                                    key={m.number}
                                    type="button"
                                    className={`${styles.mockPick} ${
                                      mockForm.mockNumber === m.number ? styles.mockPickOn : ""
                                    } ${ready ? styles.mockReady : styles.mockNotReady}`}
                                    onClick={() => selectMockNumber(user, m.number)}
                                    title={
                                      ready
                                        ? `Mock ${m.number}: seal and key set`
                                        : `Mock ${m.number}: ${!m.sealCode ? "no seal" : ""}${
                                            !m.sealCode && !(m.answerKey || []).length ? ", " : ""
                                          }${!(m.answerKey || []).length ? "no answer key" : ""}`
                                    }
                                  >
                                    {m.number}
                                  </button>
                                );
                              })}
                            </div>

                            <div className={styles.mockFields}>
                              <label className={styles.mockField}>
                                <span>Seal token for Mock {mockForm.mockNumber}</span>
                                <input
                                  value={mockForm.sealToken}
                                  placeholder="7F2A9C"
                                  onChange={(e) =>
                                    setMockForm((f) => ({ ...f, sealToken: e.target.value.toUpperCase() }))
                                  }
                                />
                                <small className={styles.muted}>
                                  Printed on the sealed booklet as{" "}
                                  <code>
                                    CLAT-M{mockForm.mockNumber}-{mockForm.sealToken || "XXXXXX"}
                                  </code>
                                  . Encode that exact string as the QR code.
                                </small>
                              </label>

                              <label className={styles.mockField}>
                                <span>Answer key ({QUESTIONS_PER_MOCK} answers)</span>
                                <textarea
                                  rows={4}
                                  value={mockForm.answerKey}
                                  placeholder="ABCDABCD… or one per line, with or without question numbers"
                                  onChange={(e) => setMockForm((f) => ({ ...f, answerKey: e.target.value }))}
                                />
                                <small className={styles.muted}>
                                  {(mockForm.answerKey.toUpperCase().match(/[ABCD]/g) || []).length} /{" "}
                                  {QUESTIONS_PER_MOCK} answers detected
                                </small>
                              </label>
                            </div>

                            <div className={styles.actionsCell}>
                              <button
                                className="btn btn-primary"
                                disabled={savingMock}
                                onClick={() => saveMock(user._id)}
                              >
                                {savingMock ? "Saving…" : `Save Mock ${mockForm.mockNumber}`}
                              </button>
                              <button className="btn btn-outline" onClick={cancelMockEdit}>
                                Close
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={10} className={styles.emptyRow}>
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

function MockProgress({ user }) {
  const mocks = user.mocks || [];
  const total = user.package?.totalMocks || 0;
  if (!total) return <span className={styles.muted}>—</span>;

  const analyzed = mocks.filter((m) => m.status === "analyzed").length;
  const flagged = mocks.filter((m) => m.mentorAlert?.triggered);

  return (
    <span className={styles.mockProgress}>
      {analyzed}/{total} analyzed
      {flagged.length > 0 && (
        <span
          className={styles.alertBadge}
          title={flagged.map((m) => `Mock #${m.number}: ${m.mentorAlert.reason}`).join("\n")}
        >
          {flagged.length} alert{flagged.length === 1 ? "" : "s"}
        </span>
      )}
    </span>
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

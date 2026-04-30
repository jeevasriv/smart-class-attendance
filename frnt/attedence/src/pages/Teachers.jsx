import React, { useState, useEffect } from "react";
import axios from "axios";
import "./Teachers.css";
import NotificationCenter from "../components/NotificationCenter";
import AnalyticsChart from "../components/AnalyticsChart";

export default function Teacher({ user, onLogout, onProfile }) {

  const [activeTab, setActiveTab] = useState("attendance");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [students, setStudents] = useState([]);
  const [totalExpected, setTotalExpected] = useState(0);
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.rollno.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");

  const fetchMessages = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:5000/message/history/${user.username}/admin`);
      setMessages(res.data);
    } catch(e) {}
  };

  const sendMessage = async () => {
    if (!newMessage) return;
    try {
      await axios.post("http://127.0.0.1:5000/message/send", {
        sender_id: user.username,
        receiver_id: "admin",
        message: newMessage
      });
      setNewMessage("");
      fetchMessages();
    } catch(e) {}
  };

  /* ===== CLASSROOM STATES ===== */
  const [materials, setMaterials] = useState([]);
  const [matTitle, setMatTitle] = useState("");
  const [matDesc, setMatDesc] = useState("");
  const [matLink, setMatLink] = useState("");
  const [matFile, setMatFile] = useState(null);

  const fetchMaterials = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:5000/teacher/materials/${user.username}`);
      setMaterials(res.data);
    } catch(e) {}
  };

  const deleteMaterial = async (id) => {
    if (!window.confirm("Delete this material? ❌")) return;
    try {
      await axios.delete(`http://127.0.0.1:5000/teacher/materials/${id}`);
      fetchMaterials();
    } catch(e) {
      alert("Delete failed ❌");
    }
  };

  useEffect(() => {
    if (activeTab === "classroom") fetchMaterials();
  }, [activeTab]);

  const postMaterial = async () => {
    if (!matTitle || (!matLink && !matFile)) return alert("Title and either a Link or File are required! ❌");
    try {
      const formData = new FormData();
      formData.append("title", matTitle);
      formData.append("description", matDesc);
      if (matLink) formData.append("link", matLink);
      if (matFile) formData.append("file", matFile);
      formData.append("teacher_username", user.username);
      formData.append("teacher_name", user.name);
      formData.append("batch", user.batch || "all");

      await axios.post("http://127.0.0.1:5000/teacher/materials", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      alert("Material Posted Successfully! 📚");
      setMatTitle(""); setMatDesc(""); setMatLink(""); setMatFile(null);
      document.getElementById('file-upload').value = null;
      fetchMaterials();
    } catch(e) {
      alert("Failed to post");
    }
  };

  /* ===== TIMETABLE & TARGET SETTINGS STATES ===== */
  const [timetableData, setTimetableData] = useState({
    "Monday":    ["","","","","","",""],
    "Tuesday":   ["","","","","","",""],
    "Wednesday": ["","","","","","",""],
    "Thursday":  ["","","","","","",""],
    "Friday":    ["","","","","","",""]
  });
  const [completedDays, setCompletedDays] = useState(0);

  const fetchTimetable = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:5000/timetable/${user?.batch || "all"}`);
      if (res.data && res.data.length > 0) {
        let newTT = { ...timetableData };
        res.data.forEach(row => {
          newTT[row.day] = [row.p1, row.p2, row.p3, row.p4, row.p5, row.p6, row.p7];
        });
        setTimetableData(newTT);
      }
    } catch(e) {}
  };

  const fetchBatchSettings = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:5000/teacher/batch-settings/${user?.batch || "all"}`);
      if (res.data && res.data.length > 0) {
        setCompletedDays(res.data[0].completed_working_days || 0);
      }
    } catch(e) {}
  };

  useEffect(() => {
    if (activeTab === "timetable") {
      fetchTimetable();
      fetchBatchSettings();
    }
  }, [activeTab]);

  /* ===== ASSIGNMENT STATES ===== */
  const [assignments, setAssignments] = useState([]);
  const [assTitle, setAssTitle] = useState("");
  const [assDesc, setAssDesc] = useState("");
  const [assDate, setAssDate] = useState("");
  const [assLink, setAssLink] = useState("");
  const [assFile, setAssFile] = useState(null);

  const [viewedSubmissions, setViewedSubmissions] = useState(null);
  const [gradingMarks, setGradingMarks] = useState({});

  const fetchAssignments = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:5000/teacher/assignments/${user.username}`);
      setAssignments(res.data);
    } catch(e) {}
  };

  const postAssignment = async () => {
    if (!assTitle || !assDate) return alert("Title and Deadline are required ❌");
    try {
      const formData = new FormData();
      formData.append("title", assTitle);
      formData.append("description", assDesc);
      formData.append("deadline", assDate);
      if (assLink) formData.append("link_url", assLink);
      if (assFile) formData.append("file", assFile);
      formData.append("teacher_username", user.username);
      formData.append("teacher_name", user.name);
      formData.append("batch", user.batch || "all");

      await axios.post("http://127.0.0.1:5000/teacher/assignments", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      alert("Assignment Posted Successfully! 📝");
      setAssTitle(""); setAssDesc(""); setAssDate(""); setAssLink(""); setAssFile(null);
      fetchAssignments();
    } catch(e) {
      alert("Failed to post assignment");
    }
  };

  const deleteAssignment = async (id) => {
    if (!window.confirm("Delete this assignment? ❌")) return;
    try {
      await axios.delete(`http://127.0.0.1:5000/teacher/assignments/${id}`);
      fetchAssignments();
      if (viewedSubmissions && viewedSubmissions.id === id) setViewedSubmissions(null);
    } catch(e) { alert("Delete failed ❌"); }
  };

  const viewSubmissions = async (assignment) => {
    try {
      const res = await axios.get(`http://127.0.0.1:5000/teacher/submissions/${assignment.id}`);
      setViewedSubmissions({ ...assignment, list: res.data });
    } catch(e) {}
  };

  const submitGrade = async (subId) => {
    const marks = gradingMarks[subId];
    if (!marks) return alert("Enter marks first ❌");
    try {
      await axios.post(`http://127.0.0.1:5000/teacher/grade/${subId}`, { marks });
      alert("Graded Successfully ✅");
      viewSubmissions(viewedSubmissions); // Refresh
    } catch(e) { alert("Grading failed ❌"); }
  };

  useEffect(() => {
    if (activeTab === "assignments") fetchAssignments();
  }, [activeTab]);

  /* ===== LEAVE REQUEST STATES ===== */
  const [leaveRequests, setLeaveRequests] = useState([]);

  const fetchLeaveRequests = async () => {
    try {
      const res = await axios.get(`http://127.0.0.1:5000/leave/list/${user?.batch || "all"}`);
      setLeaveRequests(res.data);
    } catch(e) {}
  };

  useEffect(() => {
    if (activeTab === "leave") fetchLeaveRequests();
  }, [activeTab]);

  const handleLeaveAction = async (id, status) => {
    try {
      await axios.post(`http://127.0.0.1:5000/leave/action/${id}`, { status });
      alert(`Leave ${status} ✅`);
      fetchLeaveRequests();
    } catch(e) { alert("Action failed ❌"); }
  };

  /* ===== GLOBAL LMS DRIVE STATES ===== */
  const [resTitle, setResTitle] = useState("");
  const [resDesc, setResDesc] = useState("");
  const [resLink, setResLink] = useState("");
  const [resFile, setResFile] = useState(null);
  const [resCat, setResCat] = useState("Common");
  const [globalResources, setGlobalResources] = useState([]);

  const fetchGlobalResources = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:5000/resources/global");
      setGlobalResources(res.data);
    } catch(e) {}
  };

  const postGlobalResource = async () => {
    if (!resTitle || (!resLink && !resFile)) return alert("Title and Source required! ❌");
    try {
      const formData = new FormData();
      formData.append("title", resTitle);
      formData.append("description", resDesc);
      formData.append("category", resCat);
      if (resLink) formData.append("link", resLink);
      if (resFile) formData.append("file", resFile);
      formData.append("uploaded_by", user.name);

      await axios.post("http://127.0.0.1:5000/resources/global", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      alert("Resource Published to Global Drive! ☁️");
      setResTitle(""); setResDesc(""); setResLink(""); setResFile(null);
      fetchGlobalResources();
    } catch(e) { alert("Failed to post ❌"); }
  };

  const deleteGlobalResource = async (id) => {
    if (!window.confirm("Delete this from Global Drive? ❌")) return;
    try {
      await axios.delete(`http://127.0.0.1:5000/resources/global/${id}`);
      fetchGlobalResources();
    } catch(e) { alert("Delete failed ❌"); }
  };

  useEffect(() => {
    if (activeTab === "drive") fetchGlobalResources();
  }, [activeTab]);

  const handleTTChange = (day, periodIdx, val) => {
    const updated = { ...timetableData };
    updated[day][periodIdx] = val;
    setTimetableData(updated);
  };

  const saveTimetable = async () => {
    try {
      await axios.post("http://127.0.0.1:5000/teacher/timetable", {
        batch: user?.batch || "all",
        timetableData
      });
      alert("Timetable Saved Successfully! ✅");
    } catch(e) {
      alert("Failed to save timetable ❌");
    }
  };

  const saveBatchSettings = async () => {
    try {
      await axios.post("http://127.0.0.1:5000/teacher/batch-settings", {
        batch: user?.batch || "all",
        completed_working_days: completedDays
      });
      alert("Working Days Metric Saved! Student attendance will be calculated out of this. ✅");
    } catch(e) {
      alert("Failed to save working days ❌");
    }
  };

  /* DATE FORMATTER (WhatsApp Style) */
  const formatMessageTime = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    const now = new Date();
    const isToday = now.toDateString() === d.toDateString();
    
    if (isToday) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    if (yesterday.toDateString() === d.toDateString()) return "Yesterday";

    return d.toLocaleDateString([], { day: '2-digit', month: 'short' });
  };

  useEffect(() => {
    let interval;
    if (activeTab === "messages") {
      fetchMessages();
      interval = setInterval(fetchMessages, 5000);
    }
    return () => clearInterval(interval);
  }, [activeTab]);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const batchId = user?.batch || "all";
        const listRes = await axios.get(`http://127.0.0.1:5000/teacher/student-list/${batchId}`);
        setTotalExpected(listRes.data.length);
        const res = await axios.get(`http://127.0.0.1:5000/teacher/students/${batchId}?date=${filterDate}`);

        const grouped = {};
        res.data.forEach((row) => {
          if (!grouped[row.rollno]) {
            grouped[row.rollno] = {
              rollno: row.rollno,
              name: row.name,
              location: row.location,
              periods: { 1: false, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false }
            };
          }
          grouped[row.rollno].periods[row.period] = true;
        });
        setStudents(Object.values(grouped));
      } catch (err) {
        console.log(err);
      }
    };
    if (user) fetchStudents();
  }, [user, filterDate]);

  return (
    <div className="app-layout">
      {/* APP BAR */}
      <div className="app-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button className="hamburger-btn" onClick={() => setSidebarOpen(true)}>☰</button>
          <h2 className="app-bar-title">👨‍🏫 Teacher Panel</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <NotificationCenter user_id={user?.username} />
          <div 
            onClick={onProfile}
            style={{
              width: "36px", height: "36px", borderRadius: "50%",
              backgroundColor: "#f59e0b", color: "white",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", fontWeight: "bold", fontSize: "16px",
              boxShadow: "0px 2px 5px rgba(0,0,0,0.2)"
            }}
            title="View Profile"
          >
            {user?.name ? user.name.charAt(0).toUpperCase() : "T"}
          </div>
          <button className="logout-text-btn" style={{ position: "static" }} onClick={onLogout}>Logout</button>
        </div>
      </div>

      {/* SIDEBAR & OVERLAY */}
      <div className={`sidebar-overlay ${sidebarOpen ? "open" : ""}`} onClick={() => setSidebarOpen(false)}></div>
      <div className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <h3 className="sidebar-title">Menu</h3>
          <button className="close-btn" onClick={() => setSidebarOpen(false)}>×</button>
        </div>
        <div className="sidebar-nav">
          <button className={`sidebar-nav-btn ${activeTab === "attendance" ? "active" : ""}`} onClick={() => { setActiveTab("attendance"); setSidebarOpen(false); }}>📊 Attendance</button>
          <button className={`sidebar-nav-btn ${activeTab === "classroom" ? "active" : ""}`} onClick={() => { setActiveTab("classroom"); setSidebarOpen(false); }}>📚 Classroom</button>
          <button className={`sidebar-nav-btn ${activeTab === "assignments" ? "active" : ""}`} onClick={() => { setActiveTab("assignments"); setSidebarOpen(false); }}>📝 Assignments</button>
          <button className={`sidebar-nav-btn ${activeTab === "timetable" ? "active" : ""}`} onClick={() => { setActiveTab("timetable"); setSidebarOpen(false); }}>📅 Timetable</button>
          <button className={`sidebar-nav-btn ${activeTab === "leave" ? "active" : ""}`} onClick={() => { setActiveTab("leave"); setSidebarOpen(false); }}>🩹 Leave Requests</button>
          <button className={`sidebar-nav-btn ${activeTab === "drive" ? "active" : ""}`} onClick={() => { setActiveTab("drive"); setSidebarOpen(false); }}>☁️ LMS Drive</button>
          <button className={`sidebar-nav-btn ${activeTab === "messages" ? "active" : ""}`} onClick={() => { setActiveTab("messages"); setSidebarOpen(false); }}>📩 Messages</button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="main-content">
        <div className="teacher-panel" style={{ margin: "2vh auto", width: "100%", maxWidth: "1000px" }}>
          
          <h3 style={{color: "var(--text-muted)", marginBottom: "25px", borderBottom: "1px solid var(--border-color)", paddingBottom: "15px", textAlign: "left"}}>
            Managing Batch: <span style={{color: "var(--text-main)"}}>{user?.batch || "All"}</span>
          </h3>

      {/* ATTENDANCE TAB */}
      {activeTab === "attendance" && (
        <>
          <div className="date-filter-wrapper">
            <div className="date-filter-box">
              <span className="date-filter-label">Filter Date:</span>
              <input
                type="date"
                value={filterDate}
                max={new Date().toISOString().split("T")[0]}
                onChange={(e) => setFilterDate(e.target.value)}
                className="date-filter-input"
              />
            </div>
          </div>

          <div className="counter-section">
            <div className="counter-card present">🟢 Present: {students.length}</div>
            <div className="counter-card absent">🔴 Absent: {Math.max(0, totalExpected - students.length)}</div>
            <div className="counter-card total">👥 Total Expected: {totalExpected}</div>
          </div>

          <div className="search-wrapper">
            <input
              type="text"
              placeholder="🔍 Search by Name or Roll No..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>

          <br />

          {filteredStudents.length > 0 ? (
            <>
              <div className="attendance-table-wrapper">
                <table className="attendance-table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Name</th>
                      <th>Location</th>
                      <th className="center">P1</th>
                      <th className="center">P2</th>
                      <th className="center">P3</th>
                      <th className="center">P4</th>
                      <th className="center">P5</th>
                      <th className="center">P6</th>
                      <th className="center">P7</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((s, i) => (
                      <tr key={i}>
                        <td><b>{s.rollno}</b></td>
                        <td>{s.name}</td>
                        <td className="loc" title={s.location}>{s.location}</td>
                        {[1,2,3,4,5,6,7].map(p => (
                          <td key={p} className="center">
                            {s.periods[p] ? "✅" : <span className="absent-dash">-</span>}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <br />

              <div className="download-row">
                <button className="download-btn pdf"
                  onClick={() => window.open(`http://127.0.0.1:5000/teacher/pdf/${user?.batch || 'all'}?date=${filterDate}`)}>
                  Download PDF ({filterDate})
                </button>
                <button className="download-btn excel"
                  onClick={() => window.open(`http://127.0.0.1:5000/teacher/excel/${user?.batch || 'all'}?date=${filterDate}`)}>
                  Download Excel
                </button>
              </div>
            </>
          ) : (
            <p className="no-students">No Students Found For Your Batch.</p>
          )}
        </>
      )}

      {/* LEAVE TAB */}
      {activeTab === "leave" && (
        <div className="t-leave-section animate-fadeln">
          <h3 className="section-title-alt">Student Leave & OD Requests</h3>
          <div className="t-leave-grid">
            {leaveRequests.length === 0 ? (
              <div className="empty-state">No pending leave requests for this batch.</div>
            ) : (
              leaveRequests.map(l => (
                <div key={l.id} className={`t-leave-card status-${l.status.toLowerCase()}`}>
                  <div className="t-leave-l-id">
                    <span className="t-leave-name">{l.name}</span>
                    <span className="t-leave-roll">{l.username}</span>
                  </div>
                  <div className="t-leave-body">
                    <div className="t-leave-range">📅 {l.start_date} to {l.end_date}</div>
                    <p className="t-leave-reason">"{l.reason}"</p>
                  </div>
                  <div className="t-leave-actions">
                    {l.status === 'Pending' ? (
                      <>
                        <button className="t-leave-btn approve" onClick={() => handleLeaveAction(l.id, 'Approved')}>Approve</button>
                        <button className="t-leave-btn reject" onClick={() => handleLeaveAction(l.id, 'Rejected')}>Reject</button>
                      </>
                    ) : (
                      <span className={`t-leave-final-status ${l.status.toLowerCase()}`}>{l.status}</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CLASSROOM TAB */}
      {activeTab === "classroom" && (
        <div className="classroom-tab">
          <div className="upload-form">
            <h3 className="upload-form-title">📝 Post New Material</h3>
            <input className="upload-input" placeholder="Title (e.g. React Notes - Unit 1)" value={matTitle} onChange={(e) => setMatTitle(e.target.value)} />
            <textarea className="upload-textarea" placeholder="Description (Optional)" value={matDesc} onChange={(e) => setMatDesc(e.target.value)} />
            <input className="upload-input" placeholder="Link URL (e.g. https://drive.google.com/...)" value={matLink} onChange={(e) => setMatLink(e.target.value)} />
            <div className="file-upload-row">
              <span className="upload-label">Or Upload File:</span>
              <input id="file-upload" type="file" className="file-upload-input" onChange={(e) => setMatFile(e.target.files[0])} />
            </div>
            <div className="post-btn-row">
              <button className="post-btn" onClick={postMaterial}>Post to Stream</button>
            </div>
          </div>

          <h3 className="stream-title">📚 Stream: Your Posts</h3>
          {materials.length === 0 && <p className="stream-empty">No materials posted yet.</p>}
          <div className="stream-list">
            {materials.map((m, i) => (
              <div key={i} className="t-material-card">
                <div className="t-material-header">
                  <h4 className="t-material-title">{m.title}</h4>
                  <div className="t-material-meta">
                    <span className="t-material-date">{new Date(m.created_at).toLocaleDateString()}</span>
                    <button className="t-delete-btn" onClick={() => deleteMaterial(m.id)} title="Delete this material">✕</button>
                  </div>
                </div>
                {m.description && <p className="t-material-desc">{m.description}</p>}
                <a
                  href={m.link?.startsWith("http") ? m.link : `http://127.0.0.1:5000/uploads/${m.link}`}
                  target="_blank" rel="noreferrer"
                  className="t-material-link"
                >
                  🔗 Open Attachment / Link
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ASSIGNMENTS TAB */}
      {activeTab === "assignments" && (
        <div className="assignments-tab">
          <div className="upload-form">
            <h3 className="upload-form-title">📝 Create New Assignment</h3>
            <input className="upload-input" placeholder="Title (e.g. DBMS Internal 1)" value={assTitle} onChange={(e) => setAssTitle(e.target.value)} />
            <textarea className="upload-textarea" placeholder="Instructions/Description" value={assDesc} onChange={(e) => setAssDesc(e.target.value)} />
            
            <div className="file-upload-row" style={{display:'flex', alignItems:'center', gap:'10px', marginBottom:'10px'}}>
              <span className="upload-label">Deadline Date:</span>
              <input type="date" className="upload-input" style={{width: 'auto', marginBottom: 0, padding:'6px'}} value={assDate} onChange={(e) => setAssDate(e.target.value)} />
            </div>

            <input className="upload-input" placeholder="Link URL (Optional)" value={assLink} onChange={(e) => setAssLink(e.target.value)} />
            <div className="file-upload-row">
              <span className="upload-label">Attach File (Optional):</span>
              <input type="file" className="file-upload-input" onChange={(e) => setAssFile(e.target.files[0])} />
            </div>
            <div className="post-btn-row">
              <button className="post-btn" onClick={postAssignment}>Post Assignment</button>
            </div>
          </div>

          <h3 className="stream-title">📑 Posted Assignments</h3>
          {assignments.length === 0 && <p className="stream-empty">No assignments created yet.</p>}
          
          <div className="stream-list">
            {assignments.map((a, i) => (
              <div key={i} className="t-material-card">
                <div className="t-material-header">
                  <h4 className="t-material-title">{a.title}</h4>
                  <div className="t-material-meta">
                    <span className="t-material-date" style={{color: '#f59e0b', fontWeight:'bold'}}>Due: {a.deadline}</span>
                    <button className="t-delete-btn" onClick={() => deleteAssignment(a.id)} title="Delete Assignment">✕</button>
                  </div>
                </div>
                {a.description && <p className="t-material-desc">{a.description}</p>}
                
                <button className="post-btn" style={{marginTop: '10px'}} onClick={() => viewSubmissions(a)}>
                  View Submissions
                </button>
              </div>
            ))}
          </div>

          {/* SUBMISSIONS MODAL / PANEL */}
          {viewedSubmissions && (
            <div className="upload-form" style={{marginTop:'30px', border:'2px solid #38bdf8'}}>
               <h3 className="upload-form-title">📥 Submissions for: {viewedSubmissions.title}</h3>
               <button className="logout-text-btn" style={{marginBottom: "15px", background:'transparent', border:'none', color:'#ef4444', cursor:'pointer'}} onClick={() => setViewedSubmissions(null)}>Close panel</button>
               
               {viewedSubmissions.list.length === 0 ? (
                 <p className="stream-empty">No students have submitted yet.</p>
               ) : (
                 <div className="timetable-editor-wrapper">
                 <table className="timetable-editor-table">
                   <thead>
                     <tr>
                       <th>Roll No</th>
                       <th>Student Name</th>
                       <th>Submission</th>
                       <th>Status</th>
                       <th>Grade (Out of 100)</th>
                     </tr>
                   </thead>
                   <tbody>
                     {viewedSubmissions.list.map((sub, idx) => (
                       <tr key={idx}>
                         <td>{sub.rollno}</td>
                         <td>{sub.student_name}</td>
                         <td>
                            <a href={sub.link?.startsWith("http") ? sub.link : `http://127.0.0.1:5000/uploads/${sub.link}`} target="_blank" rel="noreferrer" style={{color:'#38bdf8'}}>
                              View Work
                            </a>
                         </td>
                         <td style={{color: sub.status === 'Graded' ? '#22c55e' : '#f59e0b', fontWeight:'bold'}}>{sub.status}</td>
                         <td>
                           {sub.status === 'Graded' ? (
                             <strong style={{color:'white'}}>{sub.marks} / 100</strong>
                           ) : (
                             <div style={{display:'flex', gap:'5px', justifyContent:'center'}}>
                               <input 
                                 type="number" 
                                 placeholder="Marks..." 
                                 className="upload-input" 
                                 style={{width:'80px', padding:'5px', margin:0}}
                                 value={gradingMarks[sub.id] || ""}
                                 onChange={(e) => setGradingMarks({...gradingMarks, [sub.id]: e.target.value})}
                               />
                               <button className="post-btn" style={{padding:'5px 10px'}} onClick={() => submitGrade(sub.id)}>✓</button>
                             </div>
                           )}
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
                 </div>
               )}
            </div>
          )}
        </div>
      )}

      {/* TIMETABLE TAB */}
      {activeTab === "timetable" && (
        <div className="timetable-tab">
          <h3 className="timetable-editor-title">📅 Edit Weekly Timetable</h3>
          <div className="timetable-editor-wrapper">
            <table className="timetable-editor-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>P1</th><th>P2</th><th>P3</th><th>P4</th><th>P5</th><th>P6</th><th>P7</th>
                </tr>
              </thead>
              <tbody>
                {["Monday","Tuesday","Wednesday","Thursday","Friday"].map((day) => (
                  <tr key={day}>
                    <td className="day-label">{day.substring(0,3)}</td>
                    {[0,1,2,3,4,5,6].map(pIdx => (
                      <td key={pIdx}>
                        <input
                          type="text"
                          value={timetableData[day][pIdx]}
                          onChange={(e) => handleTTChange(day, pIdx, e.target.value)}
                          placeholder="Sub"
                          className="timetable-cell-input"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="save-tt-row">
              <button className="save-tt-btn" onClick={saveTimetable}>Save Timetable ✅</button>
            </div>
          </div>

          {/* WORKING DAYS SETTINGS */}
          <div className="timetable-editor-wrapper" style={{ marginTop: '30px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <h3 className="section-title-alt" style={{ margin: 0, fontSize: '18px' }}>🎯 Target / Completed Working Days</h3>
            <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0 }}>
              Set the number of officially conducted working days for this batch so far. Student percentages will be calculated exactly out of this value (e.g., if set to 60, student percentage will be calculated out of 60 days). Leave it as 0 to let the system auto-calculate based on database dates.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <input
                type="number"
                min="0"
                className="upload-input"
                style={{ width: '150px', marginBottom: 0 }}
                placeholder="E.g., 60"
                value={completedDays}
                onChange={(e) => setCompletedDays(e.target.value)}
              />
              <button className="post-btn" style={{ padding: '10px 20px', borderRadius: '8px' }} onClick={saveBatchSettings}>Update Metric ⚙️</button>
            </div>
          </div>
        </div>
      )}

      {/* GLOBAL DRIVE TAB */}
      {activeTab === "drive" && (
        <div className="classroom-tab animate-fadeln">
          <div className="upload-form">
            <h3 className="upload-form-title">☁️ Publish Global Resource</h3>
            <p style={{fontSize:'12px', color:'#94a3b8', marginTop:'-10px', marginBottom:'20px'}}>Materials published here are visible to ALL students department-wide.</p>
            
            <input className="upload-input" placeholder="Resource Title (e.g. SEM 4 - Official Syllabus)" value={resTitle} onChange={(e) => setResTitle(e.target.value)} />
            <textarea className="upload-textarea" placeholder="Brief description of this resource" value={resDesc} onChange={(e) => setResDesc(e.target.value)} />
            
            <div className="file-upload-row" style={{display:'flex', alignItems:'center', gap:'10px', marginBottom:'15px'}}>
              <span className="upload-label">Category:</span>
              <select className="upload-input" style={{width: 'auto', marginBottom: 0, padding:'8px'}} value={resCat} onChange={(e) => setResCat(e.target.value)}>
                 <option value="Syllabus">Syllabus</option>
                 <option value="Exam">Exam Schedule</option>
                 <option value="Common">Common Resource</option>
              </select>
            </div>

            <input className="upload-input" placeholder="External Link URL (Optional)" value={resLink} onChange={(e) => setResLink(e.target.value)} />
            
            <div className="file-upload-row">
              <span className="upload-label">Or Upload File:</span>
              <input type="file" className="file-upload-input" onChange={(e) => setResFile(e.target.files[0])} />
            </div>

            <div className="post-btn-row">
              <button className="post-btn" onClick={postGlobalResource}>Publish to Library</button>
            </div>
          </div>

          <h3 className="stream-title">📂 Shared Library: Global Drive</h3>
          {globalResources.length === 0 && <p className="stream-empty">No global resources shared yet.</p>}
          
          <div className="resources-grid-zenith">
            {globalResources.map(r => (
              <div key={r.id} className="resource-item-glass">
                 <div className="res-icon-box">
                    {r.category === 'Exam' ? '📑' : r.category === 'Syllabus' ? '📖' : '📁'}
                 </div>
                 <div className="res-info-main">
                    <h4 className="res-title-text">{r.title}</h4>
                    <p className="res-desc-text">{r.description}</p>
                    <div className="res-meta-row">
                       <span className="res-cat-tag">{r.category}</span>
                       <span className="res-author">By: {r.uploaded_by}</span>
                    </div>
                 </div>
                 <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
                   <a 
                    href={r.link.startsWith("http") ? r.link : `http://127.0.0.1:5000/uploads/${r.link}`}
                    target="_blank" rel="noreferrer"
                    className="res-download-btn"
                   >
                     View
                   </a>
                   <button className="t-delete-btn" style={{alignSelf:'center'}} onClick={() => deleteGlobalResource(r.id)}>✕</button>
                 </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MESSAGES TAB */}
      {activeTab === "messages" && (
        <div className="classroom-tab animate-fadeln" style={{flex: 1, display: 'flex', flexDirection: 'column', height: '65vh'}}>
          <div className="upload-form" style={{flex: 1, display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden', borderStyle: 'solid'}}>
            <h3 className="upload-form-title" style={{padding: '20px', borderBottom: '1px solid var(--border-color)', margin: 0}}>📩 Admin Support Chat</h3>
            
            <div className="chat-messages" style={{flex: 1, padding: '20px'}}>
              {messages.length === 0 && <p className="chat-empty">No messages with Admin yet.</p>}
              {messages.map((m, i) => (
                <div key={i} className={`chat-bubble ${m.sender_id === user.username ? "sent" : "received"}`}>
                  <div className="msg-meta" style={{fontSize: '10px', color: '#94a3b8', marginBottom: '4px', display: 'flex', justifyContent: 'space-between'}}>
                    <span>{m.sender_id === "admin" ? "🛡️ Official Support" : "You"}</span>
                    <span>{formatMessageTime(m.created_at)}</span>
                  </div>
                  <div className="msg-text">{m.message}</div>
                </div>
              ))}
            </div>

            <div className="chat-input-row" style={{padding: '20px', background: 'rgba(0,0,0,0.2)'}}>
              <input
                className="chat-input"
                style={{flex: 1}}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Type your query for Admin..."
              />
              <button className="chat-send-btn" style={{borderRadius: '8px'}} onClick={sendMessage}>Send Message</button>
            </div>
          </div>
          <p className="admin-help-text">Real-time chat with college administration for queries and support.</p>
        </div>
      )}

        </div>
      </div>
    </div>
  );
}
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import * as faceapi from "face-api.js";
import "./Student.css";
import NotificationCenter from "../components/NotificationCenter";
import AnalyticsChart from "../components/AnalyticsChart";

export default function Student({ user, onLogout, onProfile })  {

  const getCurrentPeriod = () => {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    if (mins >= 525 && mins <= 575) return 1;
    if (mins >= 576 && mins <= 625) return 2;
    if (mins >= 645 && mins <= 695) return 3;
    if (mins >= 695 && mins <= 745) return 4;
    if (mins >= 810 && mins <= 855) return 5;
    if (mins >= 855 && mins <= 905) return 6;
    if (mins >= 870 && mins <= 975) return 7;
    return null;
  };

  const [currentUser, setCurrentUser] = useState(user || null);
  const [period, setPeriod] = useState(getCurrentPeriod());
  const [loc, setLoc] = useState("");
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [isMarking, setIsMarking] = useState(false);
  const [cameraStatus, setCameraStatus] = useState("⏳ Camera starting...");

  const [time, setTime] = useState(new Date());
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [percentage, setPercentage] = useState(null);

  const [activeTab, setActiveTab] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [dbTimetable, setDbTimetable] = useState({
    "Monday":    ["-","-","-","-","-","-","-"],
    "Tuesday":   ["-","-","-","-","-","-","-"],
    "Wednesday": ["-","-","-","-","-","-","-"],
    "Thursday":  ["-","-","-","-","-","-","-"],
    "Friday":    ["-","-","-","-","-","-","-"]
  });

  /* ===== NEW FEATURE STATES ===== */
  const [leaveReason, setLeaveReason] = useState("");
  const [leaveStart, setLeaveStart] = useState("");
  const [leaveEnd, setLeaveEnd] = useState("");
  const [myLeaves, setMyLeaves] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [globalResources, setGlobalResources] = useState([]);

  useEffect(() => {
    if (activeTab === "classroom" && currentUser?.batch) {
      axios.get(`http://127.0.0.1:5000/student/materials/${currentUser.batch}`)
        .then(res => setMaterials(res.data))
        .catch(e => console.log(e));
    }
    if (activeTab === "timetable" && currentUser?.batch) {
      axios.get(`http://127.0.0.1:5000/timetable/${currentUser.batch}`)
        .then(res => {
          if (res.data.length > 0) {
            let newTT = { ...dbTimetable };
            res.data.forEach(row => {
              newTT[row.day] = [row.p1, row.p2, row.p3, row.p4, row.p5, row.p6, row.p7];
            });
            setDbTimetable(newTT);
          }
        })
        .catch(e => console.log(e));
    }
  }, [activeTab, currentUser]);

  /* ===== ASSIGNMENTS STATES ===== */
  const [assignments, setAssignments] = useState([]);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [subLink, setSubLink] = useState({});
  const [subFile, setSubFile] = useState({});

  useEffect(() => {
    if (activeTab === "assignments" && currentUser?.batch) {
      axios.get(`http://127.0.0.1:5000/student/assignments/${currentUser.batch}`)
        .then(res => setAssignments(res.data))
        .catch(e => console.log(e));
        
      axios.get(`http://127.0.0.1:5000/student/submissions/${currentUser.username}`)
        .then(res => setMySubmissions(res.data))
        .catch(e => console.log(e));
    }
  }, [activeTab, currentUser]);

  const submitAssignment = async (assignId) => {
    const link = subLink[assignId] || "";
    const file = subFile[assignId] || null;
    
    if (!link && !file) return alert("Provide a URL or File to submit! ❌");
    
    try {
      const formData = new FormData();
      formData.append("assignment_id", assignId);
      formData.append("rollno", currentUser.username);
      formData.append("student_name", currentUser.name);
      if (link) formData.append("link_url", link);
      if (file) formData.append("file", file);

      await axios.post("http://127.0.0.1:5000/student/submissions", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      alert("Submitted Successfully! ✅");
      
      const res = await axios.get(`http://127.0.0.1:5000/student/submissions/${currentUser.username}`);
      setMySubmissions(res.data);
    } catch(e) {
      alert("Submission failed ❌");
    }
  };

  useEffect(() => {
    const clockTimer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(clockTimer);
  }, []);

  const getGreeting = () => {
    const hrs = time.getHours();
    if (hrs < 12) return "Good Morning 🌅";
    if (hrs < 17) return "Good Afternoon ☀️";
    return "Good Evening 🌙";
  };

  useEffect(() => {
    const timer = setInterval(() => setPeriod(getCurrentPeriod()), 30000);
    return () => clearInterval(timer);
  }, []);

  const videoRef = useRef();

  useEffect(() => {
    if (!currentUser) {
      const saved = localStorage.getItem("user");
      if (saved) setCurrentUser(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    if (currentUser?.username) {
      axios.get(`http://127.0.0.1:5000/student/history/${currentUser.username}`)
        .then(res => setHistory(res.data))
        .catch(err => console.log("History error", err));
      axios.get(`http://127.0.0.1:5000/attendance-percentage/${currentUser.username}`)
        .then(res => setPercentage(res.data.percentage))
        .catch(err => console.log("Percentage error", err));
    }
  }, [currentUser]);

  useEffect(() => {
    if (activeTab === "leave" && currentUser?.username) {
      axios.get(`http://127.0.0.1:5000/leave/student/${currentUser.username}`)
        .then(res => setMyLeaves(res.data))
        .catch(e => console.log(e));
    }
    if (activeTab === "calendar") {
      axios.get("http://127.0.0.1:5000/calendar")
        .then(res => setCalendarEvents(res.data))
        .catch(e => console.log(e));
    }
    if (activeTab === "resources") {
      axios.get("http://127.0.0.1:5000/resources/global")
        .then(res => setGlobalResources(res.data))
        .catch(e => console.log(e));
    }
  }, [activeTab, currentUser]);

  const applyLeave = async () => {
    if (!leaveStart || !leaveEnd || !leaveReason) return alert("Fill all leave details! ❌");
    try {
      await axios.post("http://127.0.0.1:5000/leave/apply", {
        username: currentUser.username,
        name: currentUser.name,
        batch: currentUser.batch,
        start_date: leaveStart,
        end_date: leaveEnd,
        reason: leaveReason
      });
      alert("Leave Applied! ✅");
      setLeaveReason(""); setLeaveStart(""); setLeaveEnd("");
      // Refresh list
      const res = await axios.get(`http://127.0.0.1:5000/leave/student/${currentUser.username}`);
      setMyLeaves(res.data);
    } catch(e) { alert("Apply failed ❌"); }
  };

  /* ===== Load GPS + Face Models + Camera (ALL PARALLEL) ===== */

  useEffect(() => {

    // 1. GPS
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setLoc(`${lat}, ${lon}`);
        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1&extratags=1`;
          const res = await fetch(url, { headers: { "Accept-Language": "en" } });
          const data = await res.json();
          if (data && data.display_name) {
            let finalName = data.display_name;
            if (data.address && data.address.postcode && !finalName.includes(data.address.postcode)) {
               finalName += ` (Pincode: ${data.address.postcode})`;
            }
            setLoc(finalName);
          }
        } catch(e) { console.log("Geocode Error", e); }
      },
      () => alert("Location Permission Denied ❌"),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    // 2. Camera — start immediately
    navigator.mediaDevices
      .getUserMedia({ video: { width: 640, height: 480 } })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            setCameraReady(true);
            setCameraStatus("🟢 Camera Ready");
          };
        }
      })
      .catch(() => {
        setCameraStatus("🔴 Camera Permission Denied");
        alert("Camera Permission Denied ❌");
      });

    // 3. Face Models — parallel with camera
    const loadModels = async () => {
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
        await faceapi.nets.faceLandmark68Net.loadFromUri("/models");
        await faceapi.nets.faceRecognitionNet.loadFromUri("/models");
        console.log("Models Loaded ✅");
        setModelsLoaded(true);
      } catch(e) {
        console.log("Model Load Error", e);
      }
    };
    loadModels();

  }, []);

  const getTimelineDate = (dateStr) => {
    if (!dateStr) return { day: "--", month: "---" };
    const d = new Date(dateStr);
    return {
      day: d.getDate().toString().padStart(2, '0'),
      month: d.toLocaleString('default', { month: 'short' })
    };
  };

  /* ===== Mark Attendance ===== */

  const mark = async () => {
    if (!period) { alert("No Active Period Running ❌"); return; }
    if (!cameraReady) { alert("Camera Not Ready ❌"); return; }
    if (!modelsLoaded) { alert("Models Still Loading ❗"); return; }

    setIsMarking(true);
    try {
      const detection = await faceapi
        .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 224 }))
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        alert("Face Not Detected ❌ Proper Light Use");
        setIsMarking(false);
        return;
      }

      const descriptor = Array.from(detection.descriptor);
      const res = await axios.post("http://127.0.0.1:5000/student/mark", {
        rollno: currentUser?.username,
        period,
        location: loc,
        faceDescriptor: descriptor,
      });
      alert(res.data);
    } catch (err) {
      alert("Face Not Matching ❌ or Student Blocked");
      console.log(err);
    } finally {
      setIsMarking(false);
    }
  };

  /* ===== UI ===== */

  return (
    <div className="app-layout">
      
      {/* APP BAR */}
      <div className="app-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button className="hamburger-btn" onClick={() => setSidebarOpen(true)}>☰</button>
          <h2 className="app-bar-title">Student Portal</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <NotificationCenter user_id={currentUser?.username} />
          <div 
            onClick={onProfile}
            style={{
              width: "36px", height: "36px", borderRadius: "50%",
              backgroundColor: "#3b82f6", color: "white",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", fontWeight: "bold", fontSize: "16px",
              boxShadow: "0px 2px 5px rgba(0,0,0,0.2)"
            }}
            title="View Profile"
          >
            {user?.name ? user.name.charAt(0).toUpperCase() : "S"}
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
          <button className={`sidebar-nav-btn ${activeTab === "dashboard" ? "active" : ""}`} onClick={() => { setActiveTab("dashboard"); setSidebarOpen(false); }}>🏠 Dashboard</button>
          <button className={`sidebar-nav-btn ${activeTab === "timetable" ? "active" : ""}`} onClick={() => { setActiveTab("timetable"); setSidebarOpen(false); }}>📅 TimeTable</button>
          <button className={`sidebar-nav-btn ${activeTab === "classroom" ? "active" : ""}`} onClick={() => { setActiveTab("classroom"); setSidebarOpen(false); }}>📚 Classroom</button>
          <button className={`sidebar-nav-btn ${activeTab === "assignments" ? "active" : ""}`} onClick={() => { setActiveTab("assignments"); setSidebarOpen(false); }}>📝 Tasks</button>
          <button className={`sidebar-nav-btn ${activeTab === "leave" ? "active" : ""}`} onClick={() => { setActiveTab("leave"); setSidebarOpen(false); }}>🩹 Leave/OD</button>
          <button className={`sidebar-nav-btn ${activeTab === "calendar" ? "active" : ""}`} onClick={() => { setActiveTab("calendar"); setSidebarOpen(false); }}>📆 Calendar</button>
          <button className={`sidebar-nav-btn ${activeTab === "resources" ? "active" : ""}`} onClick={() => { setActiveTab("resources"); setSidebarOpen(false); }}>☁️ Files</button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="main-content">
        <div className="student-container" style={{ margin: "2vh auto" }}>

      {/* DASHBOARD TAB */}
      {activeTab === "dashboard" && (
        <div className="dashboard-grid-zenith">
          
          <div className="dash-hero-card glass-effect">
            <h3 className="greeting-text">{getGreeting()}, {currentUser?.name}!</h3>
            <div className="clock-text">🕒 {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
            
            <div className="attendance-banner">
              <AnalyticsChart 
                percent={percentage || 0} 
                title="Overall Attendance" 
                subtitle={`${percentage || 0}% Compliance`}
                color={percentage >= 75 ? "#10b981" : percentage >= 60 ? "#f59e0b" : "#ef4444"}
              />
              
              <div className="quick-stats-vertical">
                <div className="mini-stat-card">
                  <span className="stat-label">Current Period</span>
                  <span className="stat-value highlight">{period || "OFF"}</span>
                </div>
                <div className="mini-stat-card">
                  <span className="stat-label">System Status</span>
                  <span className="stat-value success">Active</span>
                </div>
              </div>
            </div>
          </div>

          <div className="attendance-v-box glass-effect">
            <h3 className="section-title-alt">Mark Your Attendance</h3>
            <div className="camera-wrapper-zenith">
               <video ref={videoRef} autoPlay muted playsInline className="camera-video-v2" />
               <div className={`camera-overlay-status ${cameraReady ? "ready" : "loading"}`}>
                 {cameraStatus} {modelsLoaded ? "| 🧠 Models OK" : "| 🧠 Loading..."}
               </div>
            </div>

            <div className="coord-info">
               <span className="coord-label">GPS Location</span>
               <span className="coord-value">{loc || "Pinpointing..."}</span>
            </div>

            <button className="mark-btn-zenith" onClick={mark} disabled={isMarking || !period}>
              {isMarking ? "Processing Biometrics..." : "Confirm Presence ✋"}
            </button>
            <p className="mark-help">* Face recognition required for authentication.</p>
          </div>

          <div className="history-v-box glass-effect">
            <div className="box-header-row">
               <h3 className="section-title-alt">📍 Attendance Timeline</h3>
               <button className="text-action-link" onClick={() => setShowHistory(!showHistory)}>
                 {showHistory ? "Detailed Log" : "Recent"}
               </button>
            </div>
            
            <div className="timeline-container">
              {history.length === 0 ? (
                <div className="empty-state">No attendance logs found.</div>
              ) : (
                <div className="timeline-list">
                  {history.slice(0, 7).map((h, i) => (
                    <div key={i} className="timeline-item">
                      <div className="timeline-marker">
                        <div className="marker-dot"></div>
                        {i < 6 && <div className="marker-line"></div>}
                      </div>
                      <div className="timeline-content-card">
                        <div className="t-date-box">
                          <span className="t-day">{getTimelineDate(h.date).day}</span>
                          <span className="t-month">{getTimelineDate(h.date).month}</span>
                        </div>
                        <div className="t-info">
                          <div className="t-header">
                            <span className="t-period">Period {h.period}</span>
                            <span className="t-status-tag">Verified ✅</span>
                          </div>
                          <div style={{display: 'flex', flexDirection: 'column', gap: '3px', marginTop: '3px'}}>
                            <span className="t-time">🕒 {h.time.split(', ')[1] || h.time}</span>
                            {h.location && <span className="t-loc" style={{fontSize: '11.5px', color: '#94a3b8', lineHeight: '1.2'}}>📍 {h.location}</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LEAVE TAB */}
      {activeTab === "leave" && (
        <div className="leave-tab-layout">
          <div className="leave-form-box glass-effect">
            <h3 className="section-title-alt">Apply for Leave / OD</h3>
            <div className="form-grid-2col">
              <div className="form-group">
                <label>Start Date</label>
                <input type="date" value={leaveStart} onChange={(e)=>setLeaveStart(e.target.value)} />
              </div>
              <div className="form-group">
                <label>End Date</label>
                <input type="date" value={leaveEnd} onChange={(e)=>setLeaveEnd(e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label>Reason / Purpose</label>
              <textarea 
                placeholder="Briefly explain the reason for leave or OD..." 
                value={leaveReason} 
                onChange={(e)=>setLeaveReason(e.target.value)}
              />
            </div>
            <button className="apply-leave-btn" onClick={applyLeave}>Submit Application</button>
          </div>

          <div className="leave-history-box glass-effect">
            <h3 className="section-title-alt">Application Status</h3>
            {myLeaves.length === 0 ? (
              <p className="empty-state">You haven't applied for any leave yet.</p>
            ) : (
              <div className="leave-list">
                {myLeaves.map(l => (
                  <div key={l.id} className={`leave-item-card status-${l.status.toLowerCase()}`}>
                    <div className="leave-c-header">
                      <span className="leave-c-range">{l.start_date} to {l.end_date}</span>
                      <span className={`leave-status-badge ${l.status.toLowerCase()}`}>{l.status}</span>
                    </div>
                    <p className="leave-c-reason">{l.reason}</p>
                    <span className="leave-c-applied">Applied on {new Date(l.created_at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CALENDAR TAB */}
      {activeTab === "calendar" && (
        <div className="calendar-tab-layout">
          <h3 className="section-title-alt">Academic Calendar & Events</h3>
          <div className="calendar-event-grid">
            {calendarEvents.length === 0 ? (
              <div className="empty-state">No scheduled events or holidays found.</div>
            ) : (
              calendarEvents.map(ev => (
                <div key={ev.id} className={`event-card-zenith type-${ev.type}`}>
                  <div className="event-date-pill">
                    {new Date(ev.date).toLocaleDateString('default', { day: '2-digit', month: 'short' })}
                  </div>
                  <div className="event-details">
                    <h4 className="event-title">{ev.title}</h4>
                    <p className="event-desc">{ev.description}</p>
                    <span className="event-type-label">{ev.type.toUpperCase()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* RESOURCES TAB */}
      {activeTab === "resources" && (
        <div className="resources-tab-layout">
          <div className="resources-header-row">
            <h3 className="section-title-alt">Global LMS Drive</h3>
            <span className="res-count-badge">{globalResources.length} Resources</span>
          </div>
          
          <div className="resources-grid-zenith">
            {globalResources.length === 0 ? (
              <p className="empty-state">The global drive is currently empty.</p>
            ) : (
              globalResources.map(r => (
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
                   <a 
                    href={r.link.startsWith("http") ? r.link : `http://127.0.0.1:5000/uploads/${r.link}`}
                    target="_blank" rel="noreferrer"
                    className="res-download-btn"
                   >
                     Open
                   </a>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TIMETABLE TAB */}
      {activeTab === "timetable" && (
        <div className="timetable-section">
          <h3 className="timetable-heading">Weekly Time Table</h3>
          <table className="timetable-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>P1</th><th>P2</th><th>P3</th><th>P4</th><th>P5</th><th>P6</th><th>P7</th>
              </tr>
            </thead>
            <tbody>
              {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day, dIdx) => {
                const isToday = new Date().getDay() === dIdx + 1;
                return (
                  <tr key={day}>
                    <td className={`day-col ${isToday ? "today" : ""}`}>{day.substring(0, 3)}</td>
                    {[1,2,3,4,5,6,7].map(p => {
                      const isCurrentPeriod = isToday && period === p;
                      return (
                        <td key={p} className={isCurrentPeriod ? "current-period" : ""}>
                          {dbTimetable[day][p-1] || "-"}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="timetable-note">* The green cell represents the current ongoing period.</p>
        </div>
      )}

      {/* CLASSROOM TAB */}
      {activeTab === "classroom" && (
        <div className="classroom-section">
          <h3 className="classroom-heading">📚 Classroom Stream</h3>
          {materials.length === 0 && <p className="classroom-empty">No study materials posted yet.</p>}
          <div className="classroom-stream">
            {materials.map((m, i) => (
              <div key={i} className="s-material-card">
                <div className="s-material-header">
                  <h4 className="s-material-title">{m.title}</h4>
                  <span className="s-material-date">{new Date(m.created_at).toLocaleDateString()}</span>
                </div>
                <div className="s-material-teacher">Posted by: {m.teacher_name}</div>
                {m.description && <p className="s-material-desc">{m.description}</p>}
                <a
                  href={m.link?.startsWith("http") ? m.link : `http://127.0.0.1:5000/uploads/${m.link}`}
                  target="_blank" rel="noreferrer"
                  className="s-material-link"
                >
                  🔗 View Attachment / Link
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ASSIGNMENTS TAB */}
      {activeTab === "assignments" && (
        <div className="classroom-section">
          <h3 className="classroom-heading">📝 Pending & Graded Tasks</h3>
          {assignments.length === 0 && <p className="classroom-empty">No assignments available.</p>}
          <div className="classroom-stream">
            {assignments.map((a, i) => {
               const mySub = mySubmissions.find(s => s.assignment_id === a.id);
               
               return (
                 <div key={i} className="s-material-card" style={{borderLeftColor: mySub ? (mySub.status==="Graded"?"#22c55e":"#f59e0b") : "#ef4444"}}>
                   <div className="s-material-header">
                     <h4 className="s-material-title">{a.title}</h4>
                     <span className="s-material-date" style={{color:"#ef4444", fontWeight:"bold"}}>Due: {a.deadline}</span>
                   </div>
                   <div className="s-material-teacher">From: {a.teacher_name}</div>
                   {a.description && <p className="s-material-desc">{a.description}</p>}
                   {a.link && (
                     <a href={a.link?.startsWith("http") ? a.link : `http://127.0.0.1:5000/uploads/${a.link}`} target="_blank" rel="noreferrer" className="s-material-link" style={{marginBottom:'15px'}}>
                        🔗 Reference Material
                     </a>
                   )}
                   
                   <hr style={{borderColor: '#334155', margin: '15px 0'}} />
                   
                   {mySub ? (
                     <div style={{background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '8px'}}>
                       <h4 style={{margin:'0 0 10px 0', color: mySub.status === "Graded" ? "#22c55e" : "#f59e0b"}}>
                          Status: {mySub.status}
                       </h4>
                       {mySub.status === "Graded" && (
                         <div style={{fontSize:'18px', fontWeight:'bold', color:'white'}}>
                            Score: <span style={{color:'#38bdf8'}}>{mySub.marks} / 100</span>
                         </div>
                       )}
                       <p style={{fontSize:'12px', color:'#94a3b8', margin:'10px 0 0 0'}}>Submitted on: {new Date(mySub.submitted_at).toLocaleString()}</p>
                     </div>
                   ) : (
                     <div>
                       <h5 style={{color:'#cbd5e1', margin:'0 0 10px 0'}}>Submit Your Work:</h5>
                       <input 
                         type="text" 
                         style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #475569', background: '#0f172a', color: 'white', marginBottom: '10px'}} 
                         placeholder="Paste PDF/Doc Link..."
                         value={subLink[a.id] || ""}
                         onChange={(e) => setSubLink({...subLink, [a.id]: e.target.value})}
                       /> 
                       <span style={{color:'#94a3b8', fontSize:'12px', display:'block', margin:'5px 0'}}>OR</span>
                       <input 
                         type="file" 
                         style={{background: '#334155', padding: '5px', borderRadius: '5px', color: 'white'}}
                         onChange={(e) => setSubFile({...subFile, [a.id]: e.target.files[0]})}
                       />
                       <br/>
                       <button style={{marginTop:'15px', background: '#22c55e', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer'}} onClick={() => submitAssignment(a.id)}>
                         Submit Assignment 📤
                       </button>
                     </div>
                   )}
                   
                 </div>
               );
            })}
          </div>
        </div>
      )}

        </div>
      </div>
    </div>
  );
}
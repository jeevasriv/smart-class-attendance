import { useState, useEffect, useRef } from "react";
import axios from "axios";
import * as faceapi from "face-api.js";
import "./Admin.css";
import NotificationCenter from "../components/NotificationCenter";

export default function Admin({ user, onLogout }) {

  const videoRef = useRef()

  /* PAGE CONTROL */

  const [page, setPage] = useState("register")
  const [sidebarOpen, setSidebarOpen] = useState(false)

  /* INBOX STATES */
  const [inboxTeachers, setInboxTeachers] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [replyMessage, setReplyMessage] = useState("");

  const fetchInbox = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:5000/admin/messaged-teachers");
      setInboxTeachers(res.data);
    } catch(e) {}
  };

  const fetchChat = async (teacherUsername) => {
    try {
      const res = await axios.get(`http://127.0.0.1:5000/message/history/admin/${teacherUsername}`);
      setChatMessages(res.data);
    } catch(e) {}
  };

  const sendReply = async () => {
    if (!replyMessage || !selectedChat) return;
    try {
      await axios.post("http://127.0.0.1:5000/message/send", {
        sender_id: "admin",
        receiver_id: selectedChat,
        message: replyMessage
      });
      setReplyMessage("");
      fetchChat(selectedChat);
    } catch(e) {}
  };

  useEffect(() => {
    let interval;
    if (page === "inbox") {
      fetchInbox();
      interval = setInterval(() => {
        fetchInbox();
        if (selectedChat) fetchChat(selectedChat);
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [page, selectedChat]);

  /* FORM STATES */

  const [name, setName] = useState("")
  const [role, setRole] = useState("student")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [batch, setBatch] = useState("")
  const [email, setEmail] = useState("")
  const [course, setCourse] = useState("")
  const [faceDescriptor, setFaceDescriptor] = useState(null)
  const [blockedUsers, setBlockedUsers] = useState([])

  const [modelsLoaded, setModelsLoaded] = useState(false)

  const [message, setMessage] = useState("")

  // Removed message state since user wants native alerts

  /* LOAD MODELS */

  useEffect(() => {

    const loadModels = async () => {

      await faceapi.nets.tinyFaceDetector.loadFromUri("/models")
      await faceapi.nets.faceLandmark68Net.loadFromUri("/models")
      await faceapi.nets.faceRecognitionNet.loadFromUri("/models")

      console.log("Models Loaded ✅")

      setModelsLoaded(true)

    }

    loadModels()

  }, [])

  /* START CAMERA */

  const startVideo = async () => {

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      videoRef.current.srcObject = stream
    } catch (err) {
      alert("Camera Error: Permission Denied or Camera in Use ❌")
      console.log(err)
    }

  }

  /* CAPTURE FACE */

  const captureFace = async () => {

    if (!modelsLoaded) {
      alert("Models not loaded yet ❌")
      return
    }

    const detection = await faceapi
      .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor()

    if (!detection) {
      alert("No Face Detected ❌")
      return
    }

    const descriptor = Array.from(detection.descriptor)

    console.log("Face Length:", descriptor.length)

    setFaceDescriptor(descriptor)

    alert("Face Captured ✅")

  }

  /* REGISTER USER */

  const register = async () => {

    if (!name || !username || !password || !batch) {
      alert("Fill All Fields ❌")
      return
    }

    if (role === "student" && !faceDescriptor) {
      alert("Capture Student Face ❌")
      return
    }


    try {

      const res = await axios.post("http://127.0.0.1:5000/admin/register", {

        name,
        role,
        username,
        password,
        faceDescriptor: role === "student" ? faceDescriptor : null,
        batch,
        email,
        course

      })

      alert(res.data)

      /* CLEAR FORM AFTER SUCCESS */

      if (res.data.includes("Registered") || res.data.includes("Success")) {
        setName("")
        setUsername("")
        setPassword("")
        setFaceDescriptor(null)
        setBatch("")
        setEmail("")
        setCourse("")
      }

    } catch (err) {

      console.log(err)
      alert("Register Failed ❌ (Network or Server Error)")

    }

  }

  /* LOAD BLOCKED USERS */

  const loadBlocked = async () => {

    const res = await axios.get("http://127.0.0.1:5000/admin/blocked")

    setBlockedUsers(res.data)

  }

  /* UNBLOCK USER */

  const unblockUser = async (id) => {

    await axios.post(`http://127.0.0.1:5000/admin/unblock/${id}`)

    alert("User Unblocked ✅")
    loadBlocked()
  }

  /* CALENDAR EVENTS */
  const [evTitle, setEvTitle] = useState("");
  const [evDesc, setEvDesc] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evType, setEvType] = useState("holiday");

  const postEvent = async () => {
    if (!evTitle || !evDate) return alert("Title and Date required! ❌");
    try {
      await axios.post("http://127.0.0.1:5000/calendar", {
        title: evTitle,
        description: evDesc,
        date: evDate,
        type: evType
      });
      alert("Event Scheduled! 📅");
      setEvTitle(""); setEvDesc(""); setEvDate("");
    } catch(e) { alert("Failed to schedule ❌"); }
  };

  /* DATE FORMATTER (WhatsApp Style) */
  const formatMessageTime = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    const now = new Date();
    const diff = now - d;
    const isToday = now.toDateString() === d.toDateString();
    
    if (isToday) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    // Yesterday
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    if (yesterday.toDateString() === d.toDateString()) return "Yesterday";

    // Older
    return d.toLocaleDateString([], { day: '2-digit', month: 'short' });
  };

  /* UI */

  return (
    <div className="app-layout">
      {/* APP BAR */}
      <div className="app-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button className="hamburger-btn" onClick={() => setSidebarOpen(true)}>☰</button>
          <h2 className="app-bar-title">🛡️ Admin Control</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <NotificationCenter user_id="admin" />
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
          <button className={`sidebar-nav-btn ${page === "register" ? "active" : ""}`} onClick={() => { setPage("register"); setSidebarOpen(false); }}>📝 Registration</button>
          <button className={`sidebar-nav-btn ${page === "report" ? "active" : ""}`} onClick={() => { setPage("report"); loadBlocked(); setSidebarOpen(false); }}>⚠️ Report</button>
          <button className={`sidebar-nav-btn ${page === "inbox" ? "active" : ""}`} onClick={() => { setPage("inbox"); setSidebarOpen(false); }}>📩 Inbox</button>
          <button className={`sidebar-nav-btn ${page === "calendar" ? "active" : ""}`} onClick={() => { setPage("calendar"); setSidebarOpen(false); }}>📆 Calendar</button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="main-content">
        <div className="admin-container" style={{ margin: "2vh auto", width: "100%", maxWidth: "800px" }}>

      {/* REGISTRATION PAGE */}

      {page === "register" && (

        <div className="form-box">

          <h3>User Registration</h3>

          <input
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <br /><br />

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >

            <option value="student">Student</option>
            <option value="teacher">Teacher</option>

          </select>

          <br /><br />

          <input
            placeholder="Roll number"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />

          <br /><br />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <br /><br />

          {/* BATCH INPUT */}

          <input
            placeholder="Batch (e.g. 24bsr, 24bcr etc.)"
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
          />

          <br /><br />

          {/* EMAIL INPUT */}

          <input
            type="email"
            placeholder="Email ID (e.g. student@gmail.com)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <br /><br />

          {/* COURSE DROPDOWN */}

          <select
            value={course}
            onChange={(e) => setCourse(e.target.value)}
          >
            <option value="">-- Select Course --</option>
            <option value="B.Sc (Software Systems)">B.Sc (Software Systems)</option>
            <option value="B.Sc (Computer Science)">B.Sc (Computer Science)</option>
            <option value="B.Sc (Information Technology)">B.Sc (Information Technology)</option>
            <option value="BCA">BCA</option>
            <option value="MCA">MCA</option>
            <option value="M.Sc (Computer Science)">M.Sc (Computer Science)</option>
          </select>

          <br /><br />

          {/* CAMERA ONLY FOR STUDENT */}

          {role === "student" && (

            <div className="camera-box">

              <video
                ref={videoRef}
                autoPlay
                muted
                width="320"
                height="240"
              />

              <br /><br />

              <button onClick={startVideo}>
                Start Camera
              </button>

              <button onClick={captureFace}>
                Capture Face
              </button>

            </div>

          )}

          <br /><br />

          <button className="action-btn" onClick={register}>
            Register
          </button>

        </div>

      )}

      {/* REPORT PAGE */}

      {page === "report" && (

        <div className="form-box report-box">

          <h3>Blocked Students</h3>

          {(!Array.isArray(blockedUsers) || blockedUsers.length === 0) && <p className="empty-msg">No Blocked Users</p>}

          {Array.isArray(blockedUsers) && blockedUsers.map((u) => (

            <div key={u.id} className="user-card">

              <div className="user-info">
                <span className="user-name">{u.name}</span>
                <span className="user-roll">{u.username}</span>
                <span className="blocked-badge">
                  🔴 Blocked
                </span>
              </div>

              <button
                className="unblock-btn"
                onClick={() => unblockUser(u.id)}
              >
                Unblock 🔓
              </button>

            </div>

          ))}

        </div>

      )}

      {/* ===== CALENDAR PAGE ===== */}
      {page === "calendar" && (
        <div className="admin-calendar-section animate-fadeln">
          <h3 className="section-title-alt">Manage Academic Calendar</h3>
          <div className="upload-form">
            <input className="upload-input" placeholder="Event Title (e.g. Second Internal Exam)" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} />
            <textarea className="upload-textarea" placeholder="Event Description/Details" value={evDesc} onChange={(e) => setEvDesc(e.target.value)} />
            <div className="form-row-zenith">
              <input type="date" className="upload-input" value={evDate} onChange={(e) => setEvDate(e.target.value)} />
              <select className="upload-input" value={evType} onChange={(e) => setEvType(e.target.value)}>
                 <option value="holiday">Holiday/Vacation</option>
                 <option value="exam">Exam/Assessment</option>
                 <option value="event">Campus Event</option>
              </select>
            </div>
            <button className="post-btn" onClick={postEvent}>Schedule Event 📅</button>
          </div>
          <p className="admin-help-text">* This will be visible to all students in their Calendar tab.</p>
        </div>
      )}

      {/* ===== INBOX PAGE ===== */}

      {page === "inbox" && (
        <div className="inbox-container">
          
          {/* Left Panel: Teachers */}
          <div className="inbox-sidebar">
            <h3 className="sidebar-title">Teacher Chats</h3>
            {inboxTeachers.length === 0 && <p className="empty-msg">No messages received.</p>}
            {inboxTeachers.map((t, i) => (
              <div 
                key={i} 
                onClick={() => { setSelectedChat(t.username); fetchChat(t.username); }}
                className={`chat-list-item ${selectedChat === t.username ? "active-chat" : ""}`}
                style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px" }}
              >
                <div className="teacher-avatar">
                  {t.name ? t.name.charAt(0).toUpperCase() : "?"}
                </div>
                <div className="chat-item-content">
                  <div className="chat-item-top">
                    <span className="chat-item-name" style={{fontSize: '15px', fontWeight:'700'}}>{t.name}</span>
                    <span className="chat-item-time">{formatMessageTime(t.last_time)}</span>
                  </div>
                  <div className="chat-item-mid">
                    <span className="chat-item-course">{t.course || "General"}</span>
                    <span className="chat-item-batch">{t.batch}</span>
                  </div>
                  <div className="chat-item-snippet">
                    {t.last_msg || "No message snippet"}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Right Panel: Chat History */}
          <div className="chat-main">
            
            <div className="chat-header">
              <span>{selectedChat ? `Chatting with: ${inboxTeachers.find(t=>t.username===selectedChat)?.name}` : "Select a Message"}</span>
            </div>

            <div className="chat-messages-container">
              {!selectedChat && <div className="no-chat-selected">Select a chat on the left to start messaging.</div>}
              {selectedChat && chatMessages.length === 0 && <p className="empty-msg">No messages yet.</p>}
              
              {selectedChat && chatMessages.map((m, i) => (
                <div 
                  key={i} 
                  className={`message-bubble ${m.sender_id === "admin" ? "admin-msg" : "teacher-msg"}`}
                >
                  <div className="msg-text-content">{m.message}</div>
                  <div className="msg-timestamp" style={{fontSize:'9px', opacity:'0.7', textAlign:'right', marginTop:'4px'}}>
                     {formatMessageTime(m.created_at)}
                  </div>
                </div>
              ))}
            </div>

            {selectedChat && (
              <div className="chat-input-area">
                <input 
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendReply()}
                  placeholder="Type your reply..."
                  className="chat-input"
                />
                <button onClick={sendReply} className="reply-btn">Reply</button>
              </div>
            )}
          </div>

        </div>
      )}

        </div>
      </div>
    </div>
  )

}
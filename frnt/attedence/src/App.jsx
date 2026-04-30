import { useState, useEffect } from "react";
import axios from "axios";
import Admin from "./pages/Admin";
import Teacher from "./pages/Teachers";
import Student from "./pages/Student";
import Profile from "./components/Profile";
import "./App.css";

export default function App() {

  const [selectedRole, setSelectedRole] = useState(null);
  const [user, setUser] = useState(null);

  const [rollno, setRollno] = useState("");
  const [password, setPassword] = useState("");

  const [showProfile, setShowProfile] = useState(false);

  /* ===== LOAD USER FROM LOCAL STORAGE ===== */

  useEffect(() => {

    const savedUser = localStorage.getItem("user");

    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      setSelectedRole(parsedUser.role);
    }

  }, []);

  /* ===== LOGIN FUNCTION ===== */

  const login = async () => {

    try {

      const res = await axios.post("http://127.0.0.1:5000/login", {
        identifier: rollno,
        password: password
      });

      if (res.data !== "Invalid Login ❌" && res.data.role === selectedRole) {

        setUser(res.data);

        localStorage.setItem("user", JSON.stringify(res.data));

      } else {

        alert("Invalid Credentials or Wrong Role");

      }

    } catch {

      alert("Server Error");

    }

  };

  /* ===== LOGOUT ===== */

  const logout = () => {

    localStorage.removeItem("user");
    setUser(null);
    setSelectedRole(null);
    setShowProfile(false);

  };

  /* ===== ROLE SELECT PAGE ===== */

  if (!selectedRole) {
    return (
      <>
        {/* PUBLIC NAVBAR */}
        <div className="app-bar" style={{ position: "fixed", top: 0, left: 0, width: "100%", boxSizing: "border-box" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <h2 className="app-bar-title">✨ Zenith Portal</h2>
          </div>
          <div>
            <span style={{ color: "var(--text-muted)", fontSize: "14px", fontWeight: "500" }}>
              Smart Learning Management System
            </span>
          </div>
        </div>

        <div className="container" style={{ padding: "40px 30px", marginTop: "18vh" }}>

          <div style={{ textAlign: "center", margin: "-10px 0 35px 0" }}>
            <svg style={{ width: "70px", height: "70px", marginBottom: "15px" }} fill="none" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="primary-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#818cf8" />
                </linearGradient>
              </defs>
              <path stroke="url(#primary-grad)" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l9-5-9-5-9 5 9 5z" />
              <path stroke="url(#primary-grad)" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              <path stroke="url(#primary-grad)" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14v6" />
            </svg>
            <h2 style={{ margin: "0", fontSize: "28px" }}>Welcome to LMS</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "8px" }}>Select your portal to continue</p>
          </div>

          <button onClick={() => setSelectedRole("admin")} style={{ background: "linear-gradient(135deg, #8b5cf6, #6d28d9)", border: "1px solid rgba(139, 92, 246, 0.4)" }}>
            👨‍💻 Admin Portal
          </button>

          <button onClick={() => setSelectedRole("teacher")} style={{ background: "linear-gradient(135deg, #10b981, #059669)", border: "1px solid rgba(16, 185, 129, 0.4)" }}>
            👨‍🏫 Teacher Portal
          </button>

          <button onClick={() => setSelectedRole("student")} style={{ background: "linear-gradient(135deg, #3b82f6, #1d4ed8)", border: "1px solid rgba(59, 130, 246, 0.4)" }}>
            🎓 Student Portal
          </button>

        </div>
      </>
    );
  }

  /* ===== LOGIN PAGE ===== */

  if (!user) {
    return (
      <>
        {/* PUBLIC NAVBAR */}
        <div className="app-bar" style={{ position: "fixed", top: 0, left: 0, width: "100%", boxSizing: "border-box" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <h2 className="app-bar-title">✨ Zenith Portal</h2>
          </div>
          <div>
            <span style={{ color: "var(--text-muted)", fontSize: "14px", fontWeight: "500", display: "inline-block" }}>
              Secure Gateway
            </span>
          </div>
        </div>

        <div className="container" style={{ padding: "40px 30px", marginTop: "18vh" }}>

          <div style={{ textAlign: "center", margin: "10px 0 35px 0" }}>
            <h2 style={{ margin: "0", fontSize: "26px" }}>{selectedRole.toUpperCase()} LOGIN</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "8px" }}>Please enter your credentials</p>
          </div>

          <input
            placeholder={selectedRole === "admin" ? "Admin Username" : "Roll Number / Username"}
            value={rollno}
            onChange={(e) => setRollno(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button onClick={login} className="action-btn" style={{ marginBottom: "15px", marginTop: "20px" }}>
            Secure Login 🔒
          </button>

          <button onClick={() => setSelectedRole(null)}>
            ← Back to Selection
          </button>

        </div>
      </>
    );
  }

  /* ===== ADMIN DASHBOARD ===== */

  if (user?.role === "admin") {
    return <Admin user={user} onLogout={logout} />;
  }

  /* ===== TEACHER DASHBOARD ===== */

  if (user?.role === "teacher") {

    if (showProfile) {
      return (
        <>
          <div align="right" style={{ padding: "20px 25px 0 0" }}>
            <button className="logout-text-btn" onClick={() => setShowProfile(false)}>Back</button>
          </div>
          <Profile user={user} />
        </>
      );
    }

    return <Teacher user={user} onLogout={logout} onProfile={() => setShowProfile(true)} />;
  }

  /* ===== STUDENT DASHBOARD ===== */

  if (user?.role === "student") {

    if (showProfile) {
      return (
        <>
          <div align="right" style={{ padding: "20px 25px 0 0" }}>
            <button className="logout-text-btn" onClick={() => setShowProfile(false)}>Back</button>
          </div>
          <Profile user={user} />
        </>
      );
    }

    return <Student user={user} onLogout={logout} onProfile={() => setShowProfile(true)} />;
  }

  return null;

}
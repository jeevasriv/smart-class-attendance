import { useEffect, useState } from "react";
import axios from "axios";
import "./Profile.css";

export default function Profile({ user }) {

  const [attendance, setAttendance] = useState({
    total: 0,
    present: 0,
    percentage: 0
  });

  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {

    if (user.role === "student") {
      axios
        .get(`http://127.0.0.1:5000/attendance-percentage/${user.username}`)
        .then((res) => {
          setAttendance(res.data);
        })
        .catch(err => console.log(err));
    }

  }, [user]);

  const getStatusColor = (percent) => {
    if (percent >= 75) return "#10b981"; // Success Green
    if (percent >= 60) return "#f59e0b"; // Warning Amber
    return "#ef4444"; // Danger Red
  };

  return (
    <div className="profile-wrapper">
      <div className="profile-card">
        
        {/* HEADER / AVATAR */}
        <div className="profile-header">
          <div className="profile-avatar-large">
            {user.name ? user.name.charAt(0).toUpperCase() : "?"}
          </div>
          <h2 className="profile-name">{user.name}</h2>
          <span className="profile-role-badge">{user.role}</span>
        </div>

        {/* INFO GRID */}
        <div className="profile-info-grid">
          <div className="info-item">
            <span className="info-label">Full Name</span>
            <span className="info-value">{user.name}</span>
          </div>

          <div className="info-item">
            <span className="info-label">Identification (Roll No)</span>
            <span className="info-value">{user.username}</span>
          </div>

          <div className="info-item">
            <span className="info-label">Email Address</span>
            <span className="info-value">{user.email || "Not Provided"}</span>
          </div>

          <div className="info-item">
            <span className="info-label">Academic Batch</span>
            <span className="info-value">{user.batch || "Not Assigned"}</span>
          </div>

          <div className="info-item">
            <span className="info-label">Course / Department</span>
            <span className="info-value">{user.course || "General"}</span>
          </div>
        </div>

        {/* ATTENDANCE SECTION (ONLY FOR STUDENTS) */}
        {user.role === "student" && (
          <div className="attendance-section">
            <div className="attendance-title">
              <span>Attendance Status</span>
              <span className="attendance-percent" style={{ color: getStatusColor(attendance.percentage), WebkitTextFillColor: getStatusColor(attendance.percentage) }}>
                {attendance.percentage}%
              </span>
            </div>
            
            <div className="attendance-bar-bg">
              <div 
                className="attendance-bar-fill" 
                style={{ 
                  width: `${attendance.percentage}%`,
                  background: `linear-gradient(to right, ${getStatusColor(attendance.percentage)}, #3b82f6)`
                }}
              ></div>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-val text-main" style={{color: "var(--text-main)"}}>{attendance.total}</span>
                <span className="stat-lbl">Total Periods</span>
              </div>
              <div className="stat-card">
                <span className="stat-val text-success" style={{color: "var(--success)"}}>{attendance.present}</span>
                <span className="stat-lbl">Present</span>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
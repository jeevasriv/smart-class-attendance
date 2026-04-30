import { useState } from "react";
import axios from "axios";
import Admin from "./pages/Admin";
import Teacher from "./pages/Teachers";
import Student from "./pages/Student";
import Profile from "./components/Profile";
export default function App() {
  const [selectedRole, setSelectedRole] = useState(null);
  const [user, setUser] = useState(null);
  const [rollno, setRollno] = useState("");
  const [password, setPassword] = useState("");

  const login = async () => {
    if (selectedRole === "student" && !rollno) {
      alert("Enter Roll Number ❌");
      return;
    }

    if (!password) {
      alert("Enter Password ❌");
      return;
    }

    try {
      const res = await axios.post("http://localhost:5000/login", {
        identifier: rollno || rollno, // rollno for student, else name/identifier
        password,
      });

      if (res.data !== "Invalid Login ❌" && res.data.role === selectedRole) {
        setUser(res.data);
      } else {
        alert("Invalid Credentials or Wrong Role ❌");
      }
    } catch (err) {
      console.error(err);
      alert("Server Error ❌");
    }
  };

  /* ===== ROLE SELECTION ===== */
  if (!selectedRole) {
    return (
      <div className="container">
        <h2>Select Role</h2>
        <button onClick={() => setSelectedRole("admin")}>Admin</button>
        <button onClick={() => setSelectedRole("teacher")}>Teacher</button>
        <button onClick={() => setSelectedRole("student")}>Student</button>
      </div>
    );
  }

  /* ===== LOGIN PAGE ===== */
  if (!user) {
    return (
      <div className="container">
        <h2>{selectedRole.toUpperCase()} Login</h2>

        {selectedRole === "student" && (
          <input
            placeholder="Roll Number"
            value={rollno}
            onChange={(e) => setRollno(e.target.value)}
          />
        )}

        {selectedRole !== "student" && (
          <input
            placeholder="Name or Identifier"
            value={rollno}
            onChange={(e) => setRollno(e.target.value)}
          />
        )}

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button onClick={login}>Login</button>
        <button onClick={() => setSelectedRole(null)}>Back</button>
      </div>
    );
  }

  /* ===== DASHBOARD ===== */
  if (user.role === "admin") return <Admin />;
  if (user.role === "teacher") return <Teacher />;
  if (user.role === "student") return <Student user={user} />;
  <Profile user={user} />
 
  return <h2>No Role Found</h2>;
}
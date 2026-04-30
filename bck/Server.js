const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const Excel = require("exceljs");
const PDFDocument = require("pdfkit");
const multer = require("multer");
const path = require("path");
const nodemailer = require("nodemailer");

/* ================= EMAIL TRANSPORTER ================= */

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "jeevasriv.24bsr@kongu.edu",  // 🟢 College/Gmail ID Updated!
    pass: "slvrlwhzwunmmnij"            // 🟢 App Password Updated!
  }
});

function sendMaterialNotification(studentEmails, teacherName, materialTitle, batch) {
  if (!studentEmails || studentEmails.length === 0) return;

  const mailOptions = {
    from: '"LMS Portal" <your_gmail@gmail.com>',
    to: studentEmails.join(","),
    subject: `📚 New Study Material uploaded for ${batch}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;border-radius:10px;overflow:hidden">
        <div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:24px;text-align:center">
          <h1 style="color:white;margin:0;font-size:22px">📚 New Study Material Available!</h1>
        </div>
        <div style="padding:28px">
          <p style="font-size:16px;color:#333">Hello Student,</p>
          <p style="font-size:15px;color:#555">Your teacher <strong>${teacherName}</strong> has uploaded a new study material for your batch <strong>(${batch})</strong>.</p>
          <div style="background:#f3f4f6;border-left:4px solid #6366f1;padding:16px;border-radius:6px;margin:20px 0">
            <p style="margin:0;font-size:16px;font-weight:bold;color:#1f2937">📄 ${materialTitle}</p>
          </div>
          <p style="font-size:14px;color:#555">Please login to the <strong>LMS Portal</strong> to view and download the material.</p>
          <div style="text-align:center;margin:28px 0">
            <a href="http://localhost:3000" style="background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:15px;font-weight:bold">Go to Portal →</a>
          </div>
          <p style="font-size:12px;color:#9ca3af;text-align:center">This is an automated notification from LMS Portal. Do not reply.</p>
        </div>
      </div>
    `
  };

  transporter.sendMail(mailOptions, (err, info) => {
    if (err) console.log("Email Error:", err.message);
    else console.log(`📧 Notification sent to ${studentEmails.length} students!`, info.response);
  });
}

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname.replace(/\s+/g, "_"))
});
const upload = multer({ storage });

/* ================= DATABASE ================= */

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "jeevasri",
  database: "attendance_db",
});

db.connect((err) => {
  if (err) console.log("DB Error:", err);
  else console.log("MySQL Connected ✅");
});

/* ================= USERS TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS users(
 id INT AUTO_INCREMENT PRIMARY KEY,
 name VARCHAR(50),
 role VARCHAR(20),
 username VARCHAR(50) UNIQUE,
 password VARCHAR(50),
 faceDescriptor LONGTEXT,
 batch VARCHAR(20),
 email VARCHAR(100),
 course VARCHAR(100),
 blocked BOOLEAN DEFAULT FALSE,
 failAttempts INT DEFAULT 0
)
`);

/* ===== ALTER TABLE: Add email & course if not already present ===== */

db.query(`ALTER TABLE users ADD COLUMN email VARCHAR(100)`, (err) => {
  if (err && err.code !== "ER_DUP_FIELDNAME") console.log("Alter email:", err.message);
  else console.log("email column ready ✅");
});

db.query(`ALTER TABLE users ADD COLUMN course VARCHAR(100)`, (err) => {
  if (err && err.code !== "ER_DUP_FIELDNAME") console.log("Alter course:", err.message);
  else console.log("course column ready ✅");
});

/* ================= ATTENDANCE TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS attendance(
 id INT AUTO_INCREMENT PRIMARY KEY,
 rollno VARCHAR(50),
 period INT,
 date VARCHAR(20),
 time VARCHAR(50),
 location VARCHAR(100),
 UNIQUE(rollno,period,date)
)
`);

/* ================= MESSAGES TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS messages(
 id INT AUTO_INCREMENT PRIMARY KEY,
 sender_id VARCHAR(50),
 receiver_id VARCHAR(50),
 message TEXT,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);

/* ================= STUDY MATERIALS TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS study_materials(
 id INT AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(200),
 description TEXT,
 link VARCHAR(500),
 teacher_username VARCHAR(50),
 teacher_name VARCHAR(50),
 batch VARCHAR(20),
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);

/* ================= TIMETABLE TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS timetables(
 id INT AUTO_INCREMENT PRIMARY KEY,
 batch VARCHAR(50),
 day VARCHAR(20),
 p1 VARCHAR(50),
 p2 VARCHAR(50),
 p3 VARCHAR(50),
 p4 VARCHAR(50),
 p5 VARCHAR(50),
 p6 VARCHAR(50),
 p7 VARCHAR(50),
 UNIQUE(batch, day)
)
`);

/* ================= ASSIGNMENTS & SUBMISSIONS TABLES ================= */

db.query(`
CREATE TABLE IF NOT EXISTS assignments(
 id INT AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(200),
 description TEXT,
 deadline VARCHAR(50),
 link VARCHAR(500),
 teacher_username VARCHAR(50),
 teacher_name VARCHAR(50),
 batch VARCHAR(20),
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);

db.query(`
CREATE TABLE IF NOT EXISTS submissions(
 id INT AUTO_INCREMENT PRIMARY KEY,
 assignment_id INT,
 rollno VARCHAR(50),
 student_name VARCHAR(100),
 link VARCHAR(500),
 marks VARCHAR(20) DEFAULT 'Pending',
 status VARCHAR(50) DEFAULT 'Submitted',
 submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);

/* ================= NOTIFICATIONS TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS notifications(
 id INT AUTO_INCREMENT PRIMARY KEY,
 user_id VARCHAR(50), 
 message TEXT,
 type VARCHAR(20) DEFAULT 'info',
 is_read BOOLEAN DEFAULT FALSE,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);

/* ================= ACADEMIC CALENDAR TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS calendar_events(
 id INT AUTO_INCREMENT PRIMARY KEY,
 date VARCHAR(20),
 title VARCHAR(100),
 description TEXT,
 type VARCHAR(30) DEFAULT 'event',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);

/* ================= LEAVE REQUESTS TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS leave_requests(
 id INT AUTO_INCREMENT PRIMARY KEY,
 username VARCHAR(50),
 name VARCHAR(100),
 batch VARCHAR(20),
 start_date VARCHAR(20),
 end_date VARCHAR(20),
 reason TEXT,
 status VARCHAR(20) DEFAULT 'Pending',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);

/* ================= GLOBAL RESOURCES TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS global_resources(
 id INT AUTO_INCREMENT PRIMARY KEY,
 title VARCHAR(200),
 description TEXT,
 link VARCHAR(500),
 category VARCHAR(50) DEFAULT 'General',
 uploaded_by VARCHAR(50),
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
`);

/* ================= BATCH SETTINGS TABLE ================= */

db.query(`
CREATE TABLE IF NOT EXISTS batch_settings(
 batch VARCHAR(50) PRIMARY KEY,
 completed_working_days INT DEFAULT 0
)
`);

/* ================= DEFAULT ADMIN ================= */

db.query("SELECT * FROM users WHERE role='admin'", (err, data) => {

  if (!data || data.length === 0) {

    db.query(
      "INSERT INTO users(name,role,username,password) VALUES(?,?,?,?)",
      ["Main Admin", "admin", "admin", "admin123"]
    );

    console.log("Default Admin Created ✅");

  }

});

/* ================= LOGIN ================= */

app.post("/login", (req, res) => {

  const { identifier, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE (username=? OR name=?) AND password=?",
    [identifier, identifier, password],
    (err, data) => {

      if (!data || data.length === 0)
        return res.send("Invalid Login ❌");

      if (data[0].blocked)
        return res.send("Account Blocked 🚫");

      res.send(data[0]);

    }
  );

});

/* ================= ADMIN REGISTER ================= */

app.post("/admin/register", (req, res) => {

  const { name, role, username, password, faceDescriptor, batch, email, course } = req.body;

  if (!name || !username || !password || !batch)
    return res.send("Fill All Fields ❌");

  const faceData = role === "student" ? (faceDescriptor && faceDescriptor.length === 128 ? JSON.stringify(faceDescriptor) : null) : null;

  db.query(
    "INSERT INTO users(name,role,username,password,faceDescriptor,batch,email,course) VALUES(?,?,?,?,?,?,?,?)",
    [name, role, username, password, faceData, batch, email || null, course || null],
    (err) => {

      if (err) return res.send("Username Exists ❌");

      res.send("Registration Success ✅");

    }
  );

});

/* ================= GET BLOCKED USERS ================= */

app.get("/admin/blocked", (req, res) => {

  db.query(
    "SELECT id,name,username FROM users WHERE blocked=TRUE",
    (err, data) => {

      if (err) {
        console.log(err)
        return res.send("Error Fetching Users ❌")
      }

      res.send(data)

    }
  )

})

/* ================= ADMIN UNBLOCK ================= */

app.post("/admin/unblock/:id", (req, res) => {

  db.query(
    "UPDATE users SET blocked=FALSE, failAttempts=0 WHERE id=?",
    [req.params.id],
    (err) => {

      if (err) return res.send("Unblock Failed ❌");

      res.send("User Unblocked ✅");

    }
  );

});

/* ================= FACE DISTANCE ================= */

function faceDistance(arr1, arr2) {

  let sum = 0;

  for (let i = 0; i < arr1.length; i++) {
    sum += Math.pow(arr1[i] - arr2[i], 2);
  }

  return Math.sqrt(sum);

}

/* ================= START ATTENDANCE ================= */

app.post("/teacher/start", (req, res) => {

  const { classId } = req.body;

  // Table is already created at startup
  res.send("Attendance Started ✅");

});

/* ================= STUDENT ATTENDANCE ================= */

app.post("/student/mark", (req, res) => {

  const { rollno, period, location, faceDescriptor } = req.body;

  const today = new Date().toISOString().split("T")[0];
  const time = new Date().toLocaleString();

  db.query(
    "SELECT * FROM users WHERE username=? AND role='student'",
    [rollno],
    (err, user) => {

      if (!user || user.length === 0)
        return res.send("Student Not Registered ❌");

      const student = user[0];

      if (student.blocked)
        return res.send("Account Blocked 🚫");

      if (!student.faceDescriptor || student.faceDescriptor === "null")
        return res.send("Face Registration Missing ❌ Contact Admin");

      const storedFace = JSON.parse(student.faceDescriptor);

      const distance = faceDistance(storedFace, faceDescriptor);

      /* ===== FACE MISMATCH ===== */

      if (distance > 0.35) {

        let fail = student.failAttempts + 1;

        if (fail >= 3) {

          db.query(
            "UPDATE users SET blocked=TRUE WHERE id=?",
            [student.id]
          );

          return res.send("Face Not Matching ❌ ID Blocked 🚫");

        }

        db.query(
          "UPDATE users SET failAttempts=? WHERE id=?",
          [fail, student.id]
        );

        return res.send(`Face Not Matching ❌ Attempt ${fail}/3`);

      }

      /* ===== FACE SUCCESS ===== */

      db.query(
        "UPDATE users SET failAttempts=0 WHERE id=?",
        [student.id]
      );

      // Check if student has already marked for 7 periods today
      db.query(
        "SELECT COUNT(DISTINCT period) as periodCount FROM attendance WHERE rollno=? AND date=?",
        [rollno, today],
        (err, result) => {
          if (err) return res.send("DB Error ❌");

          if (result[0].periodCount >= 7) {
            return res.send("Already Marked for 7 Periods Today ❌");
          }

          const sql = `
          INSERT INTO attendance
          (rollno,period,date,time,location)
          VALUES(?,?,?,?,?)
          `;

          db.query(
            sql,
            [rollno, period, today, time, location],
            (err) => {

              if (err)
                return res.send("Already Marked for This Period ❌");

              res.send("Attendance Marked ✅");

            }
          );
        }
      );

    }
  );

});

/* ================= VIEW ATTENDANCE ================= */

app.get("/teacher/students/:batch", (req, res) => {

  let batch = req.params.batch;
  if (batch === "all") batch = "";

  let dateFilter = req.query.date;
  let sql = `SELECT a.*, u.name FROM attendance a JOIN users u ON a.rollno = u.username WHERE u.username LIKE ? AND u.role='student'`;
  let params = [`${batch}%`];

  if (dateFilter) {
    sql += ` AND a.date = ?`;
    params.push(dateFilter);
  }

  // Get all attendance for students with rollno starting with batch
  db.query(sql, params, (err, data) => res.send(data));

});

/* ================= VIEW STUDENT LIST ================= */

app.get("/teacher/student-list/:batch", (req, res) => {

  db.query(
    `SELECT name, username FROM users WHERE role='student' AND username LIKE ?`,
    [`${req.params.batch}%`],
    (err, data) => res.send(data)
  );

});
/* =================PERCENTAGE CALCULATION================= */
app.get("/attendance-percentage/:rollno", (req, res) => {

  const rollno = req.params.rollno;

  // Total times this student was present
  const presentSql = `SELECT COUNT(*) as present FROM attendance WHERE rollno=?`;

  // Check if teacher has manually set 'completed_working_days' for their batch
  db.query("SELECT batch FROM users WHERE username=?", [rollno], (err, uData) => {
    const studentBatch = uData?.[0]?.batch || '';

    db.query("SELECT completed_working_days FROM batch_settings WHERE batch=?", [studentBatch], (err, sData) => {
      const overrideDays = sData?.[0]?.completed_working_days || 0;

      // If teacher set working days manually (>0), use it. Otherwise, use distinct dates of attendance.
      const totalSql = overrideDays > 0
        ? `SELECT ? as total`
        : `SELECT (COUNT(DISTINCT date) * 7) as total FROM attendance`;

      const totalParams = overrideDays > 0 ? [overrideDays * 7] : [];

      db.query(totalSql, totalParams, (err, totalResult) => {
        if (err) return res.send("DB Error");

        const total = totalResult[0]?.total || 0;

        db.query(presentSql, [rollno], (err, presentResult) => {
          if (err) return res.send("DB Error");

          const present = presentResult[0]?.present || 0;
          const percentage = total === 0 ? 0 : ((present / total) * 100).toFixed(2);

          res.json({
            total,
            present,
            percentage,
            overrideDays
          });
        });
      });
    });
  });
});

/* ================= BATCH SETTINGS API ================= */
app.post("/teacher/batch-settings", (req, res) => {
  const { batch, completed_working_days } = req.body;
  if (!batch) return res.send("Invalid Batch");

  db.query(
    "INSERT INTO batch_settings (batch, completed_working_days) VALUES(?, ?) ON DUPLICATE KEY UPDATE completed_working_days=?",
    [batch, completed_working_days, completed_working_days],
    (err) => {
      if (err) return res.send("DB Error");
      res.send("Target Working Days Saved ✅");
    }
  );
});

app.get("/teacher/batch-settings/:batch", (req, res) => {
  db.query("SELECT * FROM batch_settings WHERE batch=?", [req.params.batch], (err, data) => {
    if (err) return res.send([]);
    res.send(data);
  });
});
/* ================= EXCEL DOWNLOAD ================= */

app.get("/teacher/excel/:classId", async (req, res) => {

  let batch = req.params.classId;
  if (batch === "all") batch = "";

  let dateFilter = req.query.date;
  let sql = `SELECT a.*, u.name FROM attendance a JOIN users u ON a.rollno = u.username WHERE u.username LIKE ? AND u.role='student'`;
  let params = [`${batch}%`];

  if (dateFilter) {
    sql += ` AND a.date = ?`;
    params.push(dateFilter);
  }

  db.query(sql, params, async (err, data) => {

    const workbook = new Excel.Workbook();
    const sheet = workbook.addWorksheet("Attendance");

    sheet.columns = [
      { header: "Roll No", key: "rollno", width: 15 },
      { header: "Period", key: "period", width: 10 },
      { header: "Date", key: "date", width: 15 },
      { header: "Time", key: "time", width: 20 },
      { header: "Location", key: "location", width: 30 }
    ];

    sheet.addRows(data);

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=attendance.xlsx"
    );

    await workbook.xlsx.write(res);
    res.end();

  }
  );

});

/* ================= PDF DOWNLOAD ================= */

app.get("/teacher/pdf/:classId", (req, res) => {

  let batch = req.params.classId;
  if (batch === "all") batch = "";

  let dateFilter = req.query.date;
  let sql = `SELECT a.*, u.name FROM attendance a JOIN users u ON a.rollno = u.username WHERE u.username LIKE ? AND u.role='student'`;
  let params = [`${batch}%`];

  if (dateFilter) {
    sql += ` AND a.date = ?`;
    params.push(dateFilter);
  }

  db.query(sql, params, (err, data) => {

    const doc = new PDFDocument();

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=attendance.pdf"
    );

    doc.pipe(res);

    doc.fontSize(16).text("Attendance Report\n\n");

    data.forEach(row => {

      doc.text(
        `${row.rollno} | Period ${row.period} | ${row.date} | ${row.time}`
      );

    });

    doc.end();

  }
  );

});

/* ================= MESSAGE SEND ================= */

app.post("/message/send", (req, res) => {
  const { sender_id, receiver_id, message } = req.body;
  if (!message || message.trim() === "") return res.send("Empty Message ❌");

  db.query(
    "INSERT INTO messages(sender_id, receiver_id, message) VALUES(?,?,?)",
    [sender_id, receiver_id, message],
    (err) => {
      if (err) return res.send("Message Failed ❌");
      res.send("Message Sent ✅");

      /* ===== SEND NOTIFICATION TO RECEIVER ===== */
      const senderNameQuery = sender_id === 'admin' ?
        "SELECT 'Admin' as name" :
        "SELECT name FROM users WHERE username=?";

      const params = sender_id === 'admin' ? [] : [sender_id];

      db.query(senderNameQuery, params, (err2, senderData) => {
        if (!err2 && senderData && senderData.length > 0) {
          const sName = senderData[0].name;
          db.query(
            "INSERT INTO notifications(user_id, message, type) VALUES(?,?,?)",
            [receiver_id, `💬 New message from ${sName}`, 'info']
          );
        }
      });
    }
  );
});

/* ================= MESSAGE HISTORY ================= */

app.get("/message/history/:u1/:u2", (req, res) => {
  const { u1, u2 } = req.params;
  db.query(
    `SELECT * FROM messages 
     WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)
     ORDER BY created_at ASC`,
    [u1, u2, u2, u1],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

/* ================= ADMIN INBOX TEACHERS LIST ================= */

app.get("/admin/messaged-teachers", (req, res) => {
  // Enhanced query to get teachers, their course info, and the last message snippet
  const sql = `
    SELECT u.username, u.name, u.batch, u.course, u.email,
           m.message as last_msg, m.created_at as last_time
    FROM users u
    JOIN (
      SELECT m1.sender_id, m1.receiver_id, m1.message, m1.created_at
      FROM messages m1
      JOIN (
        SELECT 
          CASE WHEN sender_id = 'admin' THEN receiver_id ELSE sender_id END as other_id,
          MAX(created_at) as max_t
        FROM messages
        WHERE sender_id = 'admin' OR receiver_id = 'admin'
        GROUP BY other_id
      ) m2 ON (
        (CASE WHEN m1.sender_id = 'admin' THEN m1.receiver_id ELSE m1.sender_id END = m2.other_id)
        AND m1.created_at = m2.max_t
      )
    ) m ON (u.username = m.sender_id OR u.username = m.receiver_id)
    WHERE u.role = 'teacher'
    GROUP BY u.username
    ORDER BY m.created_at DESC
  `;

  db.query(sql, (err, data) => {
    if (err) {
      console.log("Inbox Query Error:", err);
      return res.send([]);
    }
    res.send(data);
  });
});

/* ================= STUDENT HISTORY ================= */

app.get("/student/history/:rollno", (req, res) => {
  db.query(
    "SELECT date, period, time, location FROM attendance WHERE rollno=? ORDER BY id DESC LIMIT 10",
    [req.params.rollno],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

/* ================= CLASSROOM MATERIALS ================= */

app.post("/teacher/materials", upload.single("file"), (req, res) => {
  const { title, description, link, teacher_username, teacher_name, batch } = req.body;
  if (!title) return res.send("Title required ❌");

  let finalLink = link || "";
  if (req.file) {
    finalLink = req.file.filename;
  }

  if (!finalLink) return res.send("Provide a Link or a File ❌");

  db.query(
    "INSERT INTO study_materials(title, description, link, teacher_username, teacher_name, batch) VALUES(?,?,?,?,?,?)",
    [title, description, finalLink, teacher_username, teacher_name, batch],
    (err) => {
      if (err) return res.send("Failed to post ❌");

      res.send("Material Posted ✅");

      /* ===== SEND EMAIL NOTIFICATION TO BATCH STUDENTS ===== */
      let batchFilter = batch === "all" ? "" : batch;
      db.query(
        "SELECT email FROM users WHERE role='student' AND username LIKE ? AND email IS NOT NULL AND email != ''",
        [`${batchFilter}%`],
        (err2, students) => {
          if (err2 || !students || students.length === 0) {
            console.log("No student emails found for batch:", batch);
            return;
          }
          const emails = students.map(s => s.email);
          sendMaterialNotification(emails, teacher_name, title, batch);
        }
      );
    }
  );
});

app.get("/student/materials/:batch", (req, res) => {
  const batch = req.params.batch;
  db.query(
    `SELECT * FROM study_materials WHERE batch=? OR batch='all' OR batch='' ORDER BY created_at DESC`,
    [batch],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

app.get("/teacher/materials/:username", (req, res) => {
  db.query(
    `SELECT * FROM study_materials WHERE teacher_username=? ORDER BY created_at DESC`,
    [req.params.username],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

/* ================= DELETE MATERIAL ================= */

app.delete("/teacher/materials/:id", (req, res) => {
  db.query(
    "DELETE FROM study_materials WHERE id=?",
    [req.params.id],
    (err) => {
      if (err) return res.send("Delete Failed ❌");
      res.send("Material Deleted ✅");
    }
  );
});

/* ================= TIMETABLE APIs ================= */

app.post("/teacher/timetable", (req, res) => {
  const { batch, timetableData } = req.body;
  if (!batch || !timetableData) return res.send("Invalid Data ❌");

  db.query("DELETE FROM timetables WHERE batch=?", [batch], (err) => {
    if (err) return res.send("DB Error ❌");

    let insertSql = "INSERT INTO timetables (batch, day, p1, p2, p3, p4, p5, p6, p7) VALUES ";
    let values = [];
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

    days.forEach(day => {
      const p = timetableData[day] || ["", "", "", "", "", "", ""];
      insertSql += "(?, ?, ?, ?, ?, ?, ?, ?, ?),";
      values.push(batch, day, p[0], p[1], p[2], p[3], p[4], p[5], p[6]);
    });

    insertSql = insertSql.slice(0, -1);

    db.query(insertSql, values, (err) => {
      if (err) return res.send("Failed to save timetable ❌");
      res.send("Timetable Saved ✅");
    });
  });
});

app.get("/timetable/:batch", (req, res) => {
  db.query("SELECT * FROM timetables WHERE batch=?", [req.params.batch], (err, data) => {
    if (err) return res.send([]);
    res.send(data);
  });
});

/* ================= ASSIGNMENTS APIs ================= */

app.post("/teacher/assignments", upload.single("file"), (req, res) => {
  const { title, description, deadline, teacher_username, teacher_name, batch, link_url } = req.body;
  if (!title || !deadline) return res.send("Title and Deadline required ❌");

  let finalLink = link_url || "";
  if (req.file) finalLink = req.file.filename;

  db.query(
    "INSERT INTO assignments(title, description, deadline, link, teacher_username, teacher_name, batch) VALUES(?,?,?,?,?,?,?)",
    [title, description, deadline, finalLink, teacher_username, teacher_name, batch],
    (err) => {
      if (err) return res.send("Failed to post ❌");
      res.send("Assignment Posted ✅");

      /* ===== SEND EMAIL NOTIFICATION TO BATCH STUDENTS ===== */
      let batchFilter = batch === "all" ? "" : batch;
      db.query(
        "SELECT email FROM users WHERE role='student' AND username LIKE ? AND email IS NOT NULL AND email != ''",
        [`${batchFilter}%`],
        (err2, students) => {
          if (!err2 && students && students.length > 0) {
            const emails = students.map(s => s.email);
            sendMaterialNotification(emails, teacher_name, `📝 [New Assignment] ${title} (Due: ${deadline})`, batch);
          }
        }
      );
    }
  );
});

app.get("/teacher/assignments/:username", (req, res) => {
  db.query(
    "SELECT * FROM assignments WHERE teacher_username=? ORDER BY deadline ASC",
    [req.params.username],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

app.delete("/teacher/assignments/:id", (req, res) => {
  db.query("DELETE FROM assignments WHERE id=?", [req.params.id], (err) => {
    if (err) return res.send("Delete Failed ❌");
    db.query("DELETE FROM submissions WHERE assignment_id=?", [req.params.id]);
    res.send("Assignment Deleted ✅");
  });
});

app.get("/student/assignments/:batch", (req, res) => {
  db.query(
    "SELECT * FROM assignments WHERE batch=? OR batch='all' OR batch='' ORDER BY deadline ASC",
    [req.params.batch],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

/* ================= SUBMISSIONS APIs ================= */

app.post("/student/submissions", upload.single("file"), (req, res) => {
  const { assignment_id, rollno, student_name, link_url } = req.body;

  let finalLink = link_url || "";
  if (req.file) finalLink = req.file.filename;

  if (!finalLink) return res.send("Provide a file or link ❌");

  db.query(
    "SELECT id FROM submissions WHERE assignment_id=? AND rollno=?",
    [assignment_id, rollno],
    (err, exists) => {
      if (exists && exists.length > 0) {
        db.query(
          "UPDATE submissions SET link=?, submitted_at=CURRENT_TIMESTAMP WHERE id=?",
          [finalLink, exists[0].id]
        );
        return res.send("Submission Updated ✅");
      } else {
        db.query(
          "INSERT INTO submissions(assignment_id, rollno, student_name, link) VALUES(?,?,?,?)",
          [assignment_id, rollno, student_name, finalLink],
          (err) => {
            if (err) return res.send("Submission Failed ❌");
            res.send("Assignment Submitted ✅");
          }
        );
      }
    }
  );
});

app.get("/student/submissions/:rollno", (req, res) => {
  db.query(
    "SELECT * FROM submissions WHERE rollno=?",
    [req.params.rollno],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

app.get("/teacher/submissions/:assignment_id", (req, res) => {
  db.query(
    "SELECT * FROM submissions WHERE assignment_id=? ORDER BY submitted_at DESC",
    [req.params.assignment_id],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

app.post("/teacher/grade/:submission_id", (req, res) => {
  const { marks } = req.body;
  if (!marks) return res.send("Marks required ❌");

  db.query(
    "UPDATE submissions SET marks=?, status='Graded' WHERE id=?",
    [marks, req.params.submission_id],
    (err) => {
      if (err) return res.send("Grading Failed ❌");
      res.send("Graded Successfully ✅");
    }
  );
});

/* ================= NOTIFICATIONS APIs ================= */

app.get("/notifications/:user_id", (req, res) => {
  const { user_id } = req.params;
  db.query(
    "SELECT * FROM notifications WHERE user_id=? OR user_id='all' ORDER BY created_at DESC",
    [user_id],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

app.post("/notifications/read/:id", (req, res) => {
  db.query("UPDATE notifications SET is_read=TRUE WHERE id=?", [req.params.id], (err) => {
    if (err) return res.send("Error ❌");
    res.send("Read ✅");
  });
});

app.post("/notifications/add", (req, res) => {
  const { user_id, message, type } = req.body;
  db.query(
    "INSERT INTO notifications(user_id, message, type) VALUES(?,?,?)",
    [user_id, message, type || 'info'],
    (err) => {
      if (err) return res.send("Failed ❌");
      res.send("Added ✅");
    }
  );
});

/* ================= LEAVE REQUESTS APIs ================= */

app.post("/leave/apply", (req, res) => {
  const { username, name, batch, start_date, end_date, reason } = req.body;
  db.query(
    "INSERT INTO leave_requests(username, name, batch, start_date, end_date, reason) VALUES(?,?,?,?,?,?)",
    [username, name, batch, start_date, end_date, reason],
    (err) => {
      if (err) return res.send("Apply Failed ❌");
      res.send("Leave Applied Successfully ✅");
    }
  );
});

app.get("/leave/list/:batch", (req, res) => {
  const batch = req.params.batch;
  let sql = "SELECT * FROM leave_requests";
  let params = [];
  if (batch !== "all") {
    sql += " WHERE batch=?";
    params = [batch];
  }
  sql += " ORDER BY created_at DESC";

  db.query(sql, params, (err, data) => {
    if (err) return res.send([]);
    res.send(data);
  });
});

app.get("/leave/student/:username", (req, res) => {
  db.query(
    "SELECT * FROM leave_requests WHERE username=? ORDER BY created_at DESC",
    [req.params.username],
    (err, data) => {
      if (err) return res.send([]);
      res.send(data);
    }
  );
});

app.post("/leave/action/:id", (req, res) => {
  const { status } = req.body; // Approved or Rejected
  db.query(
    "UPDATE leave_requests SET status=? WHERE id=?",
    [status, req.params.id],
    (err) => {
      if (err) return res.send("Action Failed ❌");
      res.send(`Leave ${status} ✅`);
    }
  );
});

/* ================= CALENDAR APIs ================= */

app.get("/calendar", (req, res) => {
  db.query("SELECT * FROM calendar_events ORDER BY date ASC", (err, data) => {
    if (err) return res.send([]);
    res.send(data);
  });
});

app.post("/calendar", (req, res) => {
  const { date, title, description, type } = req.body;
  db.query(
    "INSERT INTO calendar_events(date, title, description, type) VALUES(?,?,?,?)",
    [date, title, description, type],
    (err) => {
      if (err) return res.send("Add Event Failed ❌");
      res.send("Event Added Successfully ✅");
    }
  );
});

app.delete("/calendar/:id", (req, res) => {
  db.query("DELETE FROM calendar_events WHERE id=?", [req.params.id], (err) => {
    if (err) return res.send("Delete Failed ❌");
    res.send("Event Deleted ✅");
  });
});

/* ================= GLOBAL RESOURCES APIs ================= */

app.get("/resources/global", (req, res) => {
  db.query("SELECT * FROM global_resources ORDER BY created_at DESC", (err, data) => {
    if (err) return res.send([]);
    res.send(data);
  });
});

app.post("/resources/global", upload.single("file"), (req, res) => {
  const { title, description, category, uploaded_by, link_url } = req.body;
  let finalLink = link_url || "";
  if (req.file) finalLink = req.file.filename;

  db.query(
    "INSERT INTO global_resources(title, description, link, category, uploaded_by) VALUES(?,?,?,?,?)",
    [title, description, finalLink, category, uploaded_by],
    (err) => {
      if (err) return res.send("Post Failed ❌");
      res.send("Resource Shared Successfully ✅");
    }
  );
});

app.delete("/resources/global/:id", (req, res) => {
  db.query("DELETE FROM global_resources WHERE id=?", [req.params.id], (err) => {
    if (err) return res.send("Delete Failed ❌");
    res.send("Resource Deleted ✅");
  });
});

/* ================= SERVER ================= */

app.listen(5000, () => {

  console.log("Server Running on Port 5000 🚀")

});
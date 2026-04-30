const axios = require('axios');
const mysql = require('mysql2');

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "jeevasri",
  database: "attendance_db",
});

db.connect(async (err) => {
  if (err) return console.log("DB Error");

  db.query("SELECT * FROM users WHERE role='student'", async (err, data) => {
    console.log("Found students:", data.map(s => ({ username: s.username, email: s.email, batch: s.batch })));
    
    // Choose a batch that has an email
    let targetBatch = "all";
    const studentWithEmail = data.find(s => s.email);
    if(studentWithEmail) {
       targetBatch = studentWithEmail.batch;
       console.log("Will post material to batch:", targetBatch);
    } else {
       console.log("WARNING: NO STUDENT HAS AN EMAIL IN THE DATABASE!");
    }

    try {
      console.log("Sending POST to /teacher/materials...");
      const FormData = require('form-data');
      const form = new FormData();
      form.append("title", "Automated Auto-Test Notes");
      form.append("description", "Testing the notification system.");
      form.append("link", "https://google.com");
      form.append("teacher_username", "teacher1");
      form.append("teacher_name", "AI Tester");
      form.append("batch", targetBatch);

      const res = await axios.post("http://127.0.0.1:5000/teacher/materials", form, {
          headers: form.getHeaders()
      });
      console.log("Response:", res.data);
    } catch(e) {
      console.log("Axios Error:", e.message);
    }
    db.end();
  });
});

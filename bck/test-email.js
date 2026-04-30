const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "jeevasriv.24bsr@kongu.edu", 
    pass: "slvrlwhzwunmmnij"            
  }
});

const mailOptions = {
  from: '"LMS Test" <jeevasriv.24bsr@kongu.edu>',
  to: "jeevasriv.24bsr@kongu.edu",
  subject: "Testing Nodemailer Setup",
  text: "If you get this, Nodemailer is working!"
};

transporter.sendMail(mailOptions, (error, info) => {
  if (error) {
    console.log("ERROR_SENDING_EMAIL:", error.message);
  } else {
    console.log("EMAIL_SENT_SUCCESSFULLY:", info.response);
  }
});

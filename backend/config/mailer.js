
const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD
  }
});

transporter.verify((error) => {
  if (error) {
    console.error("GMAIL CONNECTION ERROR:", error.message);
  } else {
    console.log("Grade Up email server is ready to send messages.");
  }
});

module.exports = transporter;

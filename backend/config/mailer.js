
const nodemailer = require("nodemailer");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD
  }
});

// Verify Gmail connection when backend starts
transporter.verify((error) => {
  if (error) {
    console.error("GMAIL CONNECTION ERROR:", error);
  } else {
    console.log("Grade Up email server is ready to send messages.");
  }
});

module.exports = transporter;

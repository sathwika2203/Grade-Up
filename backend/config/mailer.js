
require("dotenv").config();
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
});
transporter.verify()
  .then(() => {
    console.log("Gmail SMTP connected successfully");
  })
  .catch((error) => {
    console.error("Gmail SMTP connection error:", error.message);
  });
module.exports = transporter;

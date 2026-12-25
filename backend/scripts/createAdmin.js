
const readline = require("readline");
const bcrypt = require("bcryptjs");
const db = require("../config/db");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function createAdmin() {
  try {
    console.log("\n===== LearnTrack AI Admin Creation =====\n");

    const name = (await ask("Enter admin name: ")).trim();
    const email = (await ask("Enter admin email: ")).trim().toLowerCase();
    const password = await ask("Enter admin password: ");

    if (!name || !email || !password) {
      console.log("All fields are required.");
      return;
    }

    if (password.length < 8) {
      console.log("Password must contain at least 8 characters.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    db.query(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'admin')",
      [name, email, hashedPassword],
      (error) => {
        if (error) {
          if (error.code === "ER_DUP_ENTRY") {
            console.log("This email is already registered.");
          } else {
            console.error("Admin creation failed:", error.message);
          }
        } else {
          console.log("\nAdmin account created successfully!");
          console.log("You can now log in using the Admin role.");
        }

        rl.close();
        db.end();
      }
    );

  } catch (error) {
    console.error("Error:", error.message);
    rl.close();
    db.end();
  }
}

createAdmin();

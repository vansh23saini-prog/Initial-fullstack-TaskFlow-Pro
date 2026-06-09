const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
const PORT = 5000;
const JWT_SECRET = "change-this-secret-before-deployment";

app.use(cors());
app.use(express.json({ limit: "2mb" }));

const DB_PATH = path.join(__dirname, "taskflow.db");

const db = new sqlite3.Database(DB_PATH, (error) => {
  if (error) {
    console.error("Database connection failed:", error.message);
  } else {
    console.log("SQLite database connected:", DB_PATH);
  }
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      profile_image TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      column_name TEXT NOT NULL,
      priority TEXT NOT NULL,
      tags TEXT,
      deadline TEXT,
      created_at INTEGER,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);
});

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Unauthorized request" });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

function taskRowToObject(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description || "",
    column: row.column_name,
    priority: row.priority,
    tags: row.tags ? JSON.parse(row.tags) : [],
    deadline: row.deadline || "",
    createdAt: row.created_at,
  };
}

app.post("/api/signup", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  db.run(
    `
    INSERT INTO users (name, email, password)
    VALUES (?, ?, ?)
    `,
    [name, email.toLowerCase(), hashedPassword],
    function (error) {
      if (error) {
        if (error.message.includes("UNIQUE")) {
          return res.status(409).json({ message: "Email already registered" });
        }

        return res.status(500).json({ message: "Signup failed" });
      }

      const user = {
        id: this.lastID,
        name,
        email: email.toLowerCase(),
      };

      return res.status(201).json({
        token: createToken(user),
        user,
      });
    }
  );
});

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  db.get(
    `
    SELECT * FROM users
    WHERE email = ?
    `,
    [String(email).toLowerCase()],
    async (error, user) => {
      if (error) {
        return res.status(500).json({ message: "Login failed" });
      }

      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const validPassword = await bcrypt.compare(password, user.password);

      if (!validPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      return res.json({
        token: createToken(user),
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          profileImage: user.profile_image || null,
        },
      });
    }
  );
});

app.get("/api/tasks", authMiddleware, (req, res) => {
  db.all(
    `
    SELECT * FROM tasks
    WHERE user_id = ?
    ORDER BY created_at ASC
    `,
    [req.user.id],
    (error, rows) => {
      if (error) {
        return res.status(500).json({ message: "Failed to fetch tasks" });
      }

      const tasks = rows.map(taskRowToObject);

      return res.json({ tasks });
    }
  );
});

app.put("/api/tasks", authMiddleware, (req, res) => {
  const { tasks } = req.body;

  if (!Array.isArray(tasks)) {
    return res.status(400).json({ message: "Tasks must be an array" });
  }

  db.serialize(() => {
    db.run(`DELETE FROM tasks WHERE user_id = ?`, [req.user.id]);

    const statement = db.prepare(`
      INSERT INTO tasks (
        id,
        user_id,
        title,
        description,
        column_name,
        priority,
        tags,
        deadline,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const task of tasks) {
      statement.run([
        task.id,
        req.user.id,
        task.title,
        task.description || "",
        task.column || "todo",
        task.priority || "medium",
        JSON.stringify(task.tags || []),
        task.deadline || "",
        task.createdAt || Date.now(),
      ]);
    }

    statement.finalize((error) => {
      if (error) {
        return res.status(500).json({ message: "Failed to save tasks" });
      }

      return res.json({ message: "Tasks saved successfully" });
    });
  });
});

app.get("/api/profile", authMiddleware, (req, res) => {
  db.get(
    `
    SELECT id, name, email, profile_image FROM users
    WHERE id = ?
    `,
    [req.user.id],
    (error, user) => {
      if (error || !user) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          profileImage: user.profile_image || null,
        },
      });
    }
  );
});

app.get("/", (req, res) => {
  res.send("Smart Task Manager SQLite API is running");
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
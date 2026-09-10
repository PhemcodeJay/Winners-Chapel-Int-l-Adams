const path = require("path");
const fs = require("fs");
const express = require("express");
const session = require("express-session");

const app = express();
const root = __dirname;
const port = Number(process.env.PORT || 5000);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Session (in-memory, dev only) ---
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-secret-local-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 },
  })
);

// --- In-memory admin credentials (admin / admin123) ---
// Works without a PostgreSQL DATABASE_URL. For a real DB, run start-site.bat
// with DATABASE_URL set.
app.post("/api/login", (req, res) => {
  const { username, password } = req.body || {};
  if (username === "admin" && password === "admin123") {
    req.session.user = { id: 1, username: "admin", name: "System Admin", role: "admin" };
    return res.json(req.session.user);
  }
  return res.status(401).json({ message: "Invalid username or password" });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.sendStatus(200));
});

app.get("/api/user", (req, res) => {
  if (req.session && req.session.user) {
    return res.json(req.session.user);
  }
  return res.status(401).json({ message: "Unauthorized" });
});

// --- Static homepage for visitors at / ---
app.use(express.static(path.join(root, "static")));

// --- Built React admin app at /admin ---
const distPublic = path.join(root, "dist", "public");
app.use("/admin/assets", express.static(path.join(distPublic, "assets")));
app.use("/admin", express.static(distPublic));

app.get("/", (req, res) => {
  res.sendFile(path.join(root, "static", "index.html"));
});

app.get(["/admin", "/admin/*"], (req, res) => {
  const adminIndex = path.join(distPublic, "index.html");
  if (fs.existsSync(adminIndex)) return res.sendFile(adminIndex);
  return res.status(503).send("Admin build not found. Run the build to generate dist/public.");
});

app.listen(port, "127.0.0.1", () => {
  console.log("WCIA site serving on http://127.0.0.1:" + port);
  console.log("Homepage (visitors): http://127.0.0.1:" + port + "/");
  console.log("Admin login:          http://127.0.0.1:" + port + "/admin  (admin / admin123)");
});

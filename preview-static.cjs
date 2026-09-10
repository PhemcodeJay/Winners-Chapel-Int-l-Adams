const path = require("path");
const fs = require("fs");
const express = require("express");

const app = express();
const root = __dirname;
const port = Number(process.env.PORT || 5000);

// Public static homepage for visitors (/)
app.use(express.static(path.join(root, "static")));
// Keep built admin assets available even in preview
app.use("/admin", express.static(path.join(root, "dist", "public")));
app.use("/assets", express.static(path.join(root, "dist", "public", "assets")));

app.get("/", (req, res) => {
  res.sendFile(path.join(root, "static", "index.html"));
});

app.get(["/admin", "/admin/*"], (req, res) => {
  const adminIndex = path.join(root, "dist", "public", "index.html");
  if (fs.existsSync(adminIndex)) return res.sendFile(adminIndex);
  return res
    .status(503)
    .send("Admin app not built yet. Run the dev server or build the client to preview /admin.");
});

app.listen(port, "127.0.0.1", () => {
  console.log("WCIA static preview serving on http://127.0.0.1:" + port);
  console.log("Homepage: http://127.0.0.1:" + port + "/");
  console.log("Admin build (if present): http://127.0.0.1:" + port + "/admin");
});

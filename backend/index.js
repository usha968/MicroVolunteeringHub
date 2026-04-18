const express = require("express");
const cors = require("cors");
const path = require("path");
const session = require("express-session");
const passport = require("passport");
require("dotenv").config();

require("./config/passport"); // we'll create this

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Session (required for passport)
app.use(session({
  secret: process.env.JWT_SECRET,
  resave: false,
  saveUninitialized: false,
}));

app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use("/auth", require("./routes/auth"));
app.use("/tasks", require("./routes/task"));
app.use("/users", require("./routes/user"));
app.use("/api/application", require("./routes/application"));
app.use("/admin", require("./routes/admin"));

app.get("/", (req, res) => {
  res.send("Micro-Volunteering Hub Backend Running");
});

const PORT = process.env.PORT || 5500;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
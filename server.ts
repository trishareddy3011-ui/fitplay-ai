import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";
import db, { initDb } from "./db.js";

dotenv.config();

async function startServer() {
  await initDb();
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Socket.io Logic
  let onlineUsers = 0;
  io.on("connection", (socket) => {
    onlineUsers++;
    io.emit("presence:update", { count: onlineUsers });

    socket.on("workout:completed", (data) => {
      // Broadcast to all other users
      socket.broadcast.emit("activity:new", {
        ...data,
        timestamp: new Date().toISOString()
      });
    });

    socket.on("disconnect", () => {
      onlineUsers = Math.max(0, onlineUsers - 1);
      io.emit("presence:update", { count: onlineUsers });
    });
  });

  // API Routes
  
  // User Routes
  app.get("/api/users/:uid", async (req, res) => {
    try {
      const user = await db("users").where({ uid: req.params.uid }).first();
      if (user) {
        res.json(user);
      } else {
        res.status(404).json({ error: "User not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const { uid, displayName, email, xp, level, streak, lastWorkoutAt, dailyGoal, role } = req.body;
      const existingUser = await db("users").where({ uid }).first();
      
      if (existingUser) {
        await db("users").where({ uid }).update({
          displayName, email, xp, level, streak, lastWorkoutAt, dailyGoal, role,
          updated_at: db.fn.now()
        });
        const updatedUser = await db("users").where({ uid }).first();
        res.json(updatedUser);
      } else {
        await db("users").insert({
          uid, displayName, email, xp: xp || 0, level: level || 1, streak: streak || 0,
          lastWorkoutAt, dailyGoal: dailyGoal || 500, role: role || 'user'
        });
        const newUser = await db("users").where({ uid }).first();
        res.status(201).json(newUser);
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to save user" });
    }
  });

  // Workout Routes
  app.get("/api/users/:uid/workouts", async (req, res) => {
    try {
      const workouts = await db("workouts")
        .where({ userId: req.params.uid })
        .orderBy("createdAt", "desc")
        .limit(req.query.limit ? parseInt(req.query.limit as string) : 100);
      res.json(workouts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch workouts" });
    }
  });

  app.post("/api/users/:uid/workouts", async (req, res) => {
    try {
      const { levelName, exercise, reps, calories, accuracy, duration, createdAt } = req.body;
      await db("workouts").insert({
        userId: req.params.uid,
        levelName, exercise, reps, calories, accuracy, duration, createdAt
      });
      res.status(201).json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to save workout" });
    }
  });

  // Achievement Routes
  app.get("/api/users/:uid/achievements", async (req, res) => {
    try {
      const achievements = await db("achievements")
        .where({ userId: req.params.uid })
        .orderBy("unlockedAt", "desc");
      res.json(achievements);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch achievements" });
    }
  });

  app.post("/api/users/:uid/achievements", async (req, res) => {
    try {
      const { badgeId, badgeName, unlockedAt } = req.body;
      await db("achievements").insert({
        userId: req.params.uid,
        badgeId, badgeName, unlockedAt
      });
      res.status(201).json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to save achievement" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

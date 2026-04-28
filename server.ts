import express, { Request, Response, NextFunction } from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import { Mistral } from "@mistralai/mistralai";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database Setup
const db = new Database("kyro.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const JWT_SECRET = process.env.JWT_SECRET || "kyro_default_secret_777";

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 2344;

  app.use(express.json());

  // Middleware to verify JWT
  const authenticateToken = (req: any, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: "Access denied. No token provided." });

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ error: "Invalid token." });
      req.user = user;
      next();
    });
  };

  // Auth Routes
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: "Missing fields" });

    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const stmt = db.prepare("INSERT INTO users (username, password) VALUES (?, ?)");
      stmt.run(username, hashedPassword);
      res.status(201).json({ message: "Registration successful" });
    } catch (error: any) {
      if (error.code === "SQLITE_CONSTRAINT") {
        return res.status(400).json({ error: "Username already exists" });
      }
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    const { username, password } = req.body;
    const user: any = db.prepare("SELECT * FROM users WHERE username = ?").get(username);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: "24h" });
    res.json({ token, user: { id: user.id, username: user.username } });
  });

  // VPS Setup Data
  app.get("/api/vps/setup", authenticateToken, (req, res) => {
    res.json({
      title: "Kyro Ubuntu VPS Full Optimization",
      steps: [
        { id: 1, cmd: "sudo apt update && sudo apt upgrade -y", desc: "Update system packages and security patches" },
        { id: 2, cmd: "sudo apt install -y build-essential curl git nodejs npm ufw", desc: "Install core developer stack and firewall" },
        { id: 3, cmd: "npm install", desc: "Install project dependencies (Crucial step)" },
        { id: 4, cmd: "sudo ufw allow 22 && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw allow 2344 && sudo ufw enable", desc: "Configure Firewall: Open SSH, Web, and Port 2344" },
        { id: 5, cmd: "curl -fsSL https://get.docker.com -o get-docker.sh && sh get-docker.sh", desc: "Install Docker Engine for containerized workloads" },
        { id: 6, cmd: "sudo npm install -g pm2", desc: "Install PM2 Process Manager for persistent uptime" },
        { id: 7, cmd: "npm run build && pm2 start npm --name 'kyro-app' -- start", desc: "Build and Launch application via PM2" },
        { id: 8, cmd: "curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o cloudflared && chmod +x cloudflared && ./cloudflared tunnel --url http://localhost:2344", desc: "One-click Cloudflare Tunnel: Expose localhost:2344 to a public URL" }
      ],
      scripts: {
        auto_deploy: "wget -qO- https://kyro.ai/setup.sh | bash -s -- --port 2344",
        firewall_status: "sudo ufw status verbose",
        cloudflare_quick: "./cloudflared tunnel --url http://localhost:2344"
      }
    });
  });

  // API Route for Chat
  app.post("/api/chat", authenticateToken, async (req, res) => {
    try {
      const { messages } = req.body;
      const apiKey = process.env.MISTRAL_API_KEY;

      if (!apiKey) {
        return res.status(500).json({ error: "Mistral API Key is missing" });
      }

      const client = new Mistral({ apiKey });

      const specializedMessages = [
        {
          role: "system",
          content: "You are Kyro AI, an elite coding specialist. Provide concise, high-performance code solutions. Emphasize type safety, clean architecture, and modern best practices. Use markdown with syntax highlighting for all code blocks."
        },
        ...messages
      ];

      const chatResponse = await client.chat.complete({
        model: "mistral-tiny",
        messages: specializedMessages,
      });

      res.json(chatResponse);
    } catch (error: any) {
      console.error("Mistral API Error:", error);
      res.status(500).json({ error: error.message || "Failed to communicate with Mistral AI" });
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
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

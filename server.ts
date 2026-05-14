import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import webpush from "web-push";
import dotenv from "dotenv";

dotenv.config();

// In a real app, these should be generated once and stored in .env
// You can generate them with: npx web-push generate-vapid-keys
const vapidKeys = {
  publicKey: process.env.VITE_VAPID_PUBLIC_KEY || "BIhM0QWqI_B_Y2G9X_R_M2DqY-WvGvS5X_T_X_X_X_X_X_X_X_X_X_X_X_X_X_X_X_", // Placeholder
  privateKey: process.env.VAPID_PRIVATE_KEY || "PLACEHOLDER_PRIVATE_KEY"
};

try {
  if (vapidKeys.publicKey && vapidKeys.privateKey) {
    webpush.setVapidDetails(
      "mailto:example@yourdomain.com",
      vapidKeys.publicKey,
      vapidKeys.privateKey
    );
  }
} catch (error) {
  console.error("VAPID initialization failed:", error);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.get("/api/config", (req, res) => {
    res.json({
      vapidPublicKey: vapidKeys.publicKey
    });
  });

  // Simple in-memory subscription store
  const subscriptions = new Set<any>();

  app.post("/api/subscribe", (req, res) => {
    const subscription = req.body;
    subscriptions.add(subscription);
    res.status(201).json({});
  });

  app.post("/api/notify-email", (req, res) => {
    const { title, body, email } = req.body;
    console.log(`[SIMULATED EMAIL] To: ${email} | Subject: ${title} | Body: ${body}`);
    res.json({ success: true, message: "Email simulation successful" });
  });

  app.post("/api/notify", async (req, res) => {
    const { title, body } = req.body;
    const payload = JSON.stringify({ title, body });

    const promises = Array.from(subscriptions).map(sub => 
      webpush.sendNotification(sub, payload).catch(error => {
        console.error("Error sending push notification:", error);
        if (error.statusCode === 410) {
          subscriptions.delete(sub);
        }
      })
    );

    await Promise.all(promises);
    res.status(200).json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false,
      },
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
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

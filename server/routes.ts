import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import bcrypt from "bcrypt";
import { insertUserSchema, insertInventoryItemSchema, insertFileSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
});

// Simple session management
const sessions = new Map<string, { userId: number; expires: Date }>();

function generateSessionId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

function getSession(sessionId: string) {
  const session = sessions.get(sessionId);
  if (!session || session.expires < new Date()) {
    sessions.delete(sessionId);
    return null;
  }
  return session;
}

function requireAuth(req: any, res: any, next: any) {
  const sessionId = req.headers.authorization?.replace("Bearer ", "");
  if (!sessionId) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const session = getSession(sessionId);
  if (!session) {
    return res.status(401).json({ message: "Invalid or expired session" });
  }

  req.userId = session.userId;
  next();
}

function requireAdmin(req: any, res: any, next: any) {
  requireAuth(req, res, async () => {
    const user = await storage.getUser(req.userId);
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }

      const user = await storage.createUser(userData);
      
      // Log activity
      await storage.createActivityLog({
        userId: user.id,
        action: "register",
        resource: "user",
        resourceId: user.id,
        details: `User registered: ${user.email}`,
      });

      res.json({ message: "User created successfully", userId: user.id });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(400).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const sessionId = generateSessionId();
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      sessions.set(sessionId, { userId: user.id, expires });

      // Log activity
      await storage.createActivityLog({
        userId: user.id,
        action: "login",
        resource: "user",
        resourceId: user.id,
        details: `User logged in: ${user.email}`,
      });

      res.json({ 
        sessionId, 
        user: { 
          id: user.id, 
          name: user.name, 
          email: user.email, 
          role: user.role 
        } 
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/logout", requireAuth, async (req, res) => {
    const sessionId = req.headers.authorization?.replace("Bearer ", "");
    if (sessionId) {
      sessions.delete(sessionId);
    }
    res.json({ message: "Logged out successfully" });
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json({ 
        id: user.id, 
        name: user.name, 
        email: user.email, 
        role: user.role 
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get user info" });
    }
  });

  // Inventory routes
  app.get("/api/inventory", requireAuth, async (req, res) => {
    try {
      const items = await storage.getInventoryItems();
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  app.post("/api/inventory", requireAuth, async (req, res) => {
    try {
      const itemData = insertInventoryItemSchema.parse(req.body);
      const item = await storage.createInventoryItem({
        ...itemData,
        createdBy: req.userId,
      });

      // Log activity
      await storage.createActivityLog({
        userId: req.userId,
        action: "create",
        resource: "inventory_item",
        resourceId: item.id,
        details: `Created inventory item: ${item.name}`,
      });

      res.json(item);
    } catch (error) {
      console.error("Create inventory error:", error);
      res.status(400).json({ message: "Failed to create inventory item" });
    }
  });

  app.put("/api/inventory/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const item = await storage.updateInventoryItem(id, updates);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      // Log activity
      await storage.createActivityLog({
        userId: req.userId,
        action: "update",
        resource: "inventory_item",
        resourceId: item.id,
        details: `Updated inventory item: ${item.name}`,
      });

      res.json(item);
    } catch (error) {
      res.status(400).json({ message: "Failed to update inventory item" });
    }
  });

  app.delete("/api/inventory/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const item = await storage.getInventoryItem(id);
      
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      const success = await storage.deleteInventoryItem(id);
      if (!success) {
        return res.status(500).json({ message: "Failed to delete item" });
      }

      // Log activity
      await storage.createActivityLog({
        userId: req.userId,
        action: "delete",
        resource: "inventory_item",
        resourceId: id,
        details: `Deleted inventory item: ${item.name}`,
      });

      res.json({ message: "Item deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete inventory item" });
    }
  });

  // File routes
  app.get("/api/files", requireAuth, async (req, res) => {
    try {
      const files = await storage.getFiles(req.userId);
      res.json(files);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch files" });
    }
  });

  app.post("/api/files/upload", requireAuth, upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { folder = "" } = req.body;
      
      const file = await storage.createFile({
        name: req.file.filename,
        originalName: req.file.originalname,
        path: req.file.path,
        size: req.file.size,
        mimeType: req.file.mimetype,
        folder,
        uploadedBy: req.userId,
      });

      // Log activity
      await storage.createActivityLog({
        userId: req.userId,
        action: "upload",
        resource: "file",
        resourceId: file.id,
        details: `Uploaded file: ${file.originalName}`,
      });

      res.json(file);
    } catch (error) {
      console.error("File upload error:", error);
      res.status(500).json({ message: "Failed to upload file" });
    }
  });

  app.get("/api/files/:id/download", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const file = await storage.getFile(id);
      
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      if (!fs.existsSync(file.path)) {
        return res.status(404).json({ message: "File not found on disk" });
      }

      res.download(file.path, file.originalName);
    } catch (error) {
      res.status(500).json({ message: "Failed to download file" });
    }
  });

  app.delete("/api/files/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const file = await storage.getFile(id);
      
      if (!file) {
        return res.status(404).json({ message: "File not found" });
      }

      // Delete file from disk
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }

      const success = await storage.deleteFile(id);
      if (!success) {
        return res.status(500).json({ message: "Failed to delete file" });
      }

      // Log activity
      await storage.createActivityLog({
        userId: req.userId,
        action: "delete",
        resource: "file",
        resourceId: id,
        details: `Deleted file: ${file.originalName}`,
      });

      res.json({ message: "File deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete file" });
    }
  });

  // Analytics routes
  app.get("/api/analytics/dashboard", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId);
      const inventoryItems = await storage.getInventoryItems();
      const files = await storage.getFiles();
      const lowStockItems = await storage.getLowStockItems();
      const users = user?.role === "admin" ? await storage.getAllUsers() : [];

      const stats = {
        totalItems: inventoryItems.length,
        lowStock: lowStockItems.length,
        filesStored: files.length,
        activeUsers: users.length,
      };

      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get("/api/analytics/inventory-by-category", requireAuth, async (req, res) => {
    try {
      const categoryData = await storage.getInventoryItemsByCategory();
      res.json(categoryData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch category data" });
    }
  });

  app.get("/api/analytics/storage-usage", requireAuth, async (req, res) => {
    try {
      const storageUsage = await storage.getStorageUsageByUser();
      const users = await storage.getAllUsers();
      
      const usageData = users.map(user => ({
        userId: user.id,
        name: user.name,
        usage: storageUsage[user.id] || 0,
      }));

      res.json(usageData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch storage usage" });
    }
  });

  app.get("/api/activity", requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.userId);
      const userId = user?.role === "admin" ? undefined : req.userId;
      const activities = await storage.getActivityLogs(userId, 10);
      res.json(activities);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch activities" });
    }
  });

  // Admin routes
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const usersWithoutPasswords = users.map(user => ({
        ...user,
        password: undefined,
      }));
      res.json(usersWithoutPasswords);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.put("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const user = await storage.updateUser(id, updates);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({ ...user, password: undefined });
    } catch (error) {
      res.status(400).json({ message: "Failed to update user" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

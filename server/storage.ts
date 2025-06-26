import { 
  users, 
  inventoryItems, 
  files, 
  activityLogs,
  type User, 
  type InsertUser,
  type InventoryItem,
  type InsertInventoryItem,
  type File,
  type InsertFile,
  type ActivityLog,
  type InsertActivityLog
} from "@shared/schema";
import bcrypt from "bcrypt";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUser(id: number, updates: Partial<User>): Promise<User | undefined>;
  
  // Inventory operations
  getInventoryItems(): Promise<InventoryItem[]>;
  getInventoryItem(id: number): Promise<InventoryItem | undefined>;
  createInventoryItem(item: InsertInventoryItem & { createdBy: number }): Promise<InventoryItem>;
  updateInventoryItem(id: number, updates: Partial<InventoryItem>): Promise<InventoryItem | undefined>;
  deleteInventoryItem(id: number): Promise<boolean>;
  getInventoryItemsByCategory(): Promise<Record<string, number>>;
  getLowStockItems(threshold?: number): Promise<InventoryItem[]>;
  
  // File operations
  getFiles(userId?: number): Promise<File[]>;
  getFile(id: number): Promise<File | undefined>;
  createFile(file: InsertFile & { uploadedBy: number }): Promise<File>;
  deleteFile(id: number): Promise<boolean>;
  getStorageUsageByUser(): Promise<Record<number, number>>;
  
  // Activity log operations
  createActivityLog(log: InsertActivityLog & { userId: number }): Promise<ActivityLog>;
  getActivityLogs(userId?: number, limit?: number): Promise<ActivityLog[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private inventoryItems: Map<number, InventoryItem>;
  private files: Map<number, File>;
  private activityLogs: Map<number, ActivityLog>;
  private currentUserId: number;
  private currentInventoryId: number;
  private currentFileId: number;
  private currentActivityId: number;

  constructor() {
    this.users = new Map();
    this.inventoryItems = new Map();
    this.files = new Map();
    this.activityLogs = new Map();
    this.currentUserId = 1;
    this.currentInventoryId = 1;
    this.currentFileId = 1;
    this.currentActivityId = 1;

    // Create default admin user
    this.createDefaultAdmin();
  }

  private async createDefaultAdmin() {
    const hashedPassword = await bcrypt.hash("admin123", 10);
    const admin: User = {
      id: this.currentUserId++,
      username: "admin",
      email: "admin@datahive.com",
      password: hashedPassword,
      name: "Administrator",
      role: "admin",
      createdAt: new Date(),
    };
    this.users.set(admin.id, admin);
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const user: User = {
      ...insertUser,
      id: this.currentUserId++,
      password: hashedPassword,
      createdAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Inventory operations
  async getInventoryItems(): Promise<InventoryItem[]> {
    return Array.from(this.inventoryItems.values());
  }

  async getInventoryItem(id: number): Promise<InventoryItem | undefined> {
    return this.inventoryItems.get(id);
  }

  async createInventoryItem(itemData: InsertInventoryItem & { createdBy: number }): Promise<InventoryItem> {
    const item: InventoryItem = {
      ...itemData,
      id: this.currentInventoryId++,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.inventoryItems.set(item.id, item);
    return item;
  }

  async updateInventoryItem(id: number, updates: Partial<InventoryItem>): Promise<InventoryItem | undefined> {
    const item = this.inventoryItems.get(id);
    if (!item) return undefined;
    
    const updatedItem = { ...item, ...updates, updatedAt: new Date() };
    this.inventoryItems.set(id, updatedItem);
    return updatedItem;
  }

  async deleteInventoryItem(id: number): Promise<boolean> {
    return this.inventoryItems.delete(id);
  }

  async getInventoryItemsByCategory(): Promise<Record<string, number>> {
    const items = Array.from(this.inventoryItems.values());
    const categoryCount: Record<string, number> = {};
    
    items.forEach(item => {
      categoryCount[item.category] = (categoryCount[item.category] || 0) + 1;
    });
    
    return categoryCount;
  }

  async getLowStockItems(threshold: number = 10): Promise<InventoryItem[]> {
    return Array.from(this.inventoryItems.values()).filter(item => item.quantity <= threshold);
  }

  // File operations
  async getFiles(userId?: number): Promise<File[]> {
    const allFiles = Array.from(this.files.values());
    if (userId) {
      return allFiles.filter(file => file.uploadedBy === userId);
    }
    return allFiles;
  }

  async getFile(id: number): Promise<File | undefined> {
    return this.files.get(id);
  }

  async createFile(fileData: InsertFile & { uploadedBy: number }): Promise<File> {
    const file: File = {
      ...fileData,
      id: this.currentFileId++,
      uploadedAt: new Date(),
    };
    this.files.set(file.id, file);
    return file;
  }

  async deleteFile(id: number): Promise<boolean> {
    return this.files.delete(id);
  }

  async getStorageUsageByUser(): Promise<Record<number, number>> {
    const files = Array.from(this.files.values());
    const usage: Record<number, number> = {};
    
    files.forEach(file => {
      if (file.uploadedBy) {
        usage[file.uploadedBy] = (usage[file.uploadedBy] || 0) + file.size;
      }
    });
    
    return usage;
  }

  // Activity log operations
  async createActivityLog(logData: InsertActivityLog & { userId: number }): Promise<ActivityLog> {
    const log: ActivityLog = {
      ...logData,
      id: this.currentActivityId++,
      createdAt: new Date(),
    };
    this.activityLogs.set(log.id, log);
    return log;
  }

  async getActivityLogs(userId?: number, limit: number = 50): Promise<ActivityLog[]> {
    let logs = Array.from(this.activityLogs.values());
    
    if (userId) {
      logs = logs.filter(log => log.userId === userId);
    }
    
    return logs
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }
}

export const storage = new MemStorage();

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

    // Create default admin user and sample data
    this.createDefaultAdmin();
    this.createSampleData();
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

  private async createSampleData() {
    // Add sample user
    const hashedPassword = await bcrypt.hash("user123", 10);
    const sampleUser: User = {
      id: this.currentUserId++,
      username: "jdoe",
      email: "john.doe@example.com",
      password: hashedPassword,
      name: "John Doe",
      role: "user",
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
    };
    this.users.set(sampleUser.id, sampleUser);

    // Add sample inventory items
    const sampleItems = [
      {
        name: "MacBook Pro 16-inch",
        description: "Apple MacBook Pro with M2 Pro chip, 16GB RAM, 512GB SSD",
        quantity: 15,
        category: "Electronics",
        tags: ["laptop", "apple", "m2", "professional"],
        metadata: JSON.stringify({ model: "MNWA3", warranty: "2024-12-31" }),
        createdBy: 1,
      },
      {
        name: "Office Chair - Ergonomic",
        description: "High-quality ergonomic office chair with lumbar support",
        quantity: 8,
        category: "Furniture",
        tags: ["chair", "ergonomic", "office"],
        metadata: JSON.stringify({ color: "black", material: "mesh" }),
        createdBy: 1,
      },
      {
        name: "Wireless Mouse",
        description: "Logitech MX Master 3S wireless mouse",
        quantity: 25,
        category: "Electronics",
        tags: ["mouse", "wireless", "logitech"],
        metadata: JSON.stringify({ color: "graphite", battery: "70-day" }),
        createdBy: 2,
      },
      {
        name: "Standing Desk",
        description: "Height adjustable standing desk, 48x30 inches",
        quantity: 3,
        category: "Furniture",
        tags: ["desk", "standing", "adjustable"],
        metadata: JSON.stringify({ height_range: "28-48 inches", color: "white" }),
        createdBy: 1,
      },
      {
        name: "Monitor - 27 inch 4K",
        description: "Dell UltraSharp 27-inch 4K monitor with USB-C",
        quantity: 12,
        category: "Electronics",
        tags: ["monitor", "4k", "dell", "usb-c"],
        metadata: JSON.stringify({ resolution: "3840x2160", ports: "USB-C, HDMI, DP" }),
        createdBy: 2,
      },
      {
        name: "Coffee Machine",
        description: "Commercial grade espresso machine for office break room",
        quantity: 1,
        category: "Office Supplies",
        tags: ["coffee", "espresso", "commercial"],
        metadata: JSON.stringify({ brand: "Breville", capacity: "2L" }),
        createdBy: 1,
      },
      {
        name: "Printer Paper A4",
        description: "High-quality white printer paper, 500 sheets per pack",
        quantity: 45,
        category: "Office Supplies",
        tags: ["paper", "printer", "a4"],
        metadata: JSON.stringify({ weight: "80gsm", brightness: "96%" }),
        createdBy: 2,
      },
      {
        name: "USB-C Hub",
        description: "7-in-1 USB-C hub with HDMI, USB 3.0, SD card reader",
        quantity: 18,
        category: "Electronics",
        tags: ["hub", "usb-c", "hdmi", "adapter"],
        metadata: JSON.stringify({ ports: "7", compatibility: "MacBook, iPad Pro" }),
        createdBy: 1,
      },
      {
        name: "Whiteboard Markers",
        description: "Set of 12 dry-erase markers in assorted colors",
        quantity: 6,
        category: "Office Supplies",
        tags: ["markers", "whiteboard", "dry-erase"],
        metadata: JSON.stringify({ colors: "12", tip: "chisel" }),
        createdBy: 2,
      },
      {
        name: "Desk Lamp LED",
        description: "Adjustable LED desk lamp with touch controls",
        quantity: 20,
        category: "Office Supplies",
        tags: ["lamp", "led", "adjustable", "touch"],
        metadata: JSON.stringify({ brightness: "1000 lux", color_temp: "3000-6500K" }),
        createdBy: 1,
      }
    ];

    for (const itemData of sampleItems) {
      const item: InventoryItem = {
        ...itemData,
        id: this.currentInventoryId++,
        description: itemData.description || null,
        tags: itemData.tags || null,
        metadata: itemData.metadata || null,
        createdBy: itemData.createdBy || null,
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Random date within last 30 days
        updatedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),  // Random date within last 7 days
      };
      this.inventoryItems.set(item.id, item);
    }

    // Add some activity logs
    const activities = [
      { action: "create", resource: "inventory_item", resourceId: 1, details: "Created inventory item: MacBook Pro 16-inch", userId: 1 },
      { action: "create", resource: "inventory_item", resourceId: 3, details: "Created inventory item: Wireless Mouse", userId: 2 },
      { action: "update", resource: "inventory_item", resourceId: 2, details: "Updated inventory item: Office Chair - Ergonomic", userId: 1 },
      { action: "create", resource: "inventory_item", resourceId: 5, details: "Created inventory item: Monitor - 27 inch 4K", userId: 2 },
    ];

    for (const activity of activities) {
      const log: ActivityLog = {
        ...activity,
        id: this.currentActivityId++,
        details: activity.details || null,
        resourceId: activity.resourceId || null,
        userId: activity.userId || null,
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      };
      this.activityLogs.set(log.id, log);
    }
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

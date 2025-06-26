import { apiRequest } from "./queryClient";

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface AuthResponse {
  sessionId: string;
  user: User;
}

class AuthService {
  private sessionId: string | null = null;
  private currentUser: User | null = null;

  constructor() {
    this.sessionId = localStorage.getItem("sessionId");
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await apiRequest("POST", "/api/auth/login", { email, password });
    const data = await response.json();
    
    this.sessionId = data.sessionId;
    this.currentUser = data.user;
    localStorage.setItem("sessionId", data.sessionId);
    
    return data;
  }

  async register(userData: { name: string; email: string; password: string; username: string }): Promise<void> {
    await apiRequest("POST", "/api/auth/register", {
      ...userData,
      role: "user",
    });
  }

  async logout(): Promise<void> {
    if (this.sessionId) {
      try {
        await apiRequest("POST", "/api/auth/logout");
      } catch (error) {
        console.error("Logout error:", error);
      }
    }
    
    this.sessionId = null;
    this.currentUser = null;
    localStorage.removeItem("sessionId");
  }

  async getCurrentUser(): Promise<User | null> {
    if (!this.sessionId) return null;
    
    try {
      const response = await this.authenticatedRequest("GET", "/api/auth/me");
      const user = await response.json();
      this.currentUser = user;
      return user;
    } catch (error) {
      console.error("Get current user error:", error);
      this.logout();
      return null;
    }
  }

  async authenticatedRequest(method: string, url: string, data?: unknown): Promise<Response> {
    if (!this.sessionId) {
      throw new Error("Not authenticated");
    }

    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${this.sessionId}`,
      },
      body: data ? JSON.stringify(data) : undefined,
      credentials: "include",
    });

    if (response.status === 401) {
      this.logout();
      throw new Error("Authentication failed");
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`${response.status}: ${errorText}`);
    }

    return response;
  }

  getSessionId(): string | null {
    return this.sessionId;
  }

  isAuthenticated(): boolean {
    return !!this.sessionId;
  }

  getUser(): User | null {
    return this.currentUser;
  }

  isAdmin(): boolean {
    return this.currentUser?.role === "admin";
  }
}

export const authService = new AuthService();

import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import { 
  BarChart3, 
  Files, 
  Package, 
  Users, 
  Home, 
  LogOut,
  Settings
} from "lucide-react";

export function Navigation() {
  const [location] = useLocation();
  const { user, logout, isAdmin } = useAuth();

  if (!user) return null;

  const navigationItems = [
    { path: "/dashboard", label: "Dashboard", icon: Home },
    { path: "/inventory", label: "Inventory", icon: Package },
    { path: "/files", label: "Files", icon: Files },
    { path: "/analytics", label: "Analytics", icon: BarChart3 },
    ...(isAdmin ? [{ path: "/admin", label: "Admin", icon: Users }] : []),
  ];

  const getUserInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  return (
    <nav className="bg-white gcp-shadow border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <h1 className="text-2xl font-semibold text-gcp-dark">DataHive</h1>
            </div>
            <div className="hidden md:ml-10 md:flex md:space-x-8">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = location === item.path;
                const isAdminItem = item.path === "/admin";
                return (
                  <Link key={item.path} href={item.path}>
                    <Button
                      variant="ghost"
                      className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium transition-colors ${
                        isActive 
                          ? "text-gcp-blue border-b-2 border-gcp-blue" 
                          : "text-gcp-gray hover:text-gcp-blue"
                      } ${isAdminItem ? "bg-orange-50 hover:bg-orange-100" : ""}`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                      {isAdminItem && (
                        <span className="ml-1 px-1.5 py-0.5 text-xs font-semibold bg-orange-200 text-orange-800 rounded-full">
                          ADMIN
                        </span>
                      )}
                    </Button>
                  </Link>
                );
              })}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="text-sm">
                <span className="text-gcp-gray">Welcome, </span>
                <span className="font-medium text-gcp-dark">{user.name}</span>
              </div>
              <Badge 
                variant={user.role === "admin" ? "default" : "secondary"}
                className={user.role === "admin" ? "bg-orange-500 text-white hover:bg-orange-600" : ""}
              >
                {user.role === "admin" ? "ADMIN" : "USER"}
              </Badge>
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-gcp-blue text-white text-sm">
                  {getUserInitials(user.name)}
                </AvatarFallback>
              </Avatar>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="text-gcp-gray hover:text-gcp-red"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

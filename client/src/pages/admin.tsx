import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { authService } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Users, Database, TrendingUp, UserPlus, Edit, Ban } from "lucide-react";

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

interface DashboardStats {
  totalItems: number;
  lowStock: number;
  filesStored: number;
  activeUsers: number;
}

interface StorageUsage {
  userId: number;
  name: string;
  usage: number;
}

export default function Admin() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();

  // Redirect if not admin
  if (!isAdmin) {
    return (
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gcp-dark">Access Denied</h1>
          <p className="text-gcp-gray">You don't have permission to access this page.</p>
        </div>
      </div>
    );
  }

  const { data: users, isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const response = await authService.authenticatedRequest("GET", "/api/admin/users");
      return response.json();
    },
  });

  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ["/api/analytics/dashboard"],
    queryFn: async () => {
      const response = await authService.authenticatedRequest("GET", "/api/analytics/dashboard");
      return response.json();
    },
  });

  const { data: storageData } = useQuery<StorageUsage[]>({
    queryKey: ["/api/analytics/storage-usage"],
    queryFn: async () => {
      const response = await authService.authenticatedRequest("GET", "/api/analytics/storage-usage");
      return response.json();
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, updates }: { userId: number; updates: Partial<User> }) => {
      const response = await authService.authenticatedRequest("PUT", `/api/admin/users/${userId}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Success",
        description: "User updated successfully!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update user.",
        variant: "destructive",
      });
    },
  });

  const getUserInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 GB";
    const gb = bytes / (1024 * 1024 * 1024);
    return `${gb.toFixed(1)} GB`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getUserStorageUsage = (userId: number) => {
    const usage = storageData?.find(data => data.userId === userId);
    return usage ? formatFileSize(usage.usage) : "0 GB";
  };

  const toggleUserRole = (user: User) => {
    const newRole = user.role === "admin" ? "user" : "admin";
    updateUserMutation.mutate({
      userId: user.id,
      updates: { role: newRole },
    });
  };

  // Calculate total storage used
  const totalStorage = storageData?.reduce((total, user) => total + user.usage, 0) || 0;

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gcp-dark">Admin Panel</h1>
          <p className="mt-2 text-gcp-gray">Manage users and platform settings</p>
        </div>
        <Button className="bg-gcp-blue hover:bg-gcp-blue/90 text-white">
          <UserPlus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </div>

      {/* Admin Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="gcp-shadow">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-8 w-8 text-gcp-blue" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gcp-gray">Total Users</p>
                <p className="text-2xl font-semibold text-gcp-dark">
                  {users?.length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="gcp-shadow">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Database className="h-8 w-8 text-gcp-green" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gcp-gray">Total Storage</p>
                <p className="text-2xl font-semibold text-gcp-dark">
                  {formatFileSize(totalStorage)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="gcp-shadow">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUp className="h-8 w-8 text-gcp-yellow" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gcp-gray">Total Items</p>
                <p className="text-2xl font-semibold text-gcp-dark">
                  {stats?.totalItems || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* User Management Table */}
      <Card className="gcp-shadow">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gcp-dark">
            User Management
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {usersLoading ? (
            <div className="p-8 text-center text-gcp-gray">Loading users...</div>
          ) : users && users.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="text-gcp-gray">User</TableHead>
                    <TableHead className="text-gcp-gray">Role</TableHead>
                    <TableHead className="text-gcp-gray">Storage Used</TableHead>
                    <TableHead className="text-gcp-gray">Joined</TableHead>
                    <TableHead className="text-gcp-gray">Status</TableHead>
                    <TableHead className="text-gcp-gray">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center">
                          <Avatar className="h-8 w-8 mr-3">
                            <AvatarFallback className={`text-sm text-white ${
                              user.role === "admin" ? "bg-gcp-blue" : "bg-gcp-green"
                            }`}>
                              {getUserInitials(user.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-medium text-gcp-dark">{user.name}</div>
                            <div className="text-sm text-gcp-gray">{user.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={user.role === "admin" ? "bg-gcp-blue text-white" : "bg-gray-100 text-gcp-gray"}>
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gcp-gray">
                        {getUserStorageUsage(user.id)}
                      </TableCell>
                      <TableCell className="text-sm text-gcp-gray">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-gcp-green text-white">Active</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleUserRole(user)}
                            disabled={updateUserMutation.isPending}
                            className="text-gcp-blue hover:text-gcp-blue/80"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-gcp-red hover:text-gcp-red/80"
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="p-8 text-center text-gcp-gray">No users found.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

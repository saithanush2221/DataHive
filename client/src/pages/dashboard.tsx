import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { authService } from "@/lib/auth";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { 
  Package, 
  AlertTriangle, 
  Files, 
  Users, 
  Plus, 
  Upload, 
  TrendingUp,
  Activity
} from "lucide-react";

interface DashboardStats {
  totalItems: number;
  lowStock: number;
  filesStored: number;
  activeUsers: number;
}

interface ActivityLog {
  id: number;
  action: string;
  resource: string;
  details: string;
  createdAt: string;
}

export default function Dashboard() {
  const { user } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/analytics/dashboard"],
    queryFn: async () => {
      const response = await authService.authenticatedRequest("GET", "/api/analytics/dashboard");
      return response.json();
    },
  });

  const { data: activities, isLoading: activitiesLoading } = useQuery<ActivityLog[]>({
    queryKey: ["/api/activity"],
    queryFn: async () => {
      const response = await authService.authenticatedRequest("GET", "/api/activity");
      return response.json();
    },
  });

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    return `${Math.floor(diffInHours / 24)} days ago`;
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case "create":
        return <Plus className="h-4 w-4 text-gcp-green" />;
      case "upload":
        return <Upload className="h-4 w-4 text-gcp-blue" />;
      case "update":
        return <Activity className="h-4 w-4 text-gcp-yellow" />;
      case "delete":
        return <AlertTriangle className="h-4 w-4 text-gcp-red" />;
      default:
        return <Activity className="h-4 w-4 text-gcp-gray" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gcp-dark">Dashboard</h1>
        <p className="mt-2 text-gcp-gray">Welcome to your DataHive overview</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="gcp-shadow">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Package className="h-8 w-8 text-gcp-blue" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gcp-gray">Total Items</p>
                <p className="text-2xl font-semibold text-gcp-dark">
                  {statsLoading ? "..." : stats?.totalItems || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="gcp-shadow">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertTriangle className="h-8 w-8 text-gcp-yellow" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gcp-gray">Low Stock</p>
                <p className="text-2xl font-semibold text-gcp-dark">
                  {statsLoading ? "..." : stats?.lowStock || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="gcp-shadow">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Files className="h-8 w-8 text-gcp-green" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gcp-gray">Files Stored</p>
                <p className="text-2xl font-semibold text-gcp-dark">
                  {statsLoading ? "..." : stats?.filesStored || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

{user?.role === "admin" && (
          <Card className="gcp-shadow">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Users className="h-8 w-8 text-gcp-blue" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-gcp-gray">Active Users</p>
                  <p className="text-2xl font-semibold text-gcp-dark">
                    {statsLoading ? "..." : stats?.activeUsers || 1}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Recent Activity and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="gcp-shadow">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gcp-dark">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activitiesLoading ? (
                <div className="text-gcp-gray">Loading activities...</div>
              ) : activities && activities.length > 0 ? (
                activities.slice(0, 5).map((activity) => (
                  <div key={activity.id} className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      {getActionIcon(activity.action)}
                    </div>
                    <div>
                      <p className="text-sm text-gcp-dark">{activity.details}</p>
                      <p className="text-xs text-gcp-gray">{formatTimeAgo(activity.createdAt)}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-gcp-gray">No recent activity</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="gcp-shadow">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gcp-dark">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Link href="/inventory">
                <Button
                  variant="outline"
                  className="w-full justify-start text-left p-3 border-gray-200 hover:bg-gray-50"
                >
                  <Plus className="h-4 w-4 mr-3 text-gcp-blue" />
                  <span className="text-gcp-dark">Add New Inventory Item</span>
                </Button>
              </Link>
              <Link href="/files">
                <Button
                  variant="outline"
                  className="w-full justify-start text-left p-3 border-gray-200 hover:bg-gray-50"
                >
                  <Upload className="h-4 w-4 mr-3 text-gcp-green" />
                  <span className="text-gcp-dark">Upload Files</span>
                </Button>
              </Link>
              <Link href="/analytics">
                <Button
                  variant="outline"
                  className="w-full justify-start text-left p-3 border-gray-200 hover:bg-gray-50"
                >
                  <TrendingUp className="h-4 w-4 mr-3 text-gcp-yellow" />
                  <span className="text-gcp-dark">View Analytics</span>
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

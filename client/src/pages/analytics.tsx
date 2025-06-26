import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { authService } from "@/lib/auth";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  BarChart, 
  Bar 
} from "recharts";

interface CategoryData {
  [category: string]: number;
}

interface StorageUsage {
  userId: number;
  name: string;
  usage: number;
}

export default function Analytics() {
  const { data: categoryData } = useQuery<CategoryData>({
    queryKey: ["/api/analytics/inventory-by-category"],
    queryFn: async () => {
      const response = await authService.authenticatedRequest("GET", "/api/analytics/inventory-by-category");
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

  // Transform category data for pie chart
  const pieChartData = categoryData ? Object.entries(categoryData).map(([category, count]) => ({
    name: category,
    value: count,
  })) : [];

  // Mock data for stock levels over time (in a real app, this would come from the API)
  const stockTimeData = [
    { month: "Jan", stock: 1200 },
    { month: "Feb", stock: 1100 },
    { month: "Mar", stock: 1300 },
    { month: "Apr", stock: 1250 },
    { month: "May", stock: 1400 },
    { month: "Jun", stock: 1247 },
  ];

  // Transform storage data for bar chart
  const storageChartData = storageData?.map(user => ({
    name: user.name,
    storage: Math.round(user.usage / (1024 * 1024 * 1024) * 100) / 100, // Convert to GB
  })) || [];

  // Mock upload activity data (in a real app, this would come from the API)
  const uploadActivityData = [
    { day: "Mon", uploads: 12 },
    { day: "Tue", uploads: 19 },
    { day: "Wed", uploads: 15 },
    { day: "Thu", uploads: 25 },
    { day: "Fri", uploads: 22 },
    { day: "Sat", uploads: 18 },
    { day: "Sun", uploads: 16 },
  ];

  const COLORS = ["hsl(207, 90%, 54%)", "hsl(135, 54%, 47%)", "hsl(48, 97%, 50%)", "hsl(4, 81%, 57%)", "hsl(271, 81%, 56%)"];

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gcp-dark">Analytics Dashboard</h1>
        <p className="mt-2 text-gcp-gray">Insights and trends for your inventory and data</p>
      </div>

      {/* Date Range Selector */}
      <Card className="gcp-shadow mb-6">
        <CardContent className="p-6">
          <div className="flex items-center space-x-4">
            <label className="text-sm font-medium text-gcp-dark">Date Range:</label>
            <Select defaultValue="30">
              <SelectTrigger className="w-48 focus:ring-gcp-blue focus:border-gcp-blue">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card className="gcp-shadow">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gcp-dark">
              Inventory by Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        
        <Card className="gcp-shadow">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gcp-dark">
              Stock Levels Over Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stockTimeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="stock" 
                  stroke="hsl(207, 90%, 54%)" 
                  strokeWidth={2}
                  dot={{ fill: "hsl(207, 90%, 54%)" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="gcp-shadow">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gcp-dark">
              Storage Usage by User
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={storageChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => [`${value} GB`, "Storage Used"]} />
                <Bar dataKey="storage" fill="hsl(135, 54%, 47%)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="gcp-shadow">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-gcp-dark">
              Upload Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={uploadActivityData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="uploads" 
                  stroke="hsl(48, 97%, 50%)" 
                  strokeWidth={2}
                  fill="hsl(48, 97%, 50%)"
                  fillOpacity={0.2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

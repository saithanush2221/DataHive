import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AddItemModal } from "@/components/add-item-modal";
import { authService } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Filter } from "lucide-react";

interface InventoryItem {
  id: number;
  name: string;
  description: string;
  quantity: number;
  category: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export default function Inventory() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [stockFilter, setStockFilter] = useState("");

  const { data: items, isLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
    queryFn: async () => {
      const response = await authService.authenticatedRequest("GET", "/api/inventory");
      return response.json();
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: async (id: number) => {
      await authService.authenticatedRequest("DELETE", `/api/inventory/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/dashboard"] });
      toast({
        title: "Success",
        description: "Item deleted successfully!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete item.",
        variant: "destructive",
      });
    },
  });

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) return { label: "Out of Stock", color: "bg-gcp-red" };
    if (quantity <= 10) return { label: "Low Stock", color: "bg-gcp-yellow" };
    return { label: "In Stock", color: "bg-gcp-green" };
  };

  const filteredItems = items?.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !categoryFilter || categoryFilter === "all" || item.category === categoryFilter;
    const matchesStock = !stockFilter || stockFilter === "all" ||
                        (stockFilter === "in-stock" && item.quantity > 10) ||
                        (stockFilter === "low-stock" && item.quantity <= 10 && item.quantity > 0) ||
                        (stockFilter === "out-of-stock" && item.quantity === 0);
    
    return matchesSearch && matchesCategory && matchesStock;
  }) || [];

  const categories = Array.from(new Set(items?.map(item => item.category) || []));

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gcp-dark">Inventory Management</h1>
          <p className="mt-2 text-gcp-gray">Manage your inventory items and stock levels</p>
        </div>
        <Button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-gcp-blue hover:bg-gcp-blue/90 text-white"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Item
        </Button>
      </div>

      {/* Filters and Search */}
      <Card className="gcp-shadow mb-6">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gcp-dark mb-2">Search</label>
              <Input
                placeholder="Search items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="focus:ring-gcp-blue focus:border-gcp-blue"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gcp-dark mb-2">Category</label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="focus:ring-gcp-blue focus:border-gcp-blue">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gcp-dark mb-2">Stock Status</label>
              <Select value={stockFilter} onValueChange={setStockFilter}>
                <SelectTrigger className="focus:ring-gcp-blue focus:border-gcp-blue">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="in-stock">In Stock</SelectItem>
                  <SelectItem value="low-stock">Low Stock</SelectItem>
                  <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("");
                  setStockFilter("");
                }}
              >
                <Filter className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Inventory Table */}
      <Card className="gcp-shadow">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-gcp-gray">Loading inventory...</div>
          ) : filteredItems.length === 0 ? (
            <div className="p-8 text-center text-gcp-gray">
              {items?.length === 0 ? "No inventory items found." : "No items match your filters."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="text-gcp-gray">Item</TableHead>
                    <TableHead className="text-gcp-gray">Category</TableHead>
                    <TableHead className="text-gcp-gray">Quantity</TableHead>
                    <TableHead className="text-gcp-gray">Status</TableHead>
                    <TableHead className="text-gcp-gray">Last Updated</TableHead>
                    <TableHead className="text-gcp-gray">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => {
                    const status = getStockStatus(item.quantity);
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div>
                            <div className="text-sm font-medium text-gcp-dark">{item.name}</div>
                            <div className="text-sm text-gcp-gray">{item.description}</div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-gcp-gray">{item.category}</TableCell>
                        <TableCell className="text-sm text-gcp-dark">{item.quantity}</TableCell>
                        <TableCell>
                          <Badge className={`${status.color} text-white`}>
                            {status.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-gcp-gray">
                          {formatDate(item.updatedAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-gcp-blue hover:text-gcp-blue/80"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-gcp-red hover:text-gcp-red/80"
                              onClick={() => deleteItemMutation.mutate(item.id)}
                              disabled={deleteItemMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AddItemModal open={isAddModalOpen} onOpenChange={setIsAddModalOpen} />
    </div>
  );
}

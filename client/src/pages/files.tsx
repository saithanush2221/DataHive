import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/file-upload";
import { authService } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { 
  Folder, 
  FileText, 
  FileImage, 
  File as FileIcon, 
  Download, 
  Trash2, 
  Grid3X3, 
  List,
  Plus
} from "lucide-react";

interface FileItem {
  id: number;
  name: string;
  originalName: string;
  size: number;
  mimeType: string;
  folder: string;
  uploadedAt: string;
}

export default function Files() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFolder, setSelectedFolder] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const { data: files, isLoading } = useQuery<FileItem[]>({
    queryKey: ["/api/files"],
    queryFn: async () => {
      const response = await authService.authenticatedRequest("GET", "/api/files");
      return response.json();
    },
  });

  const deleteFileMutation = useMutation({
    mutationFn: async (id: number) => {
      await authService.authenticatedRequest("DELETE", `/api/files/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/files"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/dashboard"] });
      toast({
        title: "Success",
        description: "File deleted successfully!",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete file.",
        variant: "destructive",
      });
    },
  });

  const downloadFile = async (fileId: number, fileName: string) => {
    try {
      const response = await fetch(`/api/files/${fileId}/download`, {
        headers: {
          "Authorization": `Bearer ${authService.getSessionId()}`,
        },
      });
      
      if (!response.ok) throw new Error("Download failed");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download file.",
        variant: "destructive",
      });
    }
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith("image/")) {
      return <FileImage className="h-8 w-8 text-gcp-green" />;
    }
    if (mimeType.includes("pdf")) {
      return <FileText className="h-8 w-8 text-gcp-red" />;
    }
    return <FileIcon className="h-8 w-8 text-gcp-blue" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Get unique folders
  const folders = [...new Set(files?.map(file => file.folder).filter(Boolean) || [])];
  
  // Filter files by selected folder
  const filteredFiles = files?.filter(file => 
    selectedFolder === "" || file.folder === selectedFolder
  ) || [];

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gcp-dark">File Management</h1>
        <p className="mt-2 text-gcp-gray">Upload, organize, and manage your files</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* File Tree Sidebar */}
        <div className="lg:col-span-1">
          <Card className="gcp-shadow">
            <CardContent className="p-4">
              <h3 className="text-lg font-semibold text-gcp-dark mb-4">Folders</h3>
              <div className="space-y-2">
                <Button
                  variant={selectedFolder === "" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setSelectedFolder("")}
                >
                  <Folder className="h-4 w-4 mr-2 text-gcp-blue" />
                  All Files
                </Button>
                {folders.map((folder) => (
                  <Button
                    key={folder}
                    variant={selectedFolder === folder ? "default" : "ghost"}
                    className="w-full justify-start"
                    onClick={() => setSelectedFolder(folder)}
                  >
                    <Folder className="h-4 w-4 mr-2 text-gcp-blue" />
                    <span className="text-sm">{folder}</span>
                  </Button>
                ))}
                <Button
                  variant="ghost"
                  className="w-full justify-start text-gcp-blue hover:bg-blue-50"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  <span className="text-sm">New Folder</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main File Area */}
        <div className="lg:col-span-3">
          {/* Upload Area */}
          <div className="mb-6">
            <FileUpload folder={selectedFolder} />
          </div>

          {/* File Grid/List */}
          <Card className="gcp-shadow">
            <CardContent className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gcp-dark">
                  {selectedFolder ? `Files in ${selectedFolder}` : "Recent Files"}
                </h3>
                <div className="flex space-x-2">
                  <Button
                    variant={viewMode === "grid" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("grid")}
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {isLoading ? (
                <div className="text-center text-gcp-gray py-8">Loading files...</div>
              ) : filteredFiles.length === 0 ? (
                <div className="text-center text-gcp-gray py-8">
                  {files?.length === 0 ? "No files uploaded yet." : "No files in this folder."}
                </div>
              ) : viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredFiles.map((file) => (
                    <div key={file.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between mb-3">
                        {getFileIcon(file.mimeType)}
                        <div className="flex space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => downloadFile(file.id, file.originalName)}
                            className="text-gcp-blue hover:text-gcp-blue/80"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteFileMutation.mutate(file.id)}
                            disabled={deleteFileMutation.isPending}
                            className="text-gcp-red hover:text-gcp-red/80"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <h4 className="text-sm font-medium text-gcp-dark mb-1 truncate">
                        {file.originalName}
                      </h4>
                      <p className="text-xs text-gcp-gray mb-2">
                        {formatFileSize(file.size)} • {formatDate(file.uploadedAt)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredFiles.map((file) => (
                    <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        {getFileIcon(file.mimeType)}
                        <div>
                          <p className="text-sm font-medium text-gcp-dark">{file.originalName}</p>
                          <p className="text-xs text-gcp-gray">
                            {formatFileSize(file.size)} • {formatDate(file.uploadedAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => downloadFile(file.id, file.originalName)}
                          className="text-gcp-blue hover:text-gcp-blue/80"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteFileMutation.mutate(file.id)}
                          disabled={deleteFileMutation.isPending}
                          className="text-gcp-red hover:text-gcp-red/80"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

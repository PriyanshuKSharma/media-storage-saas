export type FileCategory =
  | "video"
  | "image"
  | "document"
  | "audio"
  | "archive"
  | "other";

export type CloudinaryResourceType = "video" | "image" | "raw";

export type ShareRole = "viewer" | "downloader" | "commenter" | "editor";

export interface Video {
  id: string;
  title: string;
  description: string | null;
  publicId: string;
  originalSize: string;
  compressedSize: string;
  url: string;
  duration: number;
  userId: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface Folder {
  id: string;
  name: string;
  color: string;
  parentId: string | null;
  userId: string;
  isPublic: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  _count?: {
    items: number;
    children: number;
  };
}

export interface VaultItem {
  id: string;
  name: string;
  description: string | null;
  mimeType: string;
  category: FileCategory | string;
  resourceType: CloudinaryResourceType | string;
  publicId: string;
  url: string;
  originalSize: string;
  compressedSize: string;
  duration: number;
  width: number | null;
  height: number | null;
  folderId: string | null;
  userId: string;
  isStarred: boolean;
  isTrashed: boolean;
  trashedAt: string | Date | null;
  isPublic: boolean;
  shareRole?: ShareRole | string;
  downloads: number;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface CloudinarySignResponse {
  timestamp: number;
  signature: string;
  folder: string;
  apiKey: string;
  cloudName: string;
}

export interface DriveStats {
  totalFiles: number;
  totalFolders: number;
  totalOriginalBytes: number;
  totalCompressedBytes: number;
  averageSavings: number;
  quotaBytes: number;
}

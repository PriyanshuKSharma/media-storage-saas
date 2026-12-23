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

export interface CloudinarySignResponse {
  timestamp: number;
  signature: string;
  folder: string;
  apiKey: string;
  cloudName: string;
}

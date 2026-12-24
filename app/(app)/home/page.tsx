"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { useUser } from "@clerk/nextjs";
import {
  Search,
  UploadCloud,
  FolderPlus,
  LayoutGrid,
  List,
  Folder as FolderIcon,
  ChevronRight,
  HardDrive,
  TrendingDown,
  Files,
  FolderOpen,
  RefreshCw,
  AlertCircle,
  Loader2,
  CheckCircle2,
  X,
  Trash2,
  Pencil,
  Sparkles,
  LogIn,
  Star,
  Globe,
  Lock,
  FolderUp,
} from "lucide-react";
import DriveItemCard from "@/components/DriveItemCard";
import FilePreviewModal from "@/components/FilePreviewModal";
import ShareModal from "@/components/ShareModal";
import {
  CloudinarySignResponse,
  DriveStats,
  FileCategory,
  Folder,
  ShareRole,
  VaultItem,
} from "@/types";
import {
  detectFileCategory,
  detectResourceType,
  formatBytes,
} from "@/lib/format";

type SortKey = "newest" | "oldest" | "name" | "size";

interface UploadJob {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: "uploading" | "saving" | "done" | "error";
  error?: string;
}

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

const categoryPills: Array<{ key: "all" | FileCategory; label: string }> = [
  { key: "all", label: "All Files" },
  { key: "video", label: "Videos" },
  { key: "image", label: "Images" },
  { key: "document", label: "Documents" },
  { key: "audio", label: "Audio" },
  { key: "archive", label: "Archives" },
];

function DriveWorkspaceInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoaded } = useUser();

  const view = searchParams.get("view") || "global";
  const urlFolderId = searchParams.get("folder") || null;
  const actionParam = searchParams.get("action");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [items, setItems] = useState<VaultItem[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [allFolders, setAllFolders] = useState<Folder[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ id: string; name: string }>>([]);
  const [stats, setStats] = useState<DriveStats>({
    totalFiles: 0,
    totalFolders: 0,
    totalOriginalBytes: 0,
    totalCompressedBytes: 0,
    averageSavings: 0,
    quotaBytes: 25 * 1024 * 1024 * 1024,
  });

  const [loading, setLoading] = useState(true);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"all" | FileCategory>("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  const [dragOverlay, setDragOverlay] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadJob[]>([]);
  const [activeItem, setActiveItem] = useState<VaultItem | null>(null);
  const [shareItem, setShareItem] = useState<VaultItem | null>(null);

  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);

  const fetchDrive = useCallback(async () => {
    setLoading(true);
    setError(null);
    setRequiresAuth(false);
    try {
      const [driveRes, foldersRes] = await Promise.all([
        axios.get<{
          items: VaultItem[];
          folders: Folder[];
          breadcrumbs: Array<{ id: string; name: string }>;
          stats: DriveStats;
          requiresAuth?: boolean;
        }>("/api/drive", {
          params: {
            view,
            folderId: urlFolderId || undefined,
            category,
            q: search.trim() || undefined,
            sort: sortBy,
          },
        }),
        axios.get<Folder[]>("/api/folders", { params: { all: "true" } }),
      ]);

      setItems(driveRes.data.items || []);
      setFolders(driveRes.data.folders || []);
      setBreadcrumbs(driveRes.data.breadcrumbs || []);
      if (driveRes.data.stats) setStats(driveRes.data.stats);
      setRequiresAuth(Boolean(driveRes.data.requiresAuth));
      setAllFolders(Array.isArray(foldersRes.data) ? foldersRes.data : []);
    } catch (err) {
      console.error(err);
      setError(
        "Unable to load Nebula Vault Drive. Verify DATABASE_URL and run `npx prisma db push`."
      );
    } finally {
      setLoading(false);
    }
  }, [view, urlFolderId, category, search, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDrive();
    }, search ? 200 : 0);
    return () => clearTimeout(timer);
  }, [fetchDrive, search]);

  useEffect(() => {
    if (actionParam === "upload" && isLoaded) {
      if (!user) {
        router.push("/sign-in?redirect_url=/home");
      } else {
        fileInputRef.current?.click();
        router.replace(view === "global" ? "/home" : `/home?view=${view}`);
      }
    }
  }, [actionParam, isLoaded, user, router, view]);

  const navigateFolder = (folderId: string | null) => {
    const params = new URLSearchParams();
    if (view !== "global") params.set("view", view);
    if (folderId) params.set("folder", folderId);
    const qs = params.toString();
    router.push(qs ? `/home?${qs}` : "/home");
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (!files.length) return;

    if (!user) {
      router.push("/sign-in?redirect_url=/home");
      return;
    }

    for (const file of files) {
      const jobId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      if (file.size > MAX_FILE_SIZE) {
        setUploadQueue((prev) => [
          {
            id: jobId,
            name: file.name,
            size: file.size,
            progress: 0,
            status: "error",
            error: `Exceeds ${formatBytes(MAX_FILE_SIZE)} limit`,
          },
          ...prev,
        ]);
        continue;
      }

      setUploadQueue((prev) => [
        {
          id: jobId,
          name: file.name,
          size: file.size,
          progress: 5,
          status: "uploading",
        },
        ...prev,
      ]);

      try {
        const fileCategory = detectFileCategory(file.type, file.name);
        const resourceType = detectResourceType(fileCategory);

        const signRes = await axios.post<CloudinarySignResponse>(
          "/api/cloudinary-sign",
          { resourceType, scope: "drive", fileSize: file.size }
        );
        const { timestamp, signature, folder, apiKey, cloudName } = signRes.data;

        const cldForm = new FormData();
        cldForm.append("file", file);
        cldForm.append("api_key", apiKey);
        cldForm.append("timestamp", String(timestamp));
        cldForm.append("signature", signature);
        cldForm.append("folder", folder);

        const uploadRes = await axios.post<{
          public_id: string;
          secure_url: string;
          bytes: number;
          duration?: number;
          width?: number;
          height?: number;
        }>(
          `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
          cldForm,
          {
            onUploadProgress: (evt) => {
              if (evt.total) {
                const pct = Math.round((evt.loaded / evt.total) * 100);
                setUploadQueue((prev) =>
                  prev.map((j) => (j.id === jobId ? { ...j, progress: pct } : j))
                );
              }
            },
          }
        );

        setUploadQueue((prev) =>
          prev.map((j) =>
            j.id === jobId ? { ...j, progress: 100, status: "saving" } : j
          )
        );

        await axios.post("/api/drive", {
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          category: fileCategory,
          resourceType,
          publicId: uploadRes.data.public_id,
          url: uploadRes.data.secure_url,
          originalSize: String(file.size),
          compressedSize: String(uploadRes.data.bytes ?? file.size),
          duration: uploadRes.data.duration ?? 0,
          width: uploadRes.data.width ?? null,
          height: uploadRes.data.height ?? null,
          folderId: urlFolderId,
          isPublic: false,
        });

        setUploadQueue((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, status: "done" } : j))
        );
        await fetchDrive();
      } catch (err) {
        console.error("File upload failed:", err);
        setUploadQueue((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? { ...j, status: "error", error: "Upload failed" }
              : j
          )
        );
      }
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    setCreatingFolder(true);
    try {
      await axios.post("/api/folders", {
        name: trimmed,
        parentId: urlFolderId,
        isPublic: false,
      });
      setNewFolderName("");
      setFolderModalOpen(false);
      await fetchDrive();
    } catch (err) {
      console.error("Failed to create folder:", err);
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleRenameFolder = async (folder: Folder) => {
    const next = window.prompt("Rename folder:", folder.name);
    if (!next || !next.trim() || next.trim() === folder.name) return;
    await axios.patch(`/api/folders/${folder.id}`, { name: next.trim() });
    await fetchDrive();
  };

  const handleDeleteFolder = async (folder: Folder) => {
    const ok = window.confirm(
      `Delete folder "${folder.name}"? Files inside will move to Global Drive root.`
    );
    if (!ok) return;
    await axios.delete(`/api/folders/${folder.id}`);
    await fetchDrive();
  };

  const handleUpdateItem = async (
    id: string,
    patch: Partial<{
      name: string;
      isStarred: boolean;
      isPublic: boolean;
      shareRole: ShareRole | string;
      isTrashed: boolean;
      folderId: string | null;
    }>
  ) => {
    const res = await axios.patch<VaultItem>(`/api/drive/${id}`, patch);
    setActiveItem((prev) => (prev?.id === id ? res.data : prev));
    await fetchDrive();
  };

  const handleDeleteForever = async (item: VaultItem) => {
    const ok = window.confirm(
      `Permanently delete "${item.name}" from Nebula Vault and Cloudinary?`
    );
    if (!ok) return;
    await axios.delete(`/api/drive/${item.id}`);
    setActiveItem((prev) => (prev?.id === item.id ? null : prev));
    await fetchDrive();
  };

  const handleToggleSelect = (item: VaultItem) => {
    setSelectedIds((prev) =>
      prev.includes(item.id)
        ? prev.filter((id) => id !== item.id)
        : [...prev, item.id]
    );
  };

  const handleDuplicateItem = async (item: VaultItem) => {
    try {
      await axios.post("/api/drive", {
        name: `Copy of ${item.name}`,
        description: item.description,
        category: item.category,
        mimeType: item.mimeType,
        resourceType: item.resourceType,
        publicId: item.publicId,
        url: item.url,
        originalSize: item.originalSize,
        compressedSize: item.compressedSize,
        duration: item.duration,
        isPublic: item.isPublic,
        folderId: item.folderId,
      });
      await fetchDrive();
    } catch {
      setError("Failed to make a copy of this file.");
    }
  };

  const handleTogglePublicItem = async (item: VaultItem) => {
    try {
      await axios.patch(`/api/drive/${item.id}`, { isPublic: !item.isPublic });
      await fetchDrive();
    } catch {
      setError("Failed to update file visibility.");
    }
  };

  const handleBulkAction = async (
    action: "star" | "public" | "private" | "trash" | "delete"
  ) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(
        selectedIds.map((id) => {
          if (action === "delete") return axios.delete(`/api/drive/${id}`);
          if (action === "star")
            return axios.patch(`/api/drive/${id}`, { isStarred: true });
          if (action === "public")
            return axios.patch(`/api/drive/${id}`, { isPublic: true });
          if (action === "private")
            return axios.patch(`/api/drive/${id}`, { isPublic: false });
          return axios.patch(`/api/drive/${id}`, { isTrashed: true });
        })
      );
      setSelectedIds([]);
      await fetchDrive();
    } catch {
      setError("Some selected items could not be updated.");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleEmptyTrash = async () => {
    if (items.length === 0) return;
    setBulkBusy(true);
    try {
      await Promise.all(items.map((item) => axios.delete(`/api/drive/${item.id}`)));
      setSelectedIds([]);
      await fetchDrive();
    } catch {
      setError("Failed to empty trash.");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleDownload = async (item: VaultItem) => {
    const downloadUrl = `/api/drive/${item.id}/content?download=1`;
    axios.patch(`/api/drive/${item.id}`, { incrementDownload: true }).catch(() => {});
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = item.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const quotaPct = Math.min(
    100,
    Math.round((stats.totalCompressedBytes / stats.quotaBytes) * 1000) / 10
  );
  const estMonthlyInr = Math.round(
    (stats.totalCompressedBytes / (1024 * 1024 * 1024)) *
    0.44 * 84
  ).toLocaleString("en-IN");

  return (
    <div
      className="relative space-y-6"
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer.types.includes("Files")) setDragOverlay(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragOverlay(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOverlay(false);
        if (e.dataTransfer.files?.length) {
          handleUploadFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Hidden Universal File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => {
          if (e.target.files?.length) {
            handleUploadFiles(e.target.files);
            e.target.value = "";
          }
        }}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        {...({ webkitdirectory: "" } as React.InputHTMLAttributes<HTMLInputElement>)}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleUploadFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Full-Page Dropzone Overlay */}
      {dragOverlay && (
        <div
          onDragLeave={() => setDragOverlay(false)}
          className="fixed inset-0 z-50 bg-indigo-950/70 backdrop-blur-xs flex items-center justify-center p-6"
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-dashed border-indigo-400 bg-[#111114]/95 p-10 text-center text-white shadow-2xl">
            <UploadCloud className="w-10 h-10 text-indigo-400 mx-auto" />
            <p className="mt-4 text-base font-semibold">
              Drop files to upload into Nebula Vault
            </p>
            <p className="mt-1 text-xs font-mono text-zinc-400">
              Videos, Images, PDFs, Documents, Audio, ZIPs · Up to 100 MB each
            </p>
          </div>
        </div>
      )}

      {/* 4-Column Full-Width Telemetry Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Global Vault Assets</span>
            <Files className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums tracking-tight">
            {stats.totalFiles}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {stats.totalFolders} {stats.totalFolders === 1 ? "folder" : "folders"} indexed
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Storage Footprint</span>
            <HardDrive className="w-4 h-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums tracking-tight">
            {formatBytes(stats.totalCompressedBytes)}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full"
                style={{ width: `${Math.max(2, quotaPct)}%` }}
              />
            </div>
            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
              {quotaPct}% of 25 GB
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Compression Saved</span>
            <TrendingDown className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums tracking-tight text-emerald-600 dark:text-emerald-400">
            {stats.averageSavings}%
          </p>
          <p className="mt-1 text-xs text-zinc-500 font-mono tabular-nums">
            Raw: {formatBytes(stats.totalOriginalBytes)}
          </p>
        </div>

        <Link
          href="/storage"
          className="group rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] hover:border-indigo-500/50 p-4 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Est. Cloud Cost</span>
            <Sparkles className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums tracking-tight">
            ₹{estMonthlyInr}
            <span className="text-xs font-normal text-zinc-500">/mo</span>
          </p>
          <p className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 group-hover:underline">
            Open FinOps & Costing →
          </p>
        </Link>
      </div>

      {/* Breadcrumbs + Primary Actions Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Breadcrumb Path */}
        <div className="flex items-center flex-wrap gap-1 text-sm">
          <button
            onClick={() => navigateFolder(null)}
            className={`px-2 py-1 rounded-md font-medium transition-colors ${
              breadcrumbs.length === 0
                ? "text-zinc-950 dark:text-zinc-50"
                : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            {view === "my-drive"
              ? "My Drive"
              : view === "starred"
              ? "Starred"
              : view === "recent"
              ? "Recent"
              : view === "trash"
              ? "Trash"
              : "Global Drive"}
          </button>
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={crumb.id}>
              <ChevronRight className="w-4 h-4 text-zinc-400" />
              <button
                onClick={() => navigateFolder(crumb.id)}
                className={`px-2 py-1 rounded-md font-medium transition-colors ${
                  idx === breadcrumbs.length - 1
                    ? "text-zinc-950 dark:text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                {crumb.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Search + Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files, PDFs, videos..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs font-medium focus:outline-none"
            aria-label="Sort items"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="name">Name (A–Z)</option>
            <option value="size">Largest</option>
          </select>

          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-0.5">
            <button
              onClick={() => setLayout("grid")}
              className={`p-1.5 rounded-md transition-colors ${
                layout === "grid"
                  ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setLayout("list")}
              className={`p-1.5 rounded-md transition-colors ${
                layout === "list"
                  ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              }`}
              aria-label="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {view !== "trash" && (
            <>
              <button
                onClick={() => {
                  if (!user) router.push("/sign-in?redirect_url=/home");
                  else setFolderModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] hover:border-zinc-300 dark:hover:border-zinc-700 text-xs font-medium transition-colors"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                New Folder
              </button>

              <button
                onClick={() => {
                  if (!user) router.push("/sign-in?redirect_url=/home");
                  else fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Upload Files
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user) router.push("/sign-in");
                  else folderInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                title="Upload an entire folder"
              >
                <FolderUp className="w-3.5 h-3.5 text-indigo-500" />
                <span className="hidden sm:inline">Folder</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categoryPills.map((pill) => {
          const active = category === pill.key;
          return (
            <button
              key={pill.key}
              onClick={() => setCategory(pill.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                active
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                  : "border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#111114] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100"
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Trash Banner */}
      {view === "trash" && items.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-amber-800 dark:text-amber-200">
            Items in Trash can be restored or permanently removed.
          </span>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={handleEmptyTrash}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Empty Trash ({items.length})
          </button>
        </div>
      )}

      {/* Google Drive-style Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-2 z-20 rounded-xl border border-indigo-500/40 bg-indigo-600 text-white px-4 py-2.5 shadow-lg flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold font-mono">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds(items.map((i) => i.id))}
              className="underline opacity-90 hover:opacity-100"
            >
              Select all ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="opacity-80 hover:opacity-100"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {view !== "trash" ? (
              <>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction("star")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25"
                >
                  <Star className="w-3.5 h-3.5" />
                  Star
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction("public")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Public
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction("private")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Private
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => handleBulkAction("trash")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/80 hover:bg-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Trash
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkAction("delete")}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/80 hover:bg-red-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Forever
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content States */}
      {requiresAuth ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] py-16 px-6 text-center">
          <LogIn className="w-8 h-8 text-indigo-500 mx-auto" />
          <h2 className="mt-4 text-base font-semibold">Sign in to access {view}</h2>
          <p className="mt-1.5 text-sm text-zinc-500 max-w-sm mx-auto">
            Your personal Drive, starred files, and trash are private to your Clerk account.
          </p>
          <Link
            href="/sign-in?redirect_url=/home"
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
          >
            Sign in
          </Link>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] overflow-hidden animate-pulse"
            >
              <div className="aspect-[16/10] bg-zinc-200 dark:bg-zinc-800/70" />
              <div className="p-3.5 space-y-2.5">
                <div className="h-3.5 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-3 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                Drive Sync Required
              </p>
              <p className="text-xs text-zinc-500 mt-0.5">{error}</p>
            </div>
          </div>
          <div className="flex items-center gap-2"><Link href="/connect" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium">Connect & Sync Drive</Link><button
            onClick={fetchDrive}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button></div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Folders Strip */}
          {folders.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-500">
                Folders ({folders.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {folders.map((folder) => {
                  const isFolderOwner = Boolean(user && user.id === folder.userId);
                  return (
                    <div
                      key={folder.id}
                      onClick={() => navigateFolder(folder.id)}
                      className="group cursor-pointer flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-[#111114] hover:border-indigo-500/50 hover:bg-zinc-50/70 dark:hover:bg-[#16161A] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FolderIcon className="w-5 h-5 text-indigo-500 shrink-0 fill-indigo-500/15" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium truncate">
                            {folder.name}
                          </p>
                          <p className="text-[10px] font-mono text-zinc-500">
                            {folder._count?.items ?? 0} files
                          </p>
                        </div>
                      </div>
                      {isFolderOwner && (
                        <div
                          className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => handleRenameFolder(folder)}
                            className="p-1 rounded text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                            title="Rename folder"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteFolder(folder)}
                            className="p-1 rounded text-zinc-400 hover:text-red-500"
                            title="Delete folder"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Files Section */}
          {items.length === 0 && folders.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] py-16 px-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto">
                <FolderOpen className="w-6 h-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold">
                {search
                  ? "No matching files"
                  : view === "trash"
                  ? "Trash is empty"
                  : view === "starred"
                  ? "No starred files yet"
                  : "Drop any file here to start your Global Drive"}
              </h2>
              <p className="mt-1.5 text-sm text-zinc-500 max-w-md mx-auto">
                {search
                  ? "Try clearing your search or category filter."
                  : "Upload videos, images, PDFs, documents, audio, or ZIP archives directly to Cloudinary with instant shareable links."}
              </p>
              {!search && view !== "trash" && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    onClick={() => {
                      if (!user) router.push("/sign-in?redirect_url=/home");
                      else fileInputRef.current?.click();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
                  >
                    <UploadCloud className="w-4 h-4" />
                    Upload Files
                  </button>
                  <button
                    onClick={() => {
                      if (!user) router.push("/sign-in?redirect_url=/home");
                      else setFolderModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <FolderPlus className="w-4 h-4" />
                    Create Folder
                  </button>
                </div>
              )}
            </div>
          ) : items.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-500">
                Files ({items.length})
              </h2>

              {layout === "grid" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {items.map((item) => (
                    <DriveItemCard
                      key={item.id}
                      item={item}
                      layout="grid"
                      isOwner={Boolean(user && user.id === item.userId)}
                      onOpen={setActiveItem}
                      onDownload={handleDownload}
                      onToggleStar={(it) =>
                        handleUpdateItem(it.id, { isStarred: !it.isStarred })
                      }
                      onTrashToggle={(it) =>
                        handleUpdateItem(it.id, { isTrashed: !it.isTrashed })
                      }
                      onDeleteForever={handleDeleteForever}
                      selected={selectedIds.includes(item.id)}
                      onToggleSelect={handleToggleSelect}
                      onDuplicate={handleDuplicateItem}
                      onTogglePublic={handleTogglePublicItem}
                      onShare={(it) => setShareItem(it)}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-12 gap-3 px-4 py-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                    <span className="col-span-6 sm:col-span-5">Name</span>
                    <span className="hidden sm:block col-span-2">Access</span>
                    <span className="col-span-3 sm:col-span-2">Size</span>
                    <span className="hidden md:block col-span-1">Modified</span>
                    <span className="col-span-3 sm:col-span-2 text-right">
                      Actions
                    </span>
                  </div>
                  {items.map((item) => (
                    <DriveItemCard
                      key={item.id}
                      item={item}
                      layout="list"
                      isOwner={Boolean(user && user.id === item.userId)}
                      onOpen={setActiveItem}
                      onDownload={handleDownload}
                      onToggleStar={(it) =>
                        handleUpdateItem(it.id, { isStarred: !it.isStarred })
                      }
                      onTrashToggle={(it) =>
                        handleUpdateItem(it.id, { isTrashed: !it.isTrashed })
                      }
                      onDeleteForever={handleDeleteForever}
                      selected={selectedIds.includes(item.id)}
                      onToggleSelect={handleToggleSelect}
                      onDuplicate={handleDuplicateItem}
                      onTogglePublic={handleTogglePublicItem}
                      onShare={(it) => setShareItem(it)}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : null}
        </div>
      )}

      {/* Create Folder Modal */}
      {folderModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setFolderModalOpen(false)}
        >
          <form
            onSubmit={handleCreateFolder}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">New Folder</h3>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="e.g., Design Assets, Project Docs"
              className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#18181B] text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingFolder || !newFolderName.trim()}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium disabled:opacity-50"
              >
                {creatingFolder ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Floating Google Drive-style Upload Queue Tray */}
      {uploadQueue.length > 0 && (
        <div className="fixed bottom-4 right-4 z-40 w-80 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111114] shadow-2xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-[#18181B]">
            <span className="text-xs font-semibold">
              Uploads ({uploadQueue.filter((j) => j.status === "done").length}/
              {uploadQueue.length})
            </span>
            <button
              onClick={() => setUploadQueue([])}
              className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              aria-label="Clear upload tray"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {uploadQueue.map((job) => (
              <div key={job.id} className="px-4 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium">{job.name}</span>
                  {job.status === "done" ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : job.status === "error" ? (
                    <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  ) : (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500 shrink-0" />
                  )}
                </div>
                {job.status === "error" ? (
                  <p className="text-[11px] text-red-500">{job.error}</p>
                ) : (
                  <div className="w-full h-1 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        job.status === "done" ? "bg-emerald-500" : "bg-indigo-600"
                      }`}
                      style={{ width: `${job.progress}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Universal Preview & Inspector Modal */}
      <FilePreviewModal
        item={activeItem}
        folders={allFolders}
        isOwner={Boolean(user && activeItem && user.id === activeItem.userId)}
        onClose={() => setActiveItem(null)}
        onDownload={handleDownload}
        onUpdate={handleUpdateItem}
        onDeleteForever={handleDeleteForever}
        onOpenShare={(it) => setShareItem(it)}
      />

      <ShareModal
        item={shareItem}
        isOwner={Boolean(user && shareItem && user.id === shareItem.userId)}
        onClose={() => setShareItem(null)}
        onSave={async (id, patch) => {
          await handleUpdateItem(id, patch);
          setShareItem((prev) =>
            prev && prev.id === id ? { ...prev, ...patch } : prev
          );
        }}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <DriveWorkspaceInner />
    </Suspense>
  );
}

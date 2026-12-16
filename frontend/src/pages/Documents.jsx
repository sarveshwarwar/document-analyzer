import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Upload, FileText, Trash2, Download, Search, RefreshCw,
  CheckCircle, AlertCircle, Clock, Loader2, X,
} from "lucide-react";
import { documentsAPI } from "../services/api";
import { formatDistanceToNow, format } from "date-fns";

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

const StatusBadge = ({ status }) => {
  const cfg = {
    completed: { icon: CheckCircle, text: "Ready", cls: "text-green-400 bg-green-900/30 border-green-700/50" },
    processing: { icon: Loader2, text: "Processing", cls: "text-yellow-400 bg-yellow-900/30 border-yellow-700/50", spin: true },
    pending: { icon: Clock, text: "Pending", cls: "text-orange-400 bg-orange-900/30 border-orange-700/50" },
    failed: { icon: AlertCircle, text: "Failed", cls: "text-red-400 bg-red-900/30 border-red-700/50" },
  }[status] || { icon: Clock, text: status, cls: "text-gray-400 bg-gray-800 border-gray-700" };

  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-medium ${cfg.cls}`}>
      <Icon size={12} className={cfg.spin ? "animate-spin" : ""} />
      {cfg.text}
    </span>
  );
};

export default function Documents() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const fileRef = useRef();

  const fetchDocs = () => {
    setLoading(true);
    documentsAPI.list()
      .then((r) => setDocs(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDocs();
    const interval = setInterval(() => {
      // Auto-refresh if any doc is still processing
      setDocs((prev) => {
        const needsRefresh = prev.some(
          (d) => d.processing_status === "pending" || d.processing_status === "processing"
        );
        if (needsRefresh) fetchDocs();
        return prev;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const uploadFiles = async (files) => {
    const allowed = ["pdf", "docx", "doc", "txt"];
    const valid = Array.from(files).filter((f) => {
      const ext = f.name.split(".").pop().toLowerCase();
      return allowed.includes(ext);
    });
    if (valid.length === 0) return alert("Please upload PDF, DOCX, or TXT files only.");

    setUploading(true);
    for (const file of valid) {
      const form = new FormData();
      form.append("file", file);
      try {
        const { data } = await documentsAPI.upload(form);
        setDocs((prev) => [data, ...prev]);
      } catch (err) {
        alert(`Failed to upload ${file.name}: ${err.response?.data?.detail || err.message}`);
      }
    }
    setUploading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this document? This cannot be undone.")) return;
    setDeleting(id);
    try {
      await documentsAPI.delete(id);
      setDocs((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      alert(err.response?.data?.detail || "Delete failed.");
    } finally {
      setDeleting(null);
    }
  };

  const filtered = docs.filter((d) =>
    d.original_filename.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">My Documents</h1>
          <p className="text-gray-400 text-sm mt-0.5">{docs.length} document{docs.length !== 1 ? "s" : ""} uploaded</p>
        </div>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Upload size={16} />
          Upload
        </button>
      </div>

      {/* Upload Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          uploadFiles(e.dataTransfer.files);
        }}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors mb-6 ${
          dragOver ? "border-blue-500 bg-blue-600/10" : "border-gray-700 hover:border-gray-600"
        }`}
      >
        {uploading ? (
          <div className="flex items-center justify-center gap-2 text-blue-400">
            <Loader2 size={20} className="animate-spin" />
            <span className="text-sm">Uploading…</span>
          </div>
        ) : (
          <>
            <Upload size={28} className="mx-auto text-gray-500 mb-2" />
            <p className="text-sm font-medium text-gray-300">
              Drag & drop files here or <span className="text-blue-400">click to browse</span>
            </p>
            <p className="text-xs text-gray-500 mt-1">PDF, DOCX, TXT · Max 20 MB per file</p>
          </>
        )}
        <input
          ref={fileRef}
          type="file"
          multiple
          accept=".pdf,.docx,.doc,.txt"
          className="hidden"
          onChange={(e) => uploadFiles(e.target.files)}
        />
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          type="text"
          placeholder="Search documents…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
        />
        {search && (
          <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
            <X size={14} />
          </button>
        )}
      </div>

      {/* Document List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-gray-800/50 rounded-xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
          <FileText size={36} className="mx-auto text-gray-600 mb-3" />
          <p className="text-gray-400 text-sm">{search ? "No documents match your search." : "No documents yet. Upload your first document above."}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((doc) => (
            <div key={doc.id} className="flex items-center gap-4 bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl p-4 transition-colors">
              <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center shrink-0">
                <FileText size={18} className="text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-medium text-white truncate">{doc.original_filename}</p>
                  <StatusBadge status={doc.processing_status} />
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {formatBytes(doc.file_size)} · {doc.file_type.toUpperCase()} ·{" "}
                  {doc.page_count > 0 ? `${doc.page_count} pages · ` : ""}
                  {format(new Date(doc.uploaded_at), "MMM d, yyyy")}
                </p>
                {doc.error_message && (
                  <p className="text-xs text-red-400 mt-0.5 truncate">{doc.error_message}</p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {doc.processing_status === "completed" && (
                  <Link
                    to={`/documents/${doc.id}`}
                    className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-600/10 rounded-lg transition-colors"
                    title="Open in AI Assistant"
                  >
                    <Search size={15} />
                  </Link>
                )}
                <a
                  href={documentsAPI.download(doc.id)}
                  className="p-2 text-gray-400 hover:text-green-400 hover:bg-green-600/10 rounded-lg transition-colors"
                  title="Download"
                >
                  <Download size={15} />
                </a>
                <button
                  onClick={() => handleDelete(doc.id)}
                  disabled={deleting === doc.id}
                  className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-600/10 rounded-lg transition-colors disabled:opacity-50"
                  title="Delete"
                >
                  {deleting === doc.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

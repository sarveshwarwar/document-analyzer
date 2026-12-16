import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, MessageSquare, CheckCircle, Upload, Plus, ArrowRight, Clock, Zap } from "lucide-react";
import { documentsAPI, conversationsAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { formatDistanceToNow } from "date-fns";

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center mb-3`}>
        <Icon size={20} className="text-white" />
      </div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-sm text-gray-400 mt-0.5">{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [docs, setDocs] = useState([]);
  const [convs, setConvs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([documentsAPI.list(), conversationsAPI.list()])
      .then(([d, c]) => {
        setDocs(d.data);
        setConvs(c.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const processed = docs.filter((d) => d.processing_status === "completed").length;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          Welcome back, {user?.name?.split(" ")[0]} 👋
        </h1>
        <p className="text-gray-400 mt-1 text-sm">
          Here's what's happening with your documents.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon={FileText} label="Total Documents" value={docs.length} color="bg-blue-600" />
        <StatCard icon={CheckCircle} label="Processed" value={processed} color="bg-green-600" />
        <StatCard icon={MessageSquare} label="Conversations" value={convs.length} color="bg-purple-600" />
        <StatCard icon={Clock} label="Pending" value={docs.filter((d) => d.processing_status === "pending" || d.processing_status === "processing").length} color="bg-orange-600" />
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            to="/documents"
            className="flex items-center gap-3 bg-blue-600/10 border border-blue-600/30 hover:bg-blue-600/20 rounded-xl p-4 transition-colors"
          >
            <Upload size={20} className="text-blue-400" />
            <div>
              <p className="text-sm font-medium text-white">Upload Document</p>
              <p className="text-xs text-gray-500">PDF, DOCX, TXT</p>
            </div>
          </Link>
          <Link
            to="/assistant"
            className="flex items-center gap-3 bg-purple-600/10 border border-purple-600/30 hover:bg-purple-600/20 rounded-xl p-4 transition-colors"
          >
            <MessageSquare size={20} className="text-purple-400" />
            <div>
              <p className="text-sm font-medium text-white">Ask AI</p>
              <p className="text-xs text-gray-500">Chat with documents</p>
            </div>
          </Link>
          <Link
            to="/compare"
            className="flex items-center gap-3 bg-green-600/10 border border-green-600/30 hover:bg-green-600/20 rounded-xl p-4 transition-colors"
          >
            <Zap size={20} className="text-green-400" />
            <div>
              <p className="text-sm font-medium text-white">Compare Docs</p>
              <p className="text-xs text-gray-500">Find differences</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Recent Documents</h2>
            <Link to="/documents" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-gray-800/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : docs.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 text-center">
              <FileText size={32} className="text-gray-600 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No documents yet</p>
              <Link to="/documents" className="text-xs text-blue-400 hover:underline mt-1 inline-block">Upload your first document</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {docs.slice(0, 5).map((doc) => (
                <Link
                  key={doc.id}
                  to={`/documents/${doc.id}`}
                  className="flex items-center gap-3 bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl p-3 transition-colors"
                >
                  <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center shrink-0">
                    <FileText size={14} className="text-blue-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{doc.original_filename}</p>
                    <p className="text-xs text-gray-500">
                      {formatDistanceToNow(new Date(doc.uploaded_at), { addSuffix: true })}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${
                    doc.processing_status === "completed"
                      ? "bg-green-900/30 border-green-700/50 text-green-400"
                      : doc.processing_status === "failed"
                      ? "bg-red-900/30 border-red-700/50 text-red-400"
                      : "bg-yellow-900/30 border-yellow-700/50 text-yellow-400"
                  }`}>
                    {doc.processing_status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Conversations */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Recent Conversations</h2>
            <Link to="/history" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-gray-800/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : convs.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 text-center">
              <MessageSquare size={32} className="text-gray-600 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No conversations yet</p>
              <Link to="/assistant" className="text-xs text-blue-400 hover:underline mt-1 inline-block">Start a conversation</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {convs.slice(0, 5).map((conv) => (
                <div
                  key={conv.id}
                  className="flex items-center gap-3 bg-gray-900 border border-gray-800 rounded-xl p-3"
                >
                  <div className="w-8 h-8 bg-purple-600/20 rounded-lg flex items-center justify-center shrink-0">
                    <MessageSquare size={14} className="text-purple-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{conv.title}</p>
                    <p className="text-xs text-gray-500">
                      {conv.message_count} messages · {formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { MessageSquare, Trash2, Loader2, Clock } from "lucide-react";
import { conversationsAPI } from "../services/api";
import { formatDistanceToNow } from "date-fns";

export default function History() {
  const [convs, setConvs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [detail, setDetail] = useState({});

  useEffect(() => {
    conversationsAPI.list()
      .then((r) => setConvs(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggle = async (id) => {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!detail[id]) {
      try {
        const { data } = await conversationsAPI.get(id);
        setDetail((d) => ({ ...d, [id]: data.messages }));
      } catch {}
    }
  };

  const deleteConv = async (id) => {
    if (!window.confirm("Delete this conversation?")) return;
    setDeleting(id);
    try {
      await conversationsAPI.delete(id);
      setConvs((c) => c.filter((x) => x.id !== id));
      if (expanded === id) setExpanded(null);
    } catch {}
    finally { setDeleting(null); }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Conversation History</h1>
        <p className="text-gray-400 text-sm mt-0.5">{convs.length} conversation{convs.length !== 1 ? "s" : ""}</p>
      </div>

      {loading ? (
        <div className="space-y-3">{[1,2,3].map((i) => <div key={i} className="h-14 bg-gray-800/50 rounded-xl animate-pulse" />)}</div>
      ) : convs.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
          <MessageSquare size={36} className="mx-auto text-gray-600 mb-3" />
          <p className="text-gray-400 text-sm">No conversations yet.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {convs.map((conv) => (
            <div key={conv.id} className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div
                className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-800/50 transition-colors"
                onClick={() => toggle(conv.id)}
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
                <button
                  onClick={(e) => { e.stopPropagation(); deleteConv(conv.id); }}
                  disabled={deleting === conv.id}
                  className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  {deleting === conv.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                </button>
              </div>

              {expanded === conv.id && (
                <div className="border-t border-gray-800 px-4 py-3 space-y-3 max-h-80 overflow-y-auto">
                  {!detail[conv.id] ? (
                    <div className="flex justify-center py-4"><Loader2 size={20} className="animate-spin text-blue-400" /></div>
                  ) : detail[conv.id].length === 0 ? (
                    <p className="text-xs text-gray-500 text-center py-2">No messages</p>
                  ) : (
                    detail[conv.id].map((msg) => (
                      <div key={msg.id} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${
                          msg.role === "user" ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-200"
                        }`}>
                          {msg.content}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

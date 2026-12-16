import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, FileText, Send, Loader2, Copy, Check,
  BookOpen, AlertCircle, Lightbulb, List, HelpCircle,
  FileSearch, Zap,
} from "lucide-react";
import { documentsAPI, aiAPI } from "../services/api";
import ReactMarkdown from "react-markdown";

const TOOLS = [
  { id: "summarize", label: "Summarize", icon: FileText },
  { id: "keypoints", label: "Key Points", icon: List },
  { id: "questions", label: "Q&A", icon: HelpCircle },
  { id: "explain", label: "Explain Simply", icon: Lightbulb },
];

function Message({ msg }) {
  const [copied, setCopied] = useState(false);
  const isUser = msg.role === "user";
  const copy = () => {
    navigator.clipboard.writeText(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shrink-0 mt-1">
          <BookOpen size={14} className="text-white" />
        </div>
      )}
      <div className={`max-w-[80%]`}>
        <div className={`rounded-2xl px-4 py-3 ${isUser ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-100"}`}>
          {isUser ? (
            <p className="text-sm">{msg.content}</p>
          ) : (
            <div className="text-sm prose prose-invert prose-sm max-w-none">
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            </div>
          )}
        </div>
        {msg.sources?.length > 0 && (
          <div className="mt-2 space-y-1">
            {msg.sources.map((s, i) => (
              <div key={i} className="text-xs bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5">
                <span className="text-blue-400 font-medium">{s.page ? `Page ${s.page}` : `Chunk ${s.chunk_index}`}</span>
                <span className="text-gray-500 ml-2">{s.text_preview?.substring(0, 100)}…</span>
              </div>
            ))}
          </div>
        )}
        {!isUser && (
          <button onClick={copy} className="mt-1 flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors">
            {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function DocumentWorkspace() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [toolLoading, setToolLoading] = useState(null);
  const [convId, setConvId] = useState(null);
  const [error, setError] = useState("");
  const [docLoading, setDocLoading] = useState(true);
  const bottomRef = useRef();

  useEffect(() => {
    documentsAPI.get(id)
      .then((r) => setDoc(r.data))
      .catch(() => navigate("/documents"))
      .finally(() => setDocLoading(false));
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, toolLoading]);

  const addAIMessage = (content) => {
    setMessages((m) => [...m, { role: "assistant", content, sources: [] }]);
  };

  const runTool = async (toolId) => {
    if (!doc || toolLoading || loading) return;
    setToolLoading(toolId);
    setError("");
    try {
      let result;
      if (toolId === "summarize") result = await aiAPI.summarize(doc.id, "medium");
      else if (toolId === "keypoints") result = await aiAPI.keyPoints(doc.id);
      else if (toolId === "questions") result = await aiAPI.generateQuestions(doc.id);
      else if (toolId === "explain") result = await aiAPI.explain(doc.id);
      addAIMessage(result.data.result);
    } catch (err) {
      setError(err.response?.data?.detail || "Tool failed.");
    } finally {
      setToolLoading(null);
    }
  };

  const sendMessage = async (text) => {
    if (!text.trim() || loading || !doc) return;
    setError("");
    setMessages((m) => [...m, { role: "user", content: text, sources: [] }]);
    setInput("");
    setLoading(true);
    try {
      const { data } = await aiAPI.chat({ document_id: doc.id, question: text, conversation_id: convId });
      setConvId(data.conversation_id);
      setMessages((m) => [...m, { role: "assistant", content: data.answer, sources: data.sources }]);
    } catch (err) {
      let detail = "Chat failed. Check backend is running.";
      if (err.code === "ECONNABORTED") detail = "Request timed out — try again.";
      else if (err.response?.data?.detail) {
        const d = err.response.data.detail;
        detail = Array.isArray(d) ? d.map((x) => x.msg).join(", ") : String(d);
      } else if (err.message) detail = err.message;
      setError(detail);
      setMessages((m) => m.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  if (docLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 size={32} className="animate-spin text-blue-400" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen max-h-screen">
      {/* Header */}
      <div className="border-b border-gray-800 px-6 py-4 flex items-center gap-4 shrink-0">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center">
          <FileText size={16} className="text-blue-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{doc?.original_filename}</p>
          <p className="text-xs text-gray-500">
            {doc?.page_count > 0 ? `${doc.page_count} pages · ` : ""}
            {doc?.chunk_count} chunks indexed
          </p>
        </div>
      </div>

      {/* Tool Bar */}
      <div className="border-b border-gray-800 px-6 py-3 flex gap-2 shrink-0 overflow-x-auto">
        {TOOLS.map(({ id: tid, label, icon: Icon }) => (
          <button
            key={tid}
            onClick={() => runTool(tid)}
            disabled={!!toolLoading || loading}
            className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 border border-gray-700 rounded-lg text-xs text-gray-300 whitespace-nowrap transition-colors"
          >
            {toolLoading === tid ? <Loader2 size={12} className="animate-spin" /> : <Icon size={12} />}
            {label}
          </button>
        ))}
      </div>

      {/* Chat */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <FileSearch size={40} className="mx-auto text-gray-600 mb-3" />
            <p className="text-gray-400 text-sm">Ask a question or use a tool above</p>
            <div className="mt-4 grid grid-cols-2 gap-2 max-w-sm mx-auto">
              {["What is this document about?", "List the main topics", "What are the conclusions?", "Find key dates and facts"].map((q) => (
                <button key={q} onClick={() => sendMessage(q)}
                  className="text-left bg-gray-900 hover:bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-xs text-gray-300 transition-colors">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((msg, i) => <Message key={i} msg={msg} />)}
        {(loading || toolLoading) && (
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shrink-0">
              <BookOpen size={14} className="text-white" />
            </div>
            <div className="bg-gray-800 rounded-2xl px-4 py-3 flex gap-1">
              {[0, 150, 300].map((d) => (
                <span key={d} className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />
              ))}
            </div>
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 bg-red-900/30 border border-red-700/50 rounded-xl px-4 py-3 text-sm text-red-400">
            <AlertCircle size={16} /> {error}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-800 px-6 py-4 shrink-0">
        <div className="flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage(input)}
            placeholder="Ask a question about this document…"
            disabled={loading || !!toolLoading}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading || !!toolLoading}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-3 rounded-xl transition-colors"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}

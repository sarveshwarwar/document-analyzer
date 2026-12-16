import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Send, FileText, Loader2, Copy, Check, ChevronDown,
  Lightbulb, AlertCircle, BookOpen, List, HelpCircle,
} from "lucide-react";
import { documentsAPI, aiAPI } from "../services/api";
import ReactMarkdown from "react-markdown";

const SUGGESTED = [
  "What is this document about?",
  "Summarize the main points",
  "What are the key findings?",
  "List the most important facts",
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
      <div className={`max-w-[80%] ${isUser ? "order-first" : ""}`}>
        <div className={`rounded-2xl px-4 py-3 ${
          isUser ? "bg-blue-600 text-white ml-auto" : "bg-gray-800 text-gray-100"
        }`}>
          {isUser ? (
            <p className="text-sm">{msg.content}</p>
          ) : (
            <div className="text-sm prose prose-invert prose-sm max-w-none">
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Sources */}
        {msg.sources && msg.sources.length > 0 && (
          <div className="mt-2 space-y-1">
            {msg.sources.map((s, i) => (
              <div key={i} className="text-xs bg-gray-900 border border-gray-700 rounded-lg px-3 py-2">
                <span className="text-blue-400 font-medium">
                  {s.page ? `Page ${s.page}` : `Chunk ${s.chunk_index}`}
                </span>
                <span className="text-gray-500 ml-2 line-clamp-1">{s.text_preview}</span>
              </div>
            ))}
          </div>
        )}

        {!isUser && (
          <button
            onClick={copy}
            className="mt-1 flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors"
          >
            {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AIAssistant() {
  const [docs, setDocs] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [convId, setConvId] = useState(null);
  const [error, setError] = useState("");
  const bottomRef = useRef();

  useEffect(() => {
    documentsAPI.list().then((r) => {
      const ready = r.data.filter((d) => d.processing_status === "completed");
      setDocs(ready);
      if (ready.length > 0) setSelectedDoc(ready[0]);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const changeDoc = (doc) => {
    setSelectedDoc(doc);
    setMessages([]);
    setConvId(null);
    setError("");
  };

  const sendMessage = async (text) => {
    if (!text.trim() || !selectedDoc || loading) return;
    setError("");
    const userMsg = { role: "user", content: text, sources: [] };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const { data } = await aiAPI.chat({
        document_id: selectedDoc.id,
        question: text,
        conversation_id: convId,
      });
      setConvId(data.conversation_id);
      setMessages((m) => [...m, {
        role: "assistant",
        content: data.answer,
        sources: data.sources,
      }]);
    } catch (err) {
      let detail = "Something went wrong. Check that the backend is running.";
      if (err.code === "ECONNABORTED") detail = "Request timed out. The AI is taking too long — try again.";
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

  return (
    <div className="flex flex-col h-screen max-h-screen">
      {/* Header */}
      <div className="border-b border-gray-800 px-6 py-4 flex items-center gap-4 shrink-0">
        <div>
          <h1 className="text-lg font-bold text-white">AI Assistant</h1>
          <p className="text-xs text-gray-400">Ask questions about your documents</p>
        </div>
        {docs.length > 0 ? (
          <div className="ml-auto relative">
            <select
              value={selectedDoc?.id || ""}
              onChange={(e) => {
                const doc = docs.find((d) => d.id === parseInt(e.target.value));
                if (doc) changeDoc(doc);
              }}
              className="bg-gray-800 border border-gray-700 text-sm text-white rounded-lg px-3 py-2 pr-8 appearance-none focus:outline-none focus:border-blue-500"
            >
              {docs.map((d) => (
                <option key={d.id} value={d.id}>{d.original_filename}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        ) : (
          <Link to="/documents" className="ml-auto text-sm text-blue-400 hover:text-blue-300">
            Upload a document first →
          </Link>
        )}
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <BookOpen size={40} className="mx-auto text-gray-600 mb-3" />
            <p className="text-gray-400 text-sm font-medium">
              {selectedDoc ? `Chatting with: ${selectedDoc.original_filename}` : "Select a document to begin"}
            </p>
            {selectedDoc && (
              <div className="mt-6 grid grid-cols-2 gap-2 max-w-md mx-auto">
                {SUGGESTED.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="text-left bg-gray-900 hover:bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-xs text-gray-300 transition-colors"
                  >
                    <Lightbulb size={12} className="text-yellow-500 inline mr-1" />
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((msg, i) => <Message key={i} msg={msg} />)}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shrink-0">
              <BookOpen size={14} className="text-white" />
            </div>
            <div className="bg-gray-800 rounded-2xl px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 bg-red-900/30 border border-red-700/50 rounded-xl px-4 py-3 text-sm text-red-400">
            <AlertCircle size={16} />
            {error}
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
            placeholder={selectedDoc ? "Ask anything about the document…" : "Select a document first"}
            disabled={!selectedDoc || loading}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || !selectedDoc || loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-3 rounded-xl transition-colors"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}

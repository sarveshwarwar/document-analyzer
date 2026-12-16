import { useState, useEffect } from "react";
import { GitCompare, Loader2, AlertCircle, ChevronDown } from "lucide-react";
import { documentsAPI, aiAPI } from "../services/api";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";

export default function Comparison() {
  const [docs, setDocs] = useState([]);
  const [doc1, setDoc1] = useState("");
  const [doc2, setDoc2] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    documentsAPI.list().then((r) => {
      setDocs(r.data.filter((d) => d.processing_status === "completed"));
    });
  }, []);

  const compare = async () => {
    if (!doc1 || !doc2 || doc1 === doc2) return;
    setError("");
    setResult("");
    setLoading(true);
    try {
      const { data } = await aiAPI.compare(parseInt(doc1), parseInt(doc2));
      setResult(data.result);
    } catch (err) {
      setError(err.response?.data?.detail || "Comparison failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Document Comparison</h1>
        <p className="text-gray-400 text-sm mt-0.5">Compare two documents and find similarities and differences</p>
      </div>

      {docs.length < 2 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-10 text-center">
          <GitCompare size={36} className="mx-auto text-gray-600 mb-3" />
          <p className="text-gray-400 text-sm">You need at least 2 processed documents to compare.</p>
          <Link to="/documents" className="text-blue-400 text-sm hover:text-blue-300 mt-2 inline-block">
            Upload documents →
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            {[{ val: doc1, set: setDoc1, label: "Document 1" }, { val: doc2, set: setDoc2, label: "Document 2" }].map(({ val, set, label }) => (
              <div key={label}>
                <label className="block text-sm text-gray-400 mb-1.5">{label}</label>
                <div className="relative">
                  <select
                    value={val}
                    onChange={(e) => set(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 text-sm text-white rounded-lg px-3 py-2.5 pr-8 appearance-none focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Select document…</option>
                    {docs.map((d) => (
                      <option key={d.id} value={d.id}>{d.original_filename}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={compare}
            disabled={!doc1 || !doc2 || doc1 === doc2 || loading}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors mb-6"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <GitCompare size={16} />}
            {loading ? "Comparing…" : "Compare Documents"}
          </button>

          {error && (
            <div className="flex items-center gap-2 bg-red-900/30 border border-red-700/50 rounded-xl px-4 py-3 text-sm text-red-400 mb-4">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          {result && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Comparison Results</h2>
              <div className="text-sm prose prose-invert prose-sm max-w-none">
                <ReactMarkdown>{result}</ReactMarkdown>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

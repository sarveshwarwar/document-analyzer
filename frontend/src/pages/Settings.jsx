import { useAuth } from "../context/AuthContext";
import { User, Mail, Calendar, Shield } from "lucide-react";
import { format } from "date-fns";

export default function Settings() {
  const { user } = useAuth();

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-gray-400 text-sm mt-0.5">Account information and preferences</p>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-4">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Account</h2>
        <div className="space-y-4">
          {[
            { icon: User, label: "Full Name", value: user?.name },
            { icon: Mail, label: "Email Address", value: user?.email },
            { icon: Calendar, label: "Member Since", value: user?.created_at ? format(new Date(user.created_at), "MMMM d, yyyy") : "" },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gray-800 rounded-lg flex items-center justify-center">
                <Icon size={16} className="text-gray-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">{label}</p>
                <p className="text-sm text-white font-medium">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Supported File Types</h2>
        <div className="grid grid-cols-3 gap-3">
          {[
            { ext: "PDF", desc: "Portable Document Format", color: "text-red-400 bg-red-900/20 border-red-700/30" },
            { ext: "DOCX", desc: "Microsoft Word Document", color: "text-blue-400 bg-blue-900/20 border-blue-700/30" },
            { ext: "TXT", desc: "Plain Text File", color: "text-green-400 bg-green-900/20 border-green-700/30" },
          ].map(({ ext, desc, color }) => (
            <div key={ext} className={`border rounded-xl p-3 ${color}`}>
              <p className="text-sm font-bold">{ext}</p>
              <p className="text-xs opacity-70 mt-0.5">{desc}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-3">Maximum file size: 20 MB per document</p>
      </div>
    </div>
  );
}

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import DocumentWorkspace from "./pages/DocumentWorkspace";
import AIAssistant from "./pages/AIAssistant";
import Comparison from "./pages/Comparison";
import History from "./pages/History";
import Settings from "./pages/Settings";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout>
                  <Navigate to="/dashboard" replace />
                </Layout>
              </ProtectedRoute>
            }
          />

          {[
            { path: "/dashboard", element: <Dashboard /> },
            { path: "/documents", element: <Documents /> },
            { path: "/documents/:id", element: <DocumentWorkspace /> },
            { path: "/assistant", element: <AIAssistant /> },
            { path: "/compare", element: <Comparison /> },
            { path: "/history", element: <History /> },
            { path: "/settings", element: <Settings /> },
          ].map(({ path, element }) => (
            <Route
              key={path}
              path={path}
              element={
                <ProtectedRoute>
                  <Layout>{element}</Layout>
                </ProtectedRoute>
              }
            />
          ))}

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

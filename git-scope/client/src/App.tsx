import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import { RepoListPage } from "./pages/RepoListPage";
import { RepoSetupPage } from "./pages/RepoSetupPage";
import { SprintDashboardPage } from "./pages/SprintDashboardPage";
import { StudentProfilePage } from "./pages/StudentProfilePage";

function Nav() {
  const location = useLocation();
  return (
    <nav className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-6">
      <Link to="/" className="font-bold text-blue-700 text-lg tracking-tight">
        GitScope
      </Link>
      <Link
        to="/"
        className={`text-sm ${location.pathname === "/" ? "text-blue-600 font-semibold" : "text-gray-500 hover:text-gray-700"}`}
      >
        Repositories
      </Link>
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Nav />
        <Routes>
          <Route path="/" element={<RepoListPage />} />
          <Route path="/repos/new" element={<RepoSetupPage />} />
          <Route path="/repos/:repoId" element={<SprintDashboardPage />} />
          <Route path="/repos/:repoId/students/:githubLogin" element={<StudentProfilePage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

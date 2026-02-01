import "@/App.css";
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { Youtube, Brain, FileText, Settings, LayoutDashboard, Sun, Moon, Target, Bell, ScrollText, Sparkles, LogOut, Loader2, Shield, Search, Square } from "lucide-react";
import { useState, useEffect, lazy, Suspense } from "react";
import axios from "axios";
import LandingPage from "@/pages/LandingPage";
import PasswordGate from "@/components/PasswordGate";

// Lazy load dashboard pages for faster initial load
const HomePage = lazy(() => import("@/pages/HomePage"));
const ChannelsPage = lazy(() => import("@/pages/ChannelsPage"));
const SignalMemoryPage = lazy(() => import("@/pages/SignalMemoryPage"));
const BriefsPage = lazy(() => import("@/pages/BriefsPage"));
const ScriptsPage = lazy(() => import("@/pages/ScriptsPage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const ContentGapsPage = lazy(() => import("@/pages/ContentGapsPage"));
const AlertsPage = lazy(() => import("@/pages/AlertsPage"));
const SignalsPage = lazy(() => import("@/pages/SignalsPage"));
const AdminPage = lazy(() => import("@/pages/AdminPage"));

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

// Set default axios timeout to prevent hanging requests
axios.defaults.timeout = 60000; // 60 seconds for LLM operations

// Set up axios interceptor to include user email in all requests
// Uses sessionStorage for tab-specific sessions (prevents cross-tab user collisions)
axios.interceptors.request.use((config) => {
  const userEmail = sessionStorage.getItem("drishti_user_email") || "";
  if (userEmail && userEmail.includes("@")) {
    config.headers["X-User-Email"] = userEmail;
  } else {
    // No valid email - user needs to re-login
    console.warn("No valid user email in sessionStorage - API calls may fail");
  }
  return config;
});

// Handle axios errors globally
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      console.error('Request timeout - operation took too long');
    } else if (!error.response) {
      console.error('Network error - server may be unreachable');
    }
    return Promise.reject(error);
  }
);

// Logout function - clears sessionStorage (tab-specific)
export const handleLogout = () => {
  sessionStorage.removeItem("drishti_access");
  sessionStorage.removeItem("drishti_user_email");
  window.location.href = "/app";
};

// Navigation structure with workflow-based grouping
const navSections = [
  {
    items: [
      { path: "/app", icon: LayoutDashboard, label: "Overview" },
    ]
  },
  {
    header: "RESEARCH",
    items: [
      { path: "/app/channels", icon: Youtube, label: "Channels" },
      { path: "/app/signal-memory", icon: Search, label: "Run Analysis" },
    ]
  },
  {
    header: "INSIGHTS",
    items: [
      { path: "/app/signals", icon: Sparkles, label: "Patterns" },
      { path: "/app/content-gaps", icon: Square, label: "White Space" },
    ]
  },
  {
    header: "ACTION",
    items: [
      { path: "/app/briefs", icon: FileText, label: "Briefs" },
      { path: "/app/scripts", icon: ScrollText, label: "Scripts" },
    ]
  },
  {
    items: [
      { path: "/app/alerts", icon: Bell, label: "Alerts", hasBadge: true },
      { path: "/app/settings", icon: Settings, label: "Settings" },
      { path: "/app/admin", icon: Shield, label: "Admin", adminOnly: true },
    ]
  }
];

const ADMIN_EMAIL = "piyushshinde6@gmail.com";

function Sidebar({ theme, toggleTheme, alertCount }) {
  const currentUserEmail = sessionStorage.getItem("drishti_user_email") || "";
  const isAdmin = currentUserEmail === ADMIN_EMAIL;
  
  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-[#030303] border-r border-white/5 flex flex-col z-40">
      <div className="p-5 border-b border-white/5">
        <a href="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <span className="text-white text-sm font-bold">D</span>
          </div>
          <div>
            <h1 className="text-sm font-semibold text-white">Drishti</h1>
            <p className="text-[10px] text-zinc-500">Clarity before action</p>
          </div>
        </a>
      </div>
      
      <nav className="flex-1 p-3 overflow-y-auto">
        {navSections.map((section, sectionIdx) => (
          <div key={sectionIdx} className={section.header ? "mt-4" : ""}>
            {section.header && (
              <p className="px-3 py-2 text-[10px] font-semibold tracking-wider text-zinc-600 uppercase">
                {section.header}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items
                .filter(item => !item.adminOnly || isAdmin)
                .map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/app"}
                    data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                      }`
                    }
                  >
                    <item.icon className="w-4 h-4" />
                    <span className="font-medium">{item.label}</span>
                    {item.hasBadge && alertCount > 0 && (
                      <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {alertCount > 9 ? "9+" : alertCount}
                      </span>
                    )}
                  </NavLink>
                ))}
            </div>
          </div>
        ))}
      </nav>
      
      <div className="p-3 border-t border-white/5 space-y-1">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm text-zinc-500 hover:bg-white/5 hover:text-zinc-300 transition-all"
          data-testid="theme-toggle"
        >
          <span className="font-medium">{theme === 'dark' ? 'Dark' : 'Light'}</span>
          {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm text-zinc-500 hover:bg-red-500/10 hover:text-red-400 transition-all"
          data-testid="logout-btn"
        >
          <span className="font-medium">Logout</span>
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}

function DashboardLayout({ children, theme, toggleTheme, alertCount }) {
  return (
    <div className="min-h-screen bg-[#030303]">
      <Sidebar theme={theme} toggleTheme={toggleTheme} alertCount={alertCount} />
      <main className="ml-60 min-h-screen">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}

export function LoadingSpinner({ text = "Loading..." }) {
  return (
    <div className="flex items-center justify-center p-12">
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>{text}</span>
      </div>
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  const isLandingPage = location.pathname === "/";
  
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved || 'dark';
  });
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    // Fetch alert count only for dashboard pages
    if (isLandingPage) return;
    
    const fetchAlertCount = () => {
      axios.get(`${API}/alerts/unread-count`)
        .then(res => setAlertCount(res.data.count))
        .catch(() => setAlertCount(0));
    };
    
    fetchAlertCount();
    const interval = setInterval(fetchAlertCount, 5 * 60 * 1000);
    
    const handleAlertChange = () => fetchAlertCount();
    window.addEventListener('alertsChanged', handleAlertChange);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('alertsChanged', handleAlertChange);
    };
  }, [isLandingPage]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Landing page - no sidebar
  if (isLandingPage) {
    return <LandingPage />;
  }

  // Dashboard pages - with sidebar, protected by password
  return (
    <PasswordGate>
      <DashboardLayout theme={theme} toggleTheme={toggleTheme} alertCount={alertCount}>
        <Suspense fallback={<LoadingSpinner text="Loading..." />}>
          <Routes>
            <Route path="/app" element={<HomePage />} />
            <Route path="/app/channels" element={<ChannelsPage />} />
            <Route path="/app/signal-memory" element={<SignalMemoryPage />} />
            <Route path="/app/signals" element={<SignalsPage />} />
            <Route path="/app/content-gaps" element={<ContentGapsPage />} />
            <Route path="/app/briefs" element={<BriefsPage />} />
            <Route path="/app/scripts" element={<ScriptsPage />} />
            <Route path="/app/alerts" element={<AlertsPage />} />
            <Route path="/app/settings" element={<SettingsPage />} />
            <Route path="/app/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </Suspense>
      </DashboardLayout>
    </PasswordGate>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/*" element={<AppContent />} />
      </Routes>
      <Toaster position="bottom-right" />
    </BrowserRouter>
  );
}

export default App;

import "@/App.css";
import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { Youtube, Brain, FileText, Settings, LayoutDashboard, Loader2, Sun, Moon, Target, Eye, Bell } from "lucide-react";
import { useState, useEffect } from "react";
import axios from "axios";
import HomePage from "@/pages/HomePage";
import ChannelsPage from "@/pages/ChannelsPage";
import SignalMemoryPage from "@/pages/SignalMemoryPage";
import BriefsPage from "@/pages/BriefsPage";
import SettingsPage from "@/pages/SettingsPage";
import ContentGapsPage from "@/pages/ContentGapsPage";
import AlertsPage from "@/pages/AlertsPage";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const baseNavItems = [
  { path: "/", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/channels", icon: Youtube, label: "Channels" },
  { path: "/signal-memory", icon: Brain, label: "Signal Memory" },
  { path: "/content-gaps", icon: Target, label: "Content Gaps" },
  { path: "/briefs", icon: FileText, label: "Briefs" },
];

const adminNavItem = { path: "/settings", icon: Settings, label: "Settings" };

function Sidebar({ theme, toggleTheme, isAdmin, alertCount }) {
  const navItems = isAdmin ? [...baseNavItems, adminNavItem] : baseNavItems;
  
  return (
    <aside className="fixed left-0 top-0 h-screen w-56 bg-card border-r border-border flex flex-col z-40">
      <div className="p-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary/20 flex items-center justify-center">
            <Eye className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-heading text-sm font-bold">Drishti</h1>
            <p className="text-[10px] text-muted-foreground">Clarity before action</p>
          </div>
        </div>
      </div>
      
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-all ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`
            }
          >
            <item.icon className="w-4 h-4" />
            <span className="font-medium">{item.label}</span>
          </NavLink>
        ))}
        
        {/* Alerts Nav Item with Badge */}
        <NavLink
          to="/alerts"
          data-testid="nav-alerts"
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-all ${
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`
          }
        >
          <Bell className="w-4 h-4" />
          <span className="font-medium">Alerts</span>
          {alertCount > 0 && (
            <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {alertCount > 9 ? "9+" : alertCount}
            </span>
          )}
        </NavLink>
      </nav>
      
      <div className="p-3 border-t border-border">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition-all"
          data-testid="theme-toggle"
        >
          <span className="font-medium">{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
}

function Layout({ children, theme, toggleTheme, isAdmin, alertCount }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar theme={theme} toggleTheme={toggleTheme} isAdmin={isAdmin} alertCount={alertCount} />
      <main className="ml-56 min-h-screen">
        <div className="p-6">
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

function App() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved || 'dark';
  });
  const [isAdmin, setIsAdmin] = useState(() => {
    // Check localStorage for cached admin state
    const cached = localStorage.getItem('isAdmin');
    return cached === 'true';
  });
  const [alertCount, setAlertCount] = useState(0);
  const [appReady, setAppReady] = useState(false);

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
    // Check if admin mode is enabled
    axios.get(`${API}/admin-mode`)
      .then(res => {
        setIsAdmin(res.data.admin_mode);
        localStorage.setItem('isAdmin', res.data.admin_mode ? 'true' : 'false');
      })
      .catch(() => {
        setIsAdmin(false);
        localStorage.setItem('isAdmin', 'false');
      })
      .finally(() => setAppReady(true));
    
    // Fetch alert count
    const fetchAlertCount = () => {
      axios.get(`${API}/alerts/unread-count`)
        .then(res => setAlertCount(res.data.count))
        .catch(() => setAlertCount(0));
    };
    
    fetchAlertCount();
    // Poll every 5 minutes
    const interval = setInterval(fetchAlertCount, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Show loading until admin check completes
  if (!appReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Layout theme={theme} toggleTheme={toggleTheme} isAdmin={isAdmin} alertCount={alertCount}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/channels" element={<ChannelsPage />} />
          <Route path="/signal-memory" element={<SignalMemoryPage />} />
          <Route path="/content-gaps" element={<ContentGapsPage />} />
          <Route path="/briefs" element={<BriefsPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/settings" element={isAdmin ? <SettingsPage /> : <Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
      <Toaster position="bottom-right" />
    </BrowserRouter>
  );
}

export default App;

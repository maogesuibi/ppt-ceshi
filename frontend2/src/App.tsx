import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Home, FolderOpen, Settings, Presentation } from 'lucide-react';
import { useStore } from './stores';
import { HomePage, CreatePage, TemplatesPage, SettingsPage } from './pages';
import './index.css';

function Navigation() {
  const location = useLocation();
  const { hasAPIKey, checkAPIKey } = useStore();

  useEffect(() => {
    checkAPIKey();
  }, [checkAPIKey]);

  const navItems = [
    { path: '/', icon: Home, label: 'Create' },
    { path: '/templates', icon: FolderOpen, label: 'Templates' },
    { path: '/settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <Presentation className="w-6 h-6 text-blue-600" />
            <span className="font-bold text-lg text-gray-800">I ❤️ PPT</span>
          </Link>

          {/* Nav Items */}
          <div className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* API Key Status */}
            <div className="ml-4 flex items-center">
              {hasAPIKey ? (
                <span className="w-2 h-2 bg-green-500 rounded-full" title="API Key configured" />
              ) : (
                <span className="w-2 h-2 bg-red-500 rounded-full" title="API Key not configured" />
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/create" element={<CreatePage />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../App';
import { LayoutDashboard, User, Building2, LogOut, Search, Globe, Settings as SettingsIcon } from 'lucide-react';
import { cn } from '../lib/utils';

import { NotificationCenter } from './NotificationCenter';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, profile, logout, signIn } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, show: !!user },
    { name: 'My Profile', path: `/profile/${user?.uid}`, icon: User, show: !!user },
    { name: 'Organization', path: `/org/${profile?.orgId}`, icon: Building2, show: !!profile?.orgId },
    { name: 'Settings', path: '/settings', icon: SettingsIcon, show: !!user },
    { name: 'Explore', path: '/', icon: Globe, show: true },
  ];

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Top Navigation */}
      <nav className="sticky top-0 z-50 bg-[#E4E3E0]/80 backdrop-blur-md border-b border-[#141414]/10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#141414] rounded-sm flex items-center justify-center text-[#E4E3E0] font-bold">K</div>
            <span className="font-serif italic text-xl tracking-tight">Knowvia</span>
          </Link>

          <div className="flex items-center gap-6">
            {user && <NotificationCenter />}
            {user ? (
              <div className="flex items-center gap-4">
                <div className="hidden md:flex items-center gap-6">
                  {navItems.filter(i => i.show).map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={cn(
                        "text-sm font-medium transition-colors hover:text-[#141414]/60",
                        location.pathname === item.path ? "text-[#141414]" : "text-[#141414]/40"
                      )}
                    >
                      {item.name}
                    </Link>
                  ))}
                </div>
                <button
                  onClick={logout}
                  className="p-2 hover:bg-[#141414]/5 rounded-full transition-colors"
                  title="Logout"
                >
                  <LogOut size={18} />
                </button>
                <Link to={`/profile/${user.uid}`}>
                  <img
                    src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`}
                    alt="Profile"
                    className="w-8 h-8 rounded-full border border-[#141414]/10"
                    referrerPolicy="no-referrer"
                  />
                </Link>
              </div>
            ) : (
              <button
                onClick={signIn}
                className="px-4 py-2 bg-[#141414] text-[#E4E3E0] text-sm font-medium rounded-sm hover:bg-[#141414]/90 transition-colors"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-top border-[#141414]/10 py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex flex-col gap-2">
            <span className="font-serif italic text-lg">Knowvia Identity Hub</span>
            <span className="text-xs text-[#141414]/40 uppercase tracking-widest">Building Verified Digital Footprints</span>
          </div>
          <div className="flex gap-8 text-xs font-mono uppercase tracking-widest text-[#141414]/40">
            <a href="#" className="hover:text-[#141414]">Privacy</a>
            <a href="#" className="hover:text-[#141414]">Terms</a>
            <a href="#" className="hover:text-[#141414]">Contact</a>
          </div>
          <div className="text-xs font-mono text-[#141414]/40">
            © 2026 KNOWVIA HUB
          </div>
        </div>
      </footer>
    </div>
  );
}

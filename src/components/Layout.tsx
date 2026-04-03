import React from 'react';
import { LayoutDashboard, Dumbbell, MessageSquare, Trophy, Settings } from 'lucide-react';
import { motion } from 'motion/react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Layout({ children, activeTab, setActiveTab }: LayoutProps) {
  const tabs = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'workout', icon: Dumbbell, label: 'Workout' },
    { id: 'chat', icon: MessageSquare, label: 'AI Coach' },
    { id: 'achievements', icon: Trophy, label: 'Progress' },
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-emerald-500/30">
      {/* Sidebar */}
      <nav className="fixed left-0 top-0 h-full w-20 md:w-64 bg-[#0a0a0a] border-r border-white/5 flex flex-col z-50">
        <div className="p-6 mb-8">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent hidden md:block">
            FitPlay AI+
          </h1>
          <div className="md:hidden text-emerald-400 font-bold text-xl">FP</div>
        </div>

        <div className="flex-1 px-4 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-4 p-3 rounded-xl transition-all duration-200 group ${
                activeTab === tab.id
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
              }`}
            >
              <tab.icon className={`w-6 h-6 ${activeTab === tab.id ? 'text-emerald-400' : 'group-hover:scale-110 transition-transform'}`} />
              <span className="hidden md:block font-medium">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="p-4 mt-auto border-t border-white/5">
          <button className="w-full flex items-center gap-4 p-3 text-zinc-500 hover:text-zinc-300 transition-colors">
            <Settings className="w-6 h-6" />
            <span className="hidden md:block">Settings</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pl-20 md:pl-64 min-h-screen">
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-8 bg-[#050505]/80 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-sm font-mono text-zinc-400 uppercase tracking-widest">System Online</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-xs text-zinc-500 font-mono">STREAK</span>
              <span className="text-sm font-bold text-orange-500">🔥 12 DAYS</span>
            </div>
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 p-[1px]">
              <div className="h-full w-full rounded-full bg-[#0a0a0a] flex items-center justify-center overflow-hidden">
                <img src="https://picsum.photos/seed/user/100/100" alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
            </div>
          </div>
        </header>

        <div className="p-8">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

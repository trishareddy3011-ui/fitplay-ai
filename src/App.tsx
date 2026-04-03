import React, { useState } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import WorkoutEngine from './components/WorkoutEngine';
import AIChat from './components/AIChat';
import Achievements from './components/Achievements';
import { FirebaseProvider, useFirebase } from './components/FirebaseProvider';
import { SocketProvider } from './components/SocketProvider';
import { LogIn, Loader2 } from 'lucide-react';

function AppContent() {
  const { user, loading, signIn } = useFirebase();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-8">
        <div className="max-w-md w-full bg-[#0a0a0a] border border-white/5 p-12 rounded-3xl text-center space-y-8 shadow-2xl">
          <div className="h-20 w-20 bg-emerald-500 rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/20">
            <LogIn className="w-10 h-10 text-black" />
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-black bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">FitPlay AI+</h1>
            <p className="text-zinc-400">Your journey to legendary fitness starts here. Sign in to track your progress and unlock achievements.</p>
          </div>
          <button 
            onClick={signIn}
            className="w-full py-4 bg-white text-black font-black rounded-xl hover:bg-emerald-400 transition-all active:scale-95 flex items-center justify-center gap-3"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            SIGN IN WITH GOOGLE
          </button>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'workout': return <WorkoutEngine />;
      case 'chat': return <AIChat />;
      case 'achievements': return <Achievements />;
      default: return <Dashboard />;
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {renderContent()}
    </Layout>
  );
}

export default function App() {
  return (
    <FirebaseProvider>
      <SocketProvider>
        <AppContent />
      </SocketProvider>
    </FirebaseProvider>
  );
}

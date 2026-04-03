import React, { useEffect, useState } from 'react';
import { Trophy, Star, Medal, Target, Zap, Flame, Award, Shield, Sword } from 'lucide-react';
import { motion } from 'motion/react';
import { useFirebase } from './FirebaseProvider';

const Wind = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
    <path d="M9.6 4.6A2 2 0 1 1 11 8H2" />
    <path d="M12.6 19.4A2 2 0 1 0 14 16H2" />
  </svg>
);

const Mountain = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m8 3 4 8 5-5 5 15H2L8 3z" />
  </svg>
);

const BADGE_TEMPLATES = [
  { id: 1, name: 'First Blood', description: 'Complete your first workout', icon: Flame, color: 'orange' },
  { id: 2, name: 'Squat Master', description: 'Perform 500 squats in total', icon: Shield, color: 'emerald' },
  { id: 3, name: 'Warrior Spirit', description: 'Complete 7 day streak', icon: Sword, color: 'cyan' },
  { id: 4, name: 'Iron Lungs', description: '30 mins of high intensity', icon: Wind, color: 'blue' },
  { id: 5, name: 'Elite Striker', description: '1000 punches thrown', icon: Zap, color: 'yellow' },
  { id: 6, name: 'Mountain King', description: 'Reach level 10 in Story Mode', icon: Mountain, color: 'purple' },
];

export default function Achievements() {
  const { user, userProfile } = useFirebase();
  const [unlockedAchievements, setUnlockedAchievements] = useState<any[]>([]);
  const [recentMilestones, setRecentMilestones] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchAchievements = async () => {
      try {
        const response = await fetch(`/api/users/${user.uid}/achievements`);
        if (response.ok) {
          const data = await response.json();
          setUnlockedAchievements(data);
          setRecentMilestones(data.slice(0, 3));
        }
      } catch (error) {
        console.error('Failed to fetch achievements:', error);
      }
    };

    fetchAchievements();
  }, [user]);

  const badges = BADGE_TEMPLATES.map(template => {
    const unlocked = unlockedAchievements.find(a => a.badgeId === template.id);
    return {
      ...template,
      unlocked: !!unlocked,
      date: unlocked ? new Date(unlocked.unlockedAt).toLocaleDateString() : null,
      progress: unlocked ? 100 : 0 // Simplified progress for now
    };
  });

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl font-bold tracking-tight mb-2">Your Hall of Fame</h2>
          <p className="text-zinc-400">You've unlocked <span className="text-emerald-400 font-bold">{unlockedAchievements.length} of {BADGE_TEMPLATES.length}</span> legendary badges. Keep pushing!</p>
        </div>
        <div className="flex items-center gap-4 bg-[#0a0a0a] border border-white/5 px-6 py-3 rounded-2xl">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">TOTAL XP</span>
            <span className="text-xl font-bold text-emerald-400">{userProfile?.xp || 0} XP</span>
          </div>
          <div className="h-10 w-[1px] bg-white/10" />
          <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
            <Star className="w-6 h-6 fill-current" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {badges.map((badge, i) => (
          <motion.div
            key={badge.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            className={`relative group p-6 rounded-3xl border transition-all duration-300 ${
              badge.unlocked 
                ? 'bg-[#0a0a0a] border-white/5 hover:border-emerald-500/30' 
                : 'bg-black/40 border-white/5 opacity-60 grayscale'
            }`}
          >
            <div className="flex items-start justify-between mb-6">
              <div className={`p-4 rounded-2xl bg-${badge.color}-500/10 text-${badge.color}-500 group-hover:scale-110 transition-transform`}>
                <badge.icon className="w-8 h-8" />
              </div>
              {badge.unlocked ? (
                <div className="p-1.5 rounded-full bg-emerald-500/20 text-emerald-500">
                  <Medal className="w-4 h-4" />
                </div>
              ) : (
                <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Locked</div>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold">{badge.name}</h3>
              <p className="text-sm text-zinc-500 leading-relaxed">{badge.description}</p>
            </div>

            {badge.unlocked ? (
              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between">
                <span className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest">UNLOCKED</span>
                <span className="text-xs text-zinc-400 font-medium">{badge.date}</span>
              </div>
            ) : (
              <div className="mt-6 space-y-2">
                <div className="flex justify-between text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
                  <span>Progress</span>
                  <span>{badge.progress}%</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full bg-${badge.color}-500/50 rounded-full`} style={{ width: `${badge.progress}%` }} />
                </div>
              </div>
            )}

            {!badge.unlocked && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="p-3 rounded-full bg-black/40 backdrop-blur-sm border border-white/10">
                  <Medal className="w-6 h-6 text-zinc-700" />
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="bg-[#0a0a0a] border border-white/5 rounded-3xl p-8">
        <h3 className="text-2xl font-bold mb-8 flex items-center gap-3">
          <Award className="w-6 h-6 text-emerald-500" />
          Recent Milestones
        </h3>
        <div className="space-y-6">
          {recentMilestones.length > 0 ? recentMilestones.map((item, i) => (
            <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors group">
              <div className="flex items-center gap-4">
                <div className={`p-2 rounded-lg bg-emerald-500/10 text-emerald-500 group-hover:scale-110 transition-transform`}>
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold">{item.badgeName}</p>
                  <p className="text-xs text-zinc-500">{new Date(item.unlockedAt).toLocaleString()}</p>
                </div>
              </div>
              <span className="text-sm font-mono font-bold text-emerald-400">+XP</span>
            </div>
          )) : (
            <p className="text-center text-zinc-500 py-8">No milestones reached yet. Start your journey!</p>
          )}
        </div>
      </div>
    </div>
  );
}

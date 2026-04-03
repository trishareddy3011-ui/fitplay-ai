import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Trophy, Flame, Users } from 'lucide-react';
import { useSocket } from './SocketProvider';

interface Activity {
  userName: string;
  levelName: string;
  reps: number;
  calories: number;
  timestamp: string;
}

export default function LiveActivity() {
  const { socket, onlineCount } = useSocket();
  const [activities, setActivities] = useState<Activity[]>([]);

  useEffect(() => {
    if (!socket) return;

    socket.on('activity:new', (activity: Activity) => {
      setActivities(prev => [activity, ...prev].slice(0, 5));
    });

    return () => {
      socket.off('activity:new');
    };
  }, [socket]);

  return (
    <div className="bg-[#0a0a0a] border border-white/5 rounded-3xl p-6 space-y-6 shadow-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold">Live Arena</h3>
            <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">Real-time Activity</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
          <Users className="w-3 h-3 text-emerald-500" />
          <span className="text-[10px] font-bold text-emerald-500 uppercase">{onlineCount} Warriors Online</span>
        </div>
      </div>

      <div className="space-y-4">
        <AnimatePresence initial={false}>
          {activities.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-8 text-zinc-600 italic text-sm"
            >
              Waiting for warrior activity...
            </motion.div>
          ) : (
            activities.map((activity, i) => (
              <motion.div
                key={activity.timestamp + i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center gap-4"
              >
                <div className="h-10 w-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-orange-500/20 shrink-0">
                  <Flame className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold truncate">
                    <span className="text-emerald-400">{activity.userName}</span> completed {activity.levelName}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[10px] text-zinc-500 font-mono uppercase">{activity.reps} Reps</span>
                    <span className="w-1 h-1 bg-zinc-800 rounded-full" />
                    <span className="text-[10px] text-zinc-500 font-mono uppercase">{activity.calories} kcal</span>
                  </div>
                </div>
                <Trophy className="w-4 h-4 text-yellow-500 shrink-0" />
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

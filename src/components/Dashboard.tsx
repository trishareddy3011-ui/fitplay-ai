import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Flame, Target, Zap, Clock, TrendingUp, Activity } from 'lucide-react';
import { motion } from 'motion/react';
import { useFirebase } from './FirebaseProvider';
import LiveActivity from './LiveActivity';

const StatCard = ({ icon: Icon, label, value, unit, trend, color }: any) => (
  <div className="bg-[#0a0a0a] border border-white/5 p-6 rounded-2xl hover:border-emerald-500/30 transition-all duration-300 group">
    <div className="flex items-start justify-between mb-4">
      <div className={`p-3 rounded-xl bg-${color}-500/10 text-${color}-500 group-hover:scale-110 transition-transform`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="flex items-center gap-1 text-emerald-500 text-xs font-mono">
        <TrendingUp className="w-3 h-3" />
        {trend}
      </div>
    </div>
    <div className="space-y-1">
      <p className="text-zinc-500 text-sm font-medium uppercase tracking-wider">{label}</p>
      <div className="flex items-baseline gap-2">
        <h3 className="text-3xl font-bold">{value}</h3>
        <span className="text-zinc-400 text-sm">{unit}</span>
      </div>
    </div>
  </div>
);

export default function Dashboard() {
  const { user, userProfile } = useFirebase();
  const [recentWorkouts, setRecentWorkouts] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchWorkouts = async () => {
      try {
        const response = await fetch(`/api/users/${user.uid}/workouts?limit=7`);
        if (response.ok) {
          const data = await response.json();
          const workouts = data.map((w: any) => ({
            ...w,
            name: new Date(w.createdAt).toLocaleDateString('en-US', { weekday: 'short' })
          })).reverse();
          setRecentWorkouts(workouts);
        }
      } catch (error) {
        console.error('Failed to fetch workouts:', error);
      }
    };

    fetchWorkouts();
  }, [user]);

  const totalCalories = recentWorkouts.reduce((acc, w) => acc + w.calories, 0);
  const avgAccuracy = recentWorkouts.length > 0 
    ? (recentWorkouts.reduce((acc, w) => acc + w.accuracy, 0) / recentWorkouts.length).toFixed(1)
    : '0';

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl font-bold tracking-tight mb-2">Welcome back, {userProfile?.displayName?.split(' ')[0] || 'Warrior'}.</h2>
          <p className="text-zinc-400">Your performance is up <span className="text-emerald-400 font-bold">12%</span> this week. Keep the momentum.</p>
        </div>
        <div className="flex gap-2">
          <button className="px-6 py-3 bg-emerald-500 text-black font-bold rounded-xl hover:bg-emerald-400 transition-colors shadow-lg shadow-emerald-500/20">
            Start Daily Mission
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={Flame} label="Calories Burned" value={totalCalories.toLocaleString()} unit="kcal" trend="+15%" color="orange" />
        <StatCard icon={Target} label="Avg. Accuracy" value={avgAccuracy} unit="%" trend="+2.1%" color="emerald" />
        <StatCard icon={Zap} label="Power Score" value={userProfile?.xp || 0} unit="pts" trend="+8%" color="cyan" />
        <StatCard icon={Clock} label="Streak" value={userProfile?.streak || 0} unit="days" trend="+1" color="violet" />
      </div>

      {/* Charts & Live Activity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#0a0a0a] border border-white/5 p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
                  <Activity className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold">Activity Performance</h3>
              </div>
              <select className="bg-[#1a1a1a] border border-white/10 rounded-lg px-3 py-1 text-sm text-zinc-400 outline-none focus:border-emerald-500/50">
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
              </select>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={recentWorkouts}>
                  <defs>
                    <linearGradient id="colorCalories" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis 
                    dataKey="name" 
                    stroke="#ffffff20" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false}
                    dy={10}
                  />
                  <YAxis 
                    stroke="#ffffff20" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false}
                    dx={-10}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                    itemStyle={{ color: '#10b981' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="calories" 
                    stroke="#10b981" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorCalories)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#0a0a0a] border border-white/5 p-6 rounded-2xl">
            <h3 className="text-lg font-bold mb-6">Body Focus</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { part: 'Core', value: 85, color: 'emerald' },
                { part: 'Legs', value: 62, color: 'cyan' },
                { part: 'Arms', value: 45, color: 'orange' },
                { part: 'Back', value: 30, color: 'violet' },
              ].map((item) => (
                <div key={item.part} className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-400">{item.part}</span>
                    <span className="font-bold">{item.value}%</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${item.value}%` }}
                      transition={{ duration: 1, delay: 0.5 }}
                      className={`h-full bg-${item.color}-500 rounded-full`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <LiveActivity />
          
          <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 p-6 rounded-3xl">
            <h4 className="font-bold mb-2 flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-500" />
              AI Insight
            </h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Based on live arena activity, warriors are currently focusing on "Dungeon Escape". Join them to earn bonus XP!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

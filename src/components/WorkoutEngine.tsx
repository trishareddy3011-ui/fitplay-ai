import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Pose, POSE_CONNECTIONS } from '@mediapipe/pose';
import { Camera } from '@mediapipe/camera_utils';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, RotateCcw, Shield, Sword, Zap, Heart, Timer, Trophy } from 'lucide-react';
import confetti from 'canvas-confetti';
import VoiceController, { speak } from './VoiceController';
import { useFirebase } from './FirebaseProvider';
import { useSocket } from './SocketProvider';
import { auth } from '../firebase';

// Game Levels Definition
const LEVELS = [
  { id: 1, name: 'Dungeon Escape', exercise: 'squat', target: 5, icon: Shield, color: 'emerald', description: 'Jump over obstacles by squatting!' },
  { id: 2, name: 'Warrior Training', exercise: 'punch', target: 10, icon: Sword, color: 'orange', description: 'Fight off enemies with punches!' },
  { id: 3, name: 'Mountain Climb', exercise: 'high_knee', target: 15, icon: Zap, color: 'cyan', description: 'Climb the peak with high knees!' },
];

export default function WorkoutEngine() {
  const { user, userProfile, updateProfile } = useFirebase();
  const { socket } = useSocket();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [reps, setReps] = useState(0);
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [feedback, setFeedback] = useState('Position yourself in front of the camera');
  const [calories, setCalories] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'completed'>('idle');
  const [startTime, setStartTime] = useState<number | null>(null);

  // Pose detection state
  const poseState = useRef({
    stage: 'down',
    counter: 0,
    lastFeedbackTime: 0
  });

  const level = LEVELS[currentLevel];

  const saveWorkoutSession = async () => {
    if (!user || !startTime) return;

    const duration = Math.floor((Date.now() - startTime) / 1000);
    const workoutData = {
      levelName: level.name,
      exercise: level.exercise,
      reps: reps,
      calories: Math.round(calories * 10) / 10,
      accuracy: accuracy,
      duration: duration,
      createdAt: new Date().toISOString()
    };

    try {
      const response = await fetch(`/api/users/${user.uid}/workouts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workoutData),
      });

      if (response.ok) {
        // Emit real-time event
        if (socket) {
          socket.emit('workout:completed', {
            userName: userProfile?.displayName || 'A Warrior',
            levelName: level.name,
            reps: reps,
            calories: Math.round(calories * 10) / 10
          });
        }
        // Update user XP and streak locally via context
        await updateProfile({
          xp: (userProfile?.xp || 0) + Math.round(calories * 10),
          lastWorkoutAt: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Failed to save workout:', error);
    }
  };

  const handleLevelComplete = useCallback(async () => {
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#10b981', '#3b82f6', '#f59e0b']
    });
    
    speak(`Level ${level.name} complete! Great job warrior.`);
    await saveWorkoutSession();
    
    if (currentLevel < LEVELS.length - 1) {
      setTimeout(() => {
        setCurrentLevel(prev => prev + 1);
        setReps(0);
        setGameState('playing');
        setStartTime(Date.now());
        speak(`Next mission: ${LEVELS[currentLevel + 1].name}. ${LEVELS[currentLevel + 1].description}`);
      }, 3000);
    } else {
      setGameState('completed');
    }
  }, [currentLevel, level.name, user, startTime, reps, calories, accuracy]);

  useEffect(() => {
    if (reps >= level.target && gameState === 'playing') {
      handleLevelComplete();
    }
  }, [reps, level.target, gameState, handleLevelComplete]);

  const onResults = useCallback((results: any) => {
    if (!canvasRef.current || !videoRef.current || !isWorkoutActive) return;

    const canvasCtx = canvasRef.current.getContext('2d')!;
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    
    // Draw pose landmarks
    if (results.poseLandmarks) {
      // Logic for exercise counting
      const landmarks = results.poseLandmarks;
      
      if (level.exercise === 'squat') {
        const hip = landmarks[24]; // Right hip
        const knee = landmarks[26]; // Right knee
        const ankle = landmarks[28]; // Right ankle
        
        // Calculate angle (simplified for demo)
        const angle = Math.atan2(ankle.y - knee.y, ankle.x - knee.x) - Math.atan2(hip.y - knee.y, hip.x - knee.x);
        const degrees = Math.abs(angle * 180 / Math.PI);
        
        if (degrees > 160) {
          poseState.current.stage = 'up';
        }
        if (degrees < 90 && poseState.current.stage === 'up') {
          poseState.current.stage = 'down';
          setReps(prev => prev + 1);
          setCalories(prev => prev + 0.5);
          
          const now = Date.now();
          if (now - poseState.current.lastFeedbackTime > 2000) {
            const feedbacks = ['Great depth!', 'Perfect squat!', 'Keep it up!', 'Strong legs!'];
            const msg = feedbacks[Math.floor(Math.random() * feedbacks.length)];
            setFeedback(msg);
            speak(msg);
            poseState.current.lastFeedbackTime = now;
          }
        }
      }

      // Draw skeleton
      canvasCtx.globalAlpha = 0.5;
      canvasCtx.strokeStyle = '#10b981';
      canvasCtx.lineWidth = 4;
      
      // Draw connections
      POSE_CONNECTIONS.forEach(([start, end]) => {
        const startLandmark = landmarks[start];
        const endLandmark = landmarks[end];
        if (startLandmark && endLandmark) {
          canvasCtx.beginPath();
          canvasCtx.moveTo(startLandmark.x * canvasRef.current!.width, startLandmark.y * canvasRef.current!.height);
          canvasCtx.lineTo(endLandmark.x * canvasRef.current!.width, endLandmark.y * canvasRef.current!.height);
          canvasCtx.stroke();
        }
      });

      // Draw points
      canvasCtx.fillStyle = '#ffffff';
      landmarks.forEach((landmark: any) => {
        canvasCtx.beginPath();
        canvasCtx.arc(landmark.x * canvasRef.current!.width, landmark.y * canvasRef.current!.height, 4, 0, 2 * Math.PI);
        canvasCtx.fill();
      });
    }
    canvasCtx.restore();
  }, [level.exercise, isWorkoutActive]);

  useEffect(() => {
    const pose = new Pose({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    });

    pose.setOptions({
      modelComplexity: 1,
      smoothLandmarks: true,
      enableSegmentation: false,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    pose.onResults(onResults);

    if (videoRef.current) {
      const camera = new Camera(videoRef.current, {
        onFrame: async () => {
          await pose.send({ image: videoRef.current! });
        },
        width: 1280,
        height: 720,
      });
      camera.start();
    }

    return () => {
      pose.close();
    };
  }, [onResults]);

  const handleVoiceCommand = (command: string) => {
    if (command.includes('start')) {
      setIsWorkoutActive(true);
      setGameState('playing');
      setStartTime(Date.now());
      speak('Workout started. Let\'s go!');
    } else if (command.includes('pause') || command.includes('stop')) {
      setIsWorkoutActive(false);
      speak('Workout paused.');
    } else if (command.includes('reset')) {
      setReps(0);
      setCalories(0);
      speak('Stats reset.');
    } else if (command.includes('tired')) {
      speak('Take a deep breath. You can do this, but listen to your body.');
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
      {/* Game View */}
      <div className="xl:col-span-2 space-y-6">
        <div className="relative aspect-video bg-[#0a0a0a] rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
          {/* Camera Feed */}
          <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover opacity-40 grayscale" playsInline muted />
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" width={1280} height={720} />

          {/* Game Overlay */}
          <div className="absolute inset-0 pointer-events-none p-8 flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
                  <level.icon className={`w-6 h-6 text-${level.color}-500`} />
                  <div>
                    <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">MISSION</p>
                    <p className="text-sm font-bold">{level.name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
                  <Timer className="w-6 h-6 text-cyan-500" />
                  <div>
                    <p className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">TIME</p>
                    <p className="text-sm font-bold">04:22</p>
                  </div>
                </div>
              </div>

              <div className="bg-black/60 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/10 text-center min-w-[120px]">
                <p className="text-xs text-zinc-400 font-mono uppercase mb-1">REPS</p>
                <p className="text-5xl font-black text-emerald-500">{reps}<span className="text-xl text-zinc-600">/{level.target}</span></p>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={feedback}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-emerald-500 text-black px-8 py-3 rounded-full font-bold text-lg shadow-xl shadow-emerald-500/30"
                >
                  {feedback}
                </motion.div>
              </AnimatePresence>
              
              <div className="w-full max-w-md h-3 bg-white/10 rounded-full overflow-hidden border border-white/5">
                <motion.div 
                  className="h-full bg-emerald-500"
                  animate={{ width: `${(reps / level.target) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Start Overlay */}
          {gameState === 'idle' && (
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-center justify-center items-center z-10">
              <div className="text-center space-y-6 p-8">
                <div className="h-20 w-20 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-emerald-500/40">
                  <Play className="w-10 h-10 text-black fill-current" />
                </div>
                <h2 className="text-4xl font-black uppercase tracking-tighter italic">Ready for Battle?</h2>
                <p className="text-zinc-400 max-w-xs mx-auto">Say <span className="text-emerald-400 font-mono">"START WORKOUT"</span> or click below to begin your journey.</p>
                <button 
                  onClick={() => { setGameState('playing'); setIsWorkoutActive(true); setStartTime(Date.now()); speak('Let\'s begin!'); }}
                  className="px-12 py-4 bg-white text-black font-black rounded-xl hover:bg-emerald-400 transition-all active:scale-95"
                >
                  START MISSION
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex gap-4">
          <button 
            onClick={() => setIsWorkoutActive(!isWorkoutActive)}
            className={`flex-1 flex items-center justify-center gap-3 p-4 rounded-2xl font-bold transition-all ${
              isWorkoutActive ? 'bg-zinc-800 text-white' : 'bg-emerald-500 text-black'
            }`}
          >
            {isWorkoutActive ? <><Pause className="w-5 h-5" /> PAUSE</> : <><Play className="w-5 h-5" /> RESUME</>}
          </button>
          <button 
            onClick={() => { setReps(0); setCalories(0); }}
            className="p-4 bg-zinc-900 border border-white/10 rounded-2xl hover:bg-zinc-800 transition-colors"
          >
            <RotateCcw className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Side Info */}
      <div className="space-y-6">
        <div className="bg-[#0a0a0a] border border-white/5 p-6 rounded-3xl space-y-6">
          <h3 className="text-xl font-bold">Session Intelligence</h3>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
              <div className="flex items-center gap-2 text-orange-500 mb-2">
                <Flame className="w-4 h-4" />
                <span className="text-[10px] font-mono uppercase tracking-widest">CALORIES</span>
              </div>
              <p className="text-2xl font-bold">{calories.toFixed(1)}</p>
            </div>
            <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
              <div className="flex items-center gap-2 text-cyan-500 mb-2">
                <Heart className="w-4 h-4" />
                <span className="text-[10px] font-mono uppercase tracking-widest">ACCURACY</span>
              </div>
              <p className="text-2xl font-bold">{accuracy}%</p>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Current Level</p>
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center gap-4">
              <div className="h-12 w-12 bg-emerald-500 rounded-xl flex items-center justify-center text-black">
                <level.icon className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold">{level.name}</p>
                <p className="text-xs text-emerald-400/60 uppercase">{level.exercise.replace('_', ' ')}</p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/5">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold">Next Unlock</span>
              <span className="text-xs font-mono text-zinc-500">LEVEL 4</span>
            </div>
            <div className="h-20 bg-zinc-900/50 border border-dashed border-white/10 rounded-2xl flex items-center justify-center">
              <Trophy className="w-8 h-8 text-zinc-700" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/10 p-6 rounded-3xl">
          <h4 className="font-bold mb-2">Story Progress</h4>
          <p className="text-sm text-zinc-400 leading-relaxed mb-4">
            You've escaped the dungeon. Now you must train with the ancient warriors to reach the mountain peak.
          </p>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className={`h-1 flex-1 rounded-full ${i <= currentLevel + 1 ? 'bg-emerald-500' : 'bg-white/10'}`} />
            ))}
          </div>
        </div>
      </div>

      <VoiceController 
        isListening={isListening} 
        setIsListening={setIsListening} 
        onCommand={handleVoiceCommand} 
      />
    </div>
  );
}

const Flame = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  </svg>
);

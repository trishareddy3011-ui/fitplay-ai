import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth } from '../firebase';

interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  xp: number;
  level: number;
  streak: number;
  lastWorkoutAt?: string;
  dailyGoal?: number;
}

interface FirebaseContextType {
  user: FirebaseUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (!context) throw new Error('useFirebase must be used within a FirebaseProvider');
  return context;
};

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (uid: string) => {
    try {
      const response = await fetch(`/api/users/${uid}`);
      if (response.ok) {
        const data = await response.json();
        setUserProfile(data);
      } else {
        // Initialize profile if it doesn't exist
        const initialProfile: UserProfile = {
          uid,
          displayName: auth.currentUser?.displayName || null,
          email: auth.currentUser?.email || null,
          xp: 0,
          level: 1,
          streak: 0,
        };
        const saveResponse = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(initialProfile),
        });
        if (saveResponse.ok) {
          const newData = await saveResponse.json();
          setUserProfile(newData);
        }
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await fetchProfile(currentUser.uid);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error('Sign in error:', error);
      if (error.code === 'auth/unauthorized-domain' && window.location.hostname === 'localhost') {
        const mockUid = 'local-dev-user-' + Math.floor(Math.random() * 10000);
        setUser({
          uid: mockUid,
          displayName: 'Local Developer',
          email: 'dev@localhost',
          getIdToken: async () => 'mock-token',
        } as unknown as FirebaseUser);
        await fetchProfile(mockUid);
      }
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user || !userProfile) return;
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...userProfile, ...data }),
      });
      if (response.ok) {
        const updatedData = await response.json();
        setUserProfile(updatedData);
      }
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.uid);
    }
  };

  return (
    <FirebaseContext.Provider value={{ user, userProfile, loading, signIn, logout, updateProfile, refreshProfile }}>
      {children}
    </FirebaseContext.Provider>
  );
};

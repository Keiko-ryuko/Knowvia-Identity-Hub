import React, { createContext, useContext, useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, where, getDocFromServer } from 'firebase/firestore';
import { auth, db } from './firebase';
import { UserProfile, Organization } from './types';
import { handleFirestoreError, OperationType } from './lib/firestore-errors';

import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Dashboard } from './pages/Dashboard';
import { Profile } from './pages/Profile';
import { OrganizationPage } from './pages/Organization';
import { ProjectPage } from './pages/Project';
import { Settings } from './pages/Settings';
import { Onboarding } from './pages/Onboarding';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Test connection as per instructions
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. The client is offline.");
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log("Auth state changed:", user ? `Logged in as ${user.email}` : "Logged out");
      setUser(user);
      if (user) {
        try {
          console.log("Fetching profile for:", user.uid);
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          
          if (docSnap.exists()) {
            console.log("Profile found:", docSnap.data());
            setProfile(docSnap.data() as UserProfile);
          } else {
            console.log("No profile found, creating one...");
            const newProfile: UserProfile = {
              uid: user.uid,
              displayName: user.displayName || 'Anonymous',
              email: user.email || '',
              photoUrl: user.photoURL || '',
              skills: [],
              isPublic: true,
              trustScore: 0,
              onboardingCompleted: false,
              createdAt: new Date().toISOString(),
            };
            await setDoc(docRef, newProfile);
            console.log("Profile created successfully");
            setProfile(newProfile);
          }
        } catch (error) {
          console.error("Profile error:", error);
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}`, auth);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    }, (error) => {
      console.error("Auth state change error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      console.log("Initiating sign in...");
      const result = await signInWithPopup(auth, provider);
      console.log("Sign in successful:", result.user.email);
    } catch (error) {
      console.error("Sign in error:", error);
      alert("Failed to sign in. Please check if popups are blocked or if the domain is authorized in Firebase.");
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#E4E3E0]">
        <div className="animate-pulse text-2xl font-serif italic">Knowvia...</div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, logout }}>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/onboarding" element={user ? <Onboarding /> : <Navigate to="/" />} />
            <Route path="/dashboard" element={user ? (profile?.onboardingCompleted ? <Dashboard /> : <Navigate to="/onboarding" />) : <Navigate to="/" />} />
            <Route path="/profile/:uid" element={<Profile />} />
            <Route path="/org/:orgId" element={<OrganizationPage />} />
            <Route path="/project/:projectId" element={<ProjectPage />} />
            <Route path="/settings" element={user ? <Settings /> : <Navigate to="/" />} />
          </Routes>
        </Layout>
      </Router>
    </AuthContext.Provider>
  );
}

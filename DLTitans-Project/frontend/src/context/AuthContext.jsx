import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, getIdTokenCurrentUser } from '../utils/firebase';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [householdId, setHouseholdId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch user role and household from Firestore
  const fetchRole = async (uid) => {
    console.log('Fetching role for user:', uid);
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const userRole = userData.roles?.[0] || 'resident'; // Default to resident
        const userHouseholdId = userData.householdId || uid; // Default to uid if no householdId
        console.log('User role fetched:', userRole, 'Household ID:', userHouseholdId);
        setRole(userRole);
        setHouseholdId(userHouseholdId);
        return { role: userRole, householdId: userHouseholdId };
      } else {
        console.log('User document not found, syncing user');
        // Sync user if not in Firestore
        const idToken = await getIdToken();
        await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/auth/syncUser`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`,
          },
        });
        // Retry fetch after sync
        const retryDoc = await getDoc(doc(db, 'users', uid));
        if (retryDoc.exists()) {
          const userData = retryDoc.data();
          const userRole = userData.roles?.[0] || 'resident';
          const userHouseholdId = userData.householdId || uid;
          setRole(userRole);
          setHouseholdId(userHouseholdId);
          return { role: userRole, householdId: userHouseholdId };
        } else {
          setRole('resident');
          setHouseholdId(uid);
          return { role: 'resident', householdId: uid };
        }
      }
    } catch (error) {
      console.error('Error fetching role:', error);
      setRole('resident'); // Fallback
      setHouseholdId(uid);
      return { role: 'resident', householdId: uid };
    }
  };

  // Signup function
  const signup = async (email, password, displayName, phone) => {
    console.log('Signing up user:', email);
    try {
      // Call backend to register user (no token needed for public registration)
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, displayName, phone }),
      });
      const data = await response.json();
      if (!data.success) {
        throw new Error(data.message);
      }
      console.log('Signup successful:', data.uid);
      return { uid: data.uid, role: data.role };
    } catch (error) {
      console.error('Signup error:', error);
      throw error;
    }
  };

  // Login function
  const login = async (email, password) => {
    console.log('Logging in user:', email);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log('Login successful:', userCredential.user.uid);
      return userCredential.user;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    console.log('Logging out user');
    try {
      await signOut(auth);
      setUser(null);
      setRole(null);
      setHouseholdId(null);
      console.log('Logout successful');
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  };

  // Get ID token
  const getIdToken = async () => {
    console.log('Getting ID token');
    return await getIdTokenCurrentUser();
  };

  useEffect(() => {
    console.log('Setting up auth state listener');
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log('Auth state changed:', firebaseUser ? firebaseUser.uid : 'null');
      if (firebaseUser) {
        setUser(firebaseUser);
        // Get ID token result to extract role from custom claims
        const idTokenResult = await firebaseUser.getIdTokenResult();
        const userRole = idTokenResult.claims.role || 'resident'; // Default to resident if no role
        console.log('Role from custom claims:', userRole);
        setRole(userRole);
        // Fetch householdId from Firestore
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setHouseholdId(userData.householdId || firebaseUser.uid);
        } else {
          setHouseholdId(firebaseUser.uid);
        }
      } else {
        setUser(null);
        setRole(null);
        setHouseholdId(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value = {
    user,
    role,
    householdId,
    loading,
    signup,
    login,
    logout,
    getIdToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { getFirestore } from 'firebase/firestore';

// Firebase config from environment variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialize Firebase
console.log('Initializing Firebase app...');
const app = initializeApp(firebaseConfig);
console.log('Firebase app initialized successfully.');

// Initialize Firebase services
console.log('Initializing Firebase Auth...');
export const auth = getAuth(app);
console.log('Firebase Auth initialized.');

console.log('Initializing Firebase Messaging...');
export const messaging = getMessaging(app);
console.log('Firebase Messaging initialized.');

console.log('Initializing Firestore...');
export const db = getFirestore(app);
console.log('Firestore initialized.');

// Request FCM notification permission and get token
export const requestFirebaseNotificationPermission = async () => {
  console.log('Requesting FCM notification permission...');
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      console.log('Notification permission granted.');
      const token = await getToken(messaging, { vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY });
      console.log('FCM Token retrieved:', token);
      return token;
    } else {
      console.log('Notification permission denied.');
      return null;
    }
  } catch (error) {
    console.error('Error getting FCM token:', error);
    return null;
  }
};

// Get current user's ID token
export const getIdTokenCurrentUser = async () => {
  console.log('Getting ID token for current user...');
  try {
    const user = auth.currentUser;
    if (user) {
      const idToken = await user.getIdToken();
      console.log('ID Token retrieved successfully.');
      return idToken;
    } else {
      console.log('No user is currently signed in.');
      return null;
    }
  } catch (error) {
    console.error('Error getting ID token:', error);
    return null;
  }
};

// Listen for foreground messages
export const onMessageListener = () =>
  new Promise((resolve) => {
    console.log('Setting up foreground message listener...');
    onMessage(messaging, (payload) => {
      console.log('Message received in foreground:', payload);
      resolve(payload);
    });
  });

export default app;

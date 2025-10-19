import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db, requestFirebaseNotificationPermission, onMessageListener } from '../utils/firebase';
import { useAuth } from './AuthContext';

const NotificationContext = createContext();

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [toastMessage, setToastMessage] = useState(null);

  // Save FCM token to Firestore on login
  const saveFCMToken = async (token) => {
    if (user && token) {
      console.log('Saving FCM token to Firestore for user:', user.uid);
      try {
        await setDoc(doc(db, 'users', user.uid), { fcmToken: token }, { merge: true });
        console.log('FCM token saved successfully');
      } catch (error) {
        console.error('Error saving FCM token:', error);
      }
    }
  };

  // Show toast notification
  const showToast = (message) => {
    console.log('Showing toast:', message);
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 5000); // Hide after 5 seconds
  };

  // Request permission and save token on login
  useEffect(() => {
    if (user) {
      console.log('User logged in, requesting FCM permission');
      requestFirebaseNotificationPermission().then((token) => {
        if (token) {
          saveFCMToken(token);
        }
      });
    }
  }, [user]);

  // Listen for foreground messages
  useEffect(() => {
    if (user) {
      console.log('Setting up foreground message listener');
      onMessageListener().then((payload) => {
        console.log('Foreground message received:', payload);
        const { title, body } = payload.notification;
        showToast(`${title}: ${body}`);
      }).catch((error) => {
        console.error('Error listening for messages:', error);
      });
    }
  }, [user]);

  const value = {
    showToast,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {toastMessage && (
        <div className="fixed top-4 right-4 bg-blue-500 text-white px-4 py-2 rounded shadow-lg z-50">
          {toastMessage}
        </div>
      )}
    </NotificationContext.Provider>
  );
};

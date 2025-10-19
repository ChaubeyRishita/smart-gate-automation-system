/* eslint-disable no-undef */
// Service worker for handling Firebase Cloud Messaging in the background.
// This handles notifications when the app is not active.

importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.4.0/firebase-messaging-compat.js');

// Firebase config (same as in the app)
const firebaseConfig = {
  apiKey: "VITE_FIREBASE_API_KEY",
  authDomain: "VITE_FIREBASE_AUTH_DOMAIN",
  projectId: "VITE_FIREBASE_PROJECT_ID",
  storageBucket: "VITE_FIREBASE_STORAGE_BUCKET",
  messagingSenderId: "VITE_FIREBASE_MESSAGING_SENDER_ID",
  appId: "VITE_FIREBASE_APP_ID",
};

console.log('Initializing Firebase in service worker...');
firebase.initializeApp(firebaseConfig);
console.log('Firebase initialized in service worker.');

const messaging = firebase.messaging();
console.log('Firebase Messaging initialized in service worker.');

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('Received background message:', payload);

  const notificationTitle = payload.notification?.title || 'DLTitans Notification';
  const notificationOptions = {
    body: payload.notification?.body || 'You have a new notification.',
    icon: '/vite.svg', // You can change this to your app icon
    badge: '/vite.svg',
    data: payload.data || {},
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  console.log('Notification click received:', event);
  event.notification.close();

  // You can customize what happens when the user clicks the notification
  // For example, open the app or navigate to a specific page
  event.waitUntil(
    clients.openWindow('/') // Opens the app's root URL
  );
});

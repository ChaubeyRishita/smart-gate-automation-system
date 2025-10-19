// Import the initialized Firebase Admin SDK from the firebaseAdmin module
import admin from './firebaseAdmin.js';

// Initialize Firestore database instance
let db;

try {
  // Get the Firestore instance from the admin SDK
  db = admin.firestore();

  // Log successful Firestore connection
  console.log('Firestore database connected successfully.');
} catch (error) {
  // Handle Firestore initialization errors
  console.error('Failed to connect to Firestore:', error.message);

//   process.exit(1); // Exit the process if Firestore connection fails
}

// Export the Firestore database instance for use in other modules
export default db;

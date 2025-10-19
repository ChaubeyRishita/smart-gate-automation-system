// Import necessary modules using ES Module syntax
import admin from 'firebase-admin';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// For Render.com hosting, firebase-service-account.json file is now an env variable
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

// Initialize Firebase Admin SDK with service account
try {
  // Initialize the admin app using the service account JSON file
  // admin.initializeApp({
  //   credential: admin.credential.cert('./firebase-service-account.json'),
  // });

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  // Log successful initialization
  console.log('Firebase Admin SDK initialized successfully.');
} catch (error) {
  // Handle initialization errors
  console.error('Failed to initialize Firebase Admin SDK:', error.message);

  //   process.exit(1); // Exit the process if initialization fails
}

// Export the initialized admin instance for use in other modules
export default admin;

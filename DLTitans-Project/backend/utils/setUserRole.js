// Import the initialized Firebase Admin SDK from the firebaseAdmin module
import admin from '../config/firebaseAdmin.js';

// Define valid roles based on the application schema
const VALID_ROLES = ['resident', 'guard', 'admin'];

// Async function to set a custom user role using Firebase Auth custom claims
async function setUserRole(uid, role) {
  try {
    // Validate that the provided role is one of the allowed roles
    if (!VALID_ROLES.includes(role)) {
      throw new Error(`Invalid role: ${role}. Must be one of ${VALID_ROLES.join(', ')}`);
    }

    // Set the custom user claims for the specified user ID
    await admin.auth().setCustomUserClaims(uid, { role });

    // Log successful role assignment
    console.log(`Role ${role} set for user ${uid}`);
  } catch (error) {
    // Handle and log any errors that occur during the process
    console.error('Error setting user role:', error.message);
  }
}

// Export the setUserRole function for use in other modules
export { setUserRole };

import admin from '../config/firebaseAdmin.js';
import db from '../config/firestoreConfig.js';
import { setUserRole } from './setUserRole.js';

const VALID_ROLES = ['resident', 'guard', 'admin'];

async function handleUserSignup(email, password, displayName, phone, role = 'resident') {
  try {
    // Validate role
    if (!VALID_ROLES.includes(role)) {
      throw new Error(`Invalid role: ${role}`);
    }

    // Create user in Firebase Auth
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName,
      phoneNumber: phone ? phone : undefined, // Only set if provided and valid
    });

    const uid = userRecord.uid;
    console.log(`[AUTH] User created in Firebase Auth: ${uid}`);

    // Set custom claim
    await setUserRole(uid, role);
    console.log(`[ROLE] Custom claim set for user ${uid}: ${role}`);

    // Create Firestore user document
    const userData = {
      displayName,
      email,
      phone,
      householdId: uid, // Use uid as householdId for simplicity, align with existing seed
      roles: [role],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await db.collection('users').doc(uid).set(userData);
    console.log(`[USER] Firestore user document created for ${uid}`);

    // Create Firestore household document
    const householdData = {
      householdId: uid,
      address: uid, // Use uid as address for simplicity
      residentId: uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await db.collection('households').doc(uid).set(householdData);
    console.log(`[HOUSEHOLD] Firestore household document created for ${uid}`);

    return { uid, role };
  } catch (error) {
    console.error('Error in handleUserSignup:', error.message);
    throw error;
  }
}

export { handleUserSignup };

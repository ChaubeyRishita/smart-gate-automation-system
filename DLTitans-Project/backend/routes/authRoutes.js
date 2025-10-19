import express from 'express';
import admin from '../config/firebaseAdmin.js';
import db from '../config/firestoreConfig.js';
import { handleUserSignup } from '../utils/handleUserSignup.js';
import { setUserRole } from '../utils/setUserRole.js';

const router = express.Router();

// Middleware to verify Firebase ID token
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    const idToken = authHeader.split('Bearer ')[1];
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    req.user = decodedToken;
    next();
  } catch (error) {
    console.error('Token verification failed:', error.message);
    res.status(401).json({ success: false, message: 'Unauthorized' });
  }
};

// POST /api/auth/register - Public registration defaults to resident, admin can specify role
router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName, phone, role } = req.body;

    // Validate required fields
    if (!email || !password || !displayName || !phone) {
      return res.status(400).json({ success: false, message: 'All fields required' });
    }

    // Check if authenticated (for admin role assignment)
    let requesterRole = 'resident';
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      try {
        const idToken = req.headers.authorization.split('Bearer ')[1];
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        requesterRole = decodedToken.role || 'resident';
      } catch (error) {
        // Token invalid, treat as unauthenticated
        console.log('Invalid token for registration, proceeding as resident');
      }
    }

    // Determine role: only admin can set role, others default to resident
    let assignedRole = 'resident';
    if (requesterRole === 'admin' && role && ['resident', 'guard', 'admin'].includes(role)) {
      assignedRole = role;
    }

    // Handle user signup
    const { uid } = await handleUserSignup(email, password, displayName, phone, assignedRole);

    console.log(`[AUTH] User registered: ${uid} with role ${assignedRole}`);

    res.status(200).json({ success: true, message: 'User registered successfully', uid, role: assignedRole });
  } catch (error) {
    console.error('Registration error:', error.message);
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
});

// POST /api/auth/syncUser - Sync Firestore and Auth on login if needed
router.post('/syncUser', verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;

    // Check if user exists in Firestore
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      // Create Firestore records
      const userData = {
        displayName: req.user.name || req.user.email,
        email: req.user.email,
        phone: req.user.phone_number || '',
        householdId: uid,
        roles: ['resident'],
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      };
      await db.collection('users').doc(uid).set(userData);
      console.log(`[USER] Firestore user document created for existing Auth user ${uid}`);

      const householdData = {
        householdId: uid,
        address: uid,
        residentId: uid,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      };
      await db.collection('households').doc(uid).set(householdData);
      console.log(`[HOUSEHOLD] Firestore household document created for existing Auth user ${uid}`);
    }

    // Ensure custom claim is set
    if (!req.user.role) {
      const userData = userDoc.exists ? userDoc.data() : await db.collection('users').doc(uid).get().then(doc => doc.data());
      const role = userData?.roles?.[0] || 'resident';
      await setUserRole(uid, role);
      console.log(`[ROLE] Custom claim set for existing user ${uid}: ${role}`);
    }

    res.status(200).json({ success: true, message: 'User synced successfully' });
  } catch (error) {
    console.error('Sync error:', error.message);
    res.status(500).json({ success: false, message: 'Sync failed' });
  }
});

export default router;

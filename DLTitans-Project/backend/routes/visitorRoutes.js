// Import required modules
import express from 'express';
import admin from '../config/firebaseAdmin.js';
import db from '../config/firestoreConfig.js';
import { sendToDevice } from '../utils/notification.js';
import { addEventLog } from '../utils/auditLogger.js';

// Initialize Express router
const router = express.Router();

// Use Firestore Timestamp for timestamps
const Timestamp = admin.firestore.Timestamp;

/**
 * Fetches a user's FCM token from Firestore by UID.
 * @param {string} uid - The user ID whose FCM token is needed.
 * @returns {Promise<string|null>} - FCM token if available, otherwise null.
 */
async function getUserFCMToken(uid) {
  if (!uid) {
    console.warn("[NOTIFY] Missing UID while fetching FCM token.");
    return null;
  }

  try {
    const userDoc = await db.collection("users").doc(uid).get();
    if (!userDoc.exists) {
      console.warn(`[NOTIFY] No user document found for UID: ${uid}`);
      return null;
    }

    const data = userDoc.data();
    if (!data.fcmToken) {
      console.warn(`[NOTIFY] No FCM token found for user: ${uid}`);
      return null;
    }

    return data.fcmToken;
  } catch (err) {
    console.error(`[NOTIFY] Error fetching FCM token for UID ${uid}:`, err.message);
    return null;
  }
}

// ======================== ROUTES ======================== //

// POST /createVisitor - Residents can create a visitor request
router.post('/createVisitor', async (req, res) => {
  try {
      
    // Extract fields from request body
    const { name, phone, purpose, hostHouseholdId, createdBy } = req.body;

    // Validate all required fields
    if (!name || !phone || !purpose || !hostHouseholdId || !createdBy) {
      return res.status(400).json({ success: false, message: 'All fields required' });
    }

    // Create visitor document data
    const visitorData = {
      name,
      nameLower: name.toLowerCase(),
      phone,
      purpose,
      hostHouseholdId,
      createdBy,
      status: 'pending',
      createdAt: Timestamp.now(),
    };

    // Add document to 'visitors' collection
    const docRef = await db.collection('visitors').add(visitorData);
    
    // Log successful creation
    console.log(`New visitor request created by ${createdBy} for ${name}`);
    
    // Audit log for successful creation
    await addEventLog("create_visitor", createdBy, docRef.id, { status: "success" });

    // Send notification to the resident (host household)
    try {
      const token = await getUserFCMToken(hostHouseholdId);
      if (token) {
        await sendToDevice(token, {
          notification: { title: "New Visitor Request", body: `A new visitor request has been created for visitor ${name}.` },
          data: { visitorId: docRef.id, status: "pending" }
        });
        console.log(`[NOTIFY] Creation notification sent for visitor ${docRef.id}`);
      } else {
        console.log(`[NOTIFY] No valid FCM token found for host: ${hostHouseholdId}`);
      }
    } catch (notifyErr) {
      console.error("[NOTIFY] Error sending creation notification:", notifyErr.message);
    }

    res.status(200).json({ success: true, message: 'Visitor created successfully', visitorId: docRef.id });
  } catch (error) {
      
    // Audit log for failed creation
    await addEventLog("create_visitor", req.body.createdBy ?? "unknown", "none", { status: "failed" });
    
    // Log error and return server error
    console.error('Failed to create visitor', error.message);
    res.status(500).json({ success: false, message: 'Failed to create visitor' });
  }
});

// POST /approveVisitor - Resident (of same household) or Admin can approve visitor
router.post('/approveVisitor', async (req, res) => {
  try {
    // Extract fields from request body
    const { visitorId, approvedBy } = req.body;
    
    // Fetch visitor document
    const visitorRef = db.collection('visitors').doc(visitorId);
    const visitorDoc = await visitorRef.get();

    // Check if visitor exists
    if (!visitorDoc.exists) {
      return res.status(404).json({ success: false, message: 'Visitor not found' });
    }
    
    const visitorData = visitorDoc.data();
    
    // Check if status is pending
    if (visitorData.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Visitor not pending' });
    }

    // Update visitor status
    await visitorRef.update({
      status: 'approved',
      approvedBy,
      approvedAt: Timestamp.now(),
    });

    // Audit log for approval
    await addEventLog("approve_visitor", approvedBy, visitorId, { status: "approved" });
    
    // Log successful approval
    console.log(`Visitor ${visitorId} approved by ${approvedBy}`);

    // Send notification to the resident who created the visitor request
    try {
      const token = await getUserFCMToken(visitorData.createdBy);
      if (token) {
        await sendToDevice(token, {
          notification: { title: "Visitor Approved", body: `Visitor ${visitorData.name} has been approved successfully.` },
          data: { visitorId, status: "approved" }
        });
        console.log(`[NOTIFY] Approval notification sent for visitor ${visitorId}`);
      } else {
        console.log(`[NOTIFY] No valid FCM token found for UID: ${visitorData.createdBy}`);
      }
    } catch (notifyErr) {
      console.error("[NOTIFY] Error sending approval notification:", notifyErr.message);
    }

    // Return success response
    res.status(200).json({ success: true, message: 'Visitor approved successfully' });
  } catch (error) {
    // Log error and return server error
    console.error('Failed to approve visitor', error.message);
    res.status(500).json({ success: false, message: 'Failed to approve visitor' });
  }
});

// POST /denyVisitor - Resident (of same household) or Admin can deny visitor
router.post('/denyVisitor', async (req, res) => {
  try {
    // Extract fields from request body
    const { visitorId, deniedBy } = req.body;
    
    // Fetch visitor document
    const visitorRef = db.collection('visitors').doc(visitorId);
    const visitorDoc = await visitorRef.get();

    // Check if visitor exists
    if (!visitorDoc.exists) {
      return res.status(404).json({ success: false, message: 'Visitor not found' });
    }
    
    const visitorData = visitorDoc.data();
    
    // Check if status is pending
    if (visitorData.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Visitor not pending' });
    }

    // Update visitor status
    await visitorRef.update({
      status: 'denied',
      approvedBy: deniedBy, // Note: using approvedBy field for deniedBy as per schema
      approvedAt: Timestamp.now(),
    });

    // Audit log for denial
    await addEventLog("deny_visitor", deniedBy, visitorId, { status: "denied" });
    // Log successful denial
    console.log(`Visitor ${visitorId} denied by ${deniedBy}`);

    // Send notification to the resident who created the visitor request
    try {
      const token = await getUserFCMToken(visitorData.createdBy);
      if (token) {
        await sendToDevice(token, {
          notification: { title: "Visitor Denied", body: `Visitor ${visitorData.name} has been denied entry.` },
          data: { visitorId, status: "denied" }
        });
        console.log(`[NOTIFY] Denial notification sent for visitor ${visitorId}`);
      } else {
        console.log(`[NOTIFY] No valid FCM token found for UID: ${visitorData.createdBy}`);
      }
    } catch (notifyErr) {
      console.error("[NOTIFY] Error sending denial notification:", notifyErr.message);
    }

    // Return success response
    res.status(200).json({ success: true, message: 'Visitor denied successfully' });
  } catch (error) {
    // Log error and return server error
    console.error('Failed to deny visitor', error.message);
    res.status(500).json({ success: false, message: 'Failed to deny visitor' });
  }
});

// POST /checkinVisitor - Only Guard can check in a visitor after approval
router.post('/checkinVisitor', async (req, res) => {
  try {
    // Extract fields from request body
    const { visitorId, guardId } = req.body;
    
    // Fetch visitor document
    const visitorRef = db.collection('visitors').doc(visitorId);
    const visitorDoc = await visitorRef.get();

    // Check if visitor exists
    if (!visitorDoc.exists) {
      return res.status(404).json({ success: false, message: 'Visitor not found' });
    }

    const visitorData = visitorDoc.data();
    
    // Check if status is approved
    if (visitorData.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'Visitor not approved yet' });
    }

    // Check if visitor is already checked in
    if (visitorData.status === 'checked-in') {
      return res.status(400).json({ success: false, message: 'Visitor already checked in' });
    }

    // Update visitor status
    await visitorRef.update({
      status: 'checked-in',
      checkedInBy: guardId,
      checkedInAt: Timestamp.now(),
    });

    // Audit log for check-in
    await addEventLog("checkin_visitor", guardId, visitorId, { status: "checked-in" });
    
    // Log successful check-in
    console.log(`Visitor ${visitorId} checked in by guard ${guardId}`);

    // Send notification to the resident (host)
    try {
      const token = await getUserFCMToken(visitorData.hostHouseholdId);
      if (token) {
        await sendToDevice(token, {
          notification: { title: "Visitor Checked In", body: `Visitor ${visitorData.name} has checked in successfully.` },
          data: { visitorId, status: "checked-in" }
        });
        console.log(`[NOTIFY] Check-in notification sent for visitor ${visitorId}`);
      } else {
        console.log(`[NOTIFY] No valid FCM token found for UID: ${visitorData.hostHouseholdId}`);
      }
    } catch (notifyErr) {
      console.error("[NOTIFY] Error sending check-in notification:", notifyErr.message);
    }

    // Return success response
    res.status(200).json({ success: true, message: 'Visitor checked in successfully' });
  } catch (error) {
    // Log error and return server error
    console.error('Failed to check in visitor', error.message);
    res.status(500).json({ success: false, message: 'Failed to check in visitor' });
  }
});

// POST /checkoutVisitor - Only Guard can check out a visitor who is currently checked in
router.post('/checkoutVisitor', async (req, res) => {
  try {
    // Extract fields from request body
    const { visitorId, guardId } = req.body;
    
    // Fetch visitor document
    const visitorRef = db.collection('visitors').doc(visitorId);
    const visitorDoc = await visitorRef.get();

    // Check if visitor exists
    if (!visitorDoc.exists) {
      return res.status(404).json({ success: false, message: 'Visitor not found' });
    }

    const visitorData = visitorDoc.data();
    
    // Check if status is checked_in
    if (visitorData.status !== 'checked-in') {
      return res.status(400).json({ success: false, message: 'Visitor not checked in yet' });
    }

    // Update visitor status
    await visitorRef.update({
      status: 'checked-out',
    });

    // Audit log for check-out
    await addEventLog("checkout_visitor", guardId, visitorId, { status: "checked-out" });
    // Log successful check-out
    console.log(`Visitor ${visitorId} checked out by guard ${guardId}`);

    // Send notification to the resident (host)
    try {
      const token = await getUserFCMToken(visitorData.hostHouseholdId);
      if (token) {
        await sendToDevice(token, {
          notification: { title: "Visitor Checked Out", body: `Visitor ${visitorData.name} has checked out successfully.` },
          data: { visitorId, status: "checked-out" }
        });
        console.log(`[NOTIFY] Check-out notification sent for visitor ${visitorId}`);
      } else {
        console.log(`[NOTIFY] No valid FCM token found for UID: ${visitorData.hostHouseholdId}`);
      }
    } catch (notifyErr) {
      console.error("[NOTIFY] Error sending check-out notification:", notifyErr.message);
    }

    // Return success response
    res.status(200).json({ success: true, message: 'Visitor checked out successfully' });
  } catch (error) {
    // Log error and return server error
    console.error('Failed to check out visitor', error.message);
    res.status(500).json({ success: false, message: 'Failed to check out visitor' });
  }
});

// GET /visitors - Fetch all visitors ordered by createdAt desc
router.get('/visitors', async (req, res) => {
  try {
    // Query visitors collection ordered by createdAt descending
    const snapshot = await db.collection('visitors').orderBy('createdAt', 'desc').get();
    
    // Map documents to data
    const visitors = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Log fetch count
    console.log(`Visitors fetched: ${visitors.length}`);
    
    // Return visitors array
    res.status(200).json({ success: true, visitors });
  } catch (error) {
    // Log error and return server error
    console.error('Failed to fetch visitors', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch visitors' });
  }
});

// GET /visitor/:id - Fetch single visitor doc
router.get('/visitor/:id', async (req, res) => {
  try {
    // Extract visitor ID from params
    const { id } = req.params;
    
    // Fetch visitor document
    const visitorDoc = await db.collection('visitors').doc(id).get();

    // Check if visitor exists
    if (!visitorDoc.exists) {
      return res.status(404).json({ success: false, message: 'Visitor not found' });
    }

    // Log successful fetch
    console.log(`Visitor ${id} fetched successfully`);
    
    // Return visitor data
    res.status(200).json({ success: true, visitor: { id: visitorDoc.id, ...visitorDoc.data() } });
  } catch (error) {
    // Log error and return server error
    console.error('Failed to fetch visitor', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch visitor' });
  }
});

// Export the router
export default router;

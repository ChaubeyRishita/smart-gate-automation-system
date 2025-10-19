import admin from '../config/firebaseAdmin.js';
import db from '../config/firestoreConfig.js';

export async function addEventLog(action, actorUserId, subjectId, payload = {}) {
  try {
    await db.collection('events').add({
      type: action,
      actorUserId: actorUserId,
      subjectId: subjectId,
      payload: payload,
      ts: admin.firestore.Timestamp.now()
    });
    console.log(`[AUDIT] Event logged: ${action} by user ${actorUserId} for subject ${subjectId}`);
  } catch (error) {
    console.error(`[AUDIT] Failed to log event: ${error.message}`);
  }
}

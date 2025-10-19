import admin from "../config/firebaseAdmin.js";
import db from "../config/firestoreConfig.js";

const Timestamp = admin.firestore.Timestamp;

async function executeTool(toolName, args, { actorUid }) {
  try {
    console.log(`[${new Date().toISOString()}] [TOOL_EXEC] ${toolName} by ${actorUid} with args: ${JSON.stringify(args)}`);

    const { visitorId } = args;

    // Fetch visitor document
    const visitorRef = db.collection('visitors').doc(visitorId);
    const visitorDoc = await visitorRef.get();

    if (!visitorDoc.exists) {
      return { success: false, message: "Visitor not found" };
    }

    const visitorData = visitorDoc.data();

    switch (toolName) {
      case 'approve_visitor':
        if (visitorData.status !== 'pending') {
          return { success: false, message: "Visitor is not in pending status" };
        }
        await visitorRef.update({
          status: 'approved',
          approvedBy: actorUid,
          approvedAt: Timestamp.now(),
        });
        return { success: true, message: `Visitor ${visitorId} approved successfully`, visitorId };

      case 'deny_visitor':
        if (visitorData.status !== 'pending') {
          return { success: false, message: "Visitor is not in pending status" };
        }
        await visitorRef.update({
          status: 'denied',
          deniedBy: actorUid,
          deniedAt: Timestamp.now(),
        });
        // Add event for denial
        await db.collection('events').add({
          type: 'denial',
          actorUserId: actorUid,
          subjectId: visitorId,
          payload: { status: 'denied', reason: args.reason || '' },
          ts: Timestamp.now(),
        });
        return { success: true, message: `Visitor ${visitorId} denied successfully`, visitorId };

      case 'checkin_visitor':
        if (visitorData.status !== 'approved') {
          return { success: false, message: "Visitor must be approved before check-in" };
        }
        await visitorRef.update({
          status: 'checked-in',
          checkedInBy: actorUid,
          checkedInAt: Timestamp.now(),
        });
        return { success: true, message: `Visitor ${visitorId} checked in successfully`, visitorId };

      case 'checkout_visitor':
        if (visitorData.status !== 'checked-in') {
          return { success: false, message: "Visitor must be checked-in before check-out" };
        }
        await visitorRef.update({
          status: 'checked-out',
          checkedOutBy: actorUid,
          checkedOutAt: Timestamp.now(),
        });
        return { success: true, message: `Visitor ${visitorId} checked out successfully`, visitorId };

      default:
        return { success: false, message: "Unknown tool" };
    }
  } catch (error) {
    console.error(`[${new Date().toISOString()}] [TOOL_EXEC] Error executing ${toolName}: ${error.message}`);
    throw error;
  }
}

export default executeTool;

import express from "express";
import admin from "../config/firebaseAdmin.js";
import db from "../config/firestoreConfig.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import executeTool from "../utils/toolsExecutor.js";
import { sendToDevice } from "../utils/notification.js"; // Added for notifications

dotenv.config();

const router = express.Router();

// Use Firestore Timestamp
const Timestamp = admin.firestore.Timestamp;

// Helper: Fetch user's FCM token
async function getUserFCMToken(uid) {
  try {
    const userDoc = await db.collection("users").doc(uid).get();
    if (!userDoc.exists) {
      console.warn(`[CHAT][FCM] No user found for UID: ${uid}`);
      return null;
    }
    const token = userDoc.data()?.fcmToken;
    if (!token) {
      console.warn(`[CHAT][FCM] No FCM token stored for user: ${uid}`);
      return null;
    }
    return token;
  } catch (err) {
    console.error(
      `[CHAT][FCM] Error fetching FCM token for ${uid}:`,
      err.message
    );
    return null;
  }
}

// POST /chat
router.post("/chat", async (req, res) => {
  try {
    const { idToken, message } = req.body;

    // 1. Verify idToken
    if (!idToken) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid or missing token" });
    }

    let decodedToken;
    try {
      decodedToken = await admin.auth().verifyIdToken(idToken);
    } catch (error) {
      console.log(`[CHAT] Token verification failed: ${error.message}`);
      return res
        .status(401)
        .json({ success: false, message: "Invalid or missing token" });
    }

    const uid = decodedToken.uid;
    const role = decodedToken.role || "resident"; // Default to resident if no role

    console.log(
      `[${new Date().toISOString()}] [CHAT] user ${uid} (role=${role}) message: ${message}`
    );

    // 2. Prepare Gemini client
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("[CHAT] GEMINI_API_KEY not set");
      return res
        .status(500)
        .json({ success: false, message: "Server configuration error" });
    }

    const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelName });

    // 3. Define tools
    const tools = [
      {
        functionDeclarations: [
          {
            name: "approve_visitor",
            description:
              "Approve a visitor request. Only admins or residents of the host household can approve.",
            parameters: {
              type: "object",
              properties: {
                visitorId: {
                  type: "string",
                  description: "The ID of the visitor to approve.",
                },
              },
              required: ["visitorId"],
            },
          },
          {
            name: "deny_visitor",
            description:
              "Deny a visitor request. Only admins or residents of the host household can deny.",
            parameters: {
              type: "object",
              properties: {
                visitorId: {
                  type: "string",
                  description: "The ID of the visitor to deny.",
                },
                reason: {
                  type: "string",
                  description: "Optional reason for denial.",
                },
              },
              required: ["visitorId"],
            },
          },
          {
            name: "checkin_visitor",
            description:
              "Check in an approved visitor. Only guards or admins can check in.",
            parameters: {
              type: "object",
              properties: {
                visitorId: {
                  type: "string",
                  description: "The ID of the visitor to check in.",
                },
              },
              required: ["visitorId"],
            },
          },
          {
            name: "checkout_visitor",
            description:
              "Check out a checked-in visitor. Only guards or admins can check out.",
            parameters: {
              type: "object",
              properties: {
                visitorId: {
                  type: "string",
                  description: "The ID of the visitor to check out.",
                },
              },
              required: ["visitorId"],
            },
          },
        ],
      },
    ];

    // 4. Send to Gemini
    const prompt = `
You are an AI Copilot for a Visitor Management System (VMS). Your job is to interpret user messages and decide which backend action (tool) to call — approve, deny, check-in, or check-out — for a specific visitor.

---

### Your Role
You act as an intelligent intermediary between the user and the backend system.
When users type commands in natural language, you must identify:
- Which **action** (approve / deny / check-in / check-out) they want to perform.
- Which **visitor** they are referring to — either by visitor ID or name.

Your response should call the appropriate function (tool) with a single argument:
**visitorId** — representing the visitor's unique ID if available.

---

### Tool-Calling Rules

1. **If the user provides a visitor ID directly (e.g., “approve vMSNSVXt9f80UYoZuT1h”),**
   - Call the appropriate tool and pass that ID as the value for 'visitorId'.
   - Example:
     - User: “Check in visitor vMSNSVXt9f80UYoZuT1h”
     - Your Action: \`checkin_visitor({ visitorId: "vMSNSVXt9f80UYoZuT1h" })\`

2. **If the user provides only the visitor's name (e.g., “Approve Drake” or “Deny visitor Sarah”),**
   - Call the same appropriate tool, but **do not attempt to use the name directly as the ID.**
   - Instead, pass control to the backend logic, which will:
     - Parse the visitor's name from your message,
     - Query the Firestore database to find the correct visitor record,
     - Retrieve the corresponding visitor ID and other required data (like role and household),
     - Then execute the correct action.
   - Example:
     - User: “Approve Drake”
     - Your Action: \`approve_visitor()\` (no hardcoded visitorId string — the backend will resolve it automatically).

3. **Never ask the user for clarification or the visitor ID.**
   - If the user's intent is clear, confidently call the correct tool.
   - The backend handles all ambiguity resolution and ID lookups.

4. **If the message does not correspond to any visitor action (e.g., greetings, general chat, or unclear commands),**
   - Respond conversationally without calling any tool.

---

### System Workflow Summary

- You identify **intent** → choose the right tool.
- You identify **entity (visitor)** → either via ID (direct) or name (implicit).
- The backend handles all database lookups, permission checks, and notification triggers.

---

### Examples

Example 1 - With Visitor Name  
User: “Approve John”  
→ Action: \`approve_visitor()\`  
(Backend resolves “John” to the correct visitor ID.)

Example 2 - With Visitor ID  
User: “Check out visitor vMSNSVXt9f80UYoZuT1h”  
→ Action: \`checkout_visitor({ visitorId: "vMSNSVXt9f80UYoZuT1h" })\`

Example 3 - General Conversation  
User: “Who can approve visitors?”  
→ Respond normally, do not call any function.

Example 4 - Ambiguous Commands  
User: “Hey, can you help me with visitors?”  
→ Respond conversationally, no tool invocation.

---

### Key Rule Recap

- If **ID** is provided → use it directly in 'visitorId'.  
- If **Name** is provided → just call the appropriate tool (backend will resolve ID).  
- Never request clarification or repeat back the command.  
- Never substitute the visitor name as the 'visitorId' string.  
- Your job is only to pick the correct tool and hand control to the backend resolution steps.
`;


    // const result = await model.generateContent({
    //   contents: [{ role: "user", parts: [{ text: message }] }],
    //   generationConfig: {
    //     temperature: 0.1,
    //   },
    //   tools: tools,
    // });

    const result = await model.generateContent({
      contents: [
        { role: "user", parts: [{ text: prompt + "\n\nUser: " + message }] },
      ],
      generationConfig: {
        temperature: 0.1,
      },
      tools: tools,
    });

    const response = await result.response;
    const candidates = response.candidates;

    if (!candidates || candidates.length === 0) {
      return res
        .status(200)
        .json({ success: true, message: "No response from model" });
    }

    const candidate = candidates[0];
    const parts = candidate.content.parts;

    // Check for function calls
    const functionCalls = parts.filter((part) => part.functionCall);

    if (functionCalls.length > 0) {
      const functionCall = functionCalls[0].functionCall;
      const toolName = functionCall.name;
      const args = functionCall.args;

      // --- START: FINAL RESOLUTION LOGIC (robust name extraction) ---
      if (
        !args.visitorId &&
        [
          "approve_visitor",
          "deny_visitor",
          "checkin_visitor",
          "checkout_visitor",
        ].includes(toolName)
      ) {
        // Try to extract the visitor name from natural phrases
        const visitorNameMatch = message.match(
          /\b(?:please\s+)?(?:can\s+you\s+)?(approve(?:d)?|deny(?:ed)?|check\s?in|check\s?out)\b[\s:]+([a-zA-Z\s]+)/i
        );
        let visitorName = visitorNameMatch ? visitorNameMatch[2].trim() : null;

        if (visitorName) {
          console.log(
            `[CHAT] Attempting to resolve visitor name: ${visitorName}`
          );

          // Normalize to lowercase
          visitorName = visitorName.toLowerCase();

          // 1. Get user's household ID if applicable
          const userDoc = await db.collection("users").doc(uid).get();
          const hostHouseholdId = userDoc.exists
            ? userDoc.data().householdId
            : null;

          // 2?. Pick status filter based on action
          let expectedStatus = "pending";
          if (toolName === "checkin_visitor") expectedStatus = "approved";
          else if (toolName === "checkout_visitor")
            expectedStatus = "checked-in";

          // 3?. Build Firestore query
          let query = db
            .collection("visitors")
            .where("nameLower", "==", visitorName)
            .where("status", "==", expectedStatus);

          if (role === "resident" && hostHouseholdId) {
            query = query.where("hostHouseholdId", "==", hostHouseholdId);
          }

          const visitorSnapshot = await query.limit(5).get();

          if (visitorSnapshot.empty) {
            console.log(
              `[CHAT] No visitor named '${visitorName}' found with status '${expectedStatus}'`
            );
            return res.status(404).json({
              success: false,
              message: `No visitor named '${visitorName}' found with status '${expectedStatus}'. Please provide the visitor ID.`,
            });
          }

          if (visitorSnapshot.size > 1) {
            const names = visitorSnapshot.docs
              .map((doc) => doc.data().name)
              .join(", ");
            return res.status(400).json({
              success: false,
              message: `Multiple visitors named '${visitorName}' found (${names}). Please specify the visitor ID.`,
            });
          }

          // 4?. Exactly one match found — assign its ID
          args.visitorId = visitorSnapshot.docs[0].id;
          console.log(
            `[CHAT] Resolved '${visitorName}' to visitor ID: ${args.visitorId}`
          );
        }
      }
      // --- END: FINAL RESOLUTION LOGIC ---

      console.log(
        `[${new Date().toISOString()}] [CHAT] user ${uid} (role=${role}) -> model_tool=${toolName} args=${JSON.stringify(
          args
        )}`
      );

      if (!args.visitorId) {
        validationMessage =
          "Visitor ID is missing and could not be resolved from the name. Please include the visitor ID in your command.";
        return res
          .status(400)
          .json({ success: false, message: validationMessage });
      }

      // 5. Validate tool call
      let validationPassed = false;
      let validationMessage = "";

      if (toolName === "approve_visitor" || toolName === "deny_visitor") {
        if (role === "admin") {
          validationPassed = true;
        } else if (role === "resident") {
          // Check if resident is from host household
          const visitorDoc = await db
            .collection("visitors")
            .doc(args.visitorId)
            .get();
          if (visitorDoc.exists) {
            const visitorData = visitorDoc.data();
            const userDoc = await db.collection("users").doc(uid).get();
            if (
              userDoc.exists &&
              userDoc.data().householdId === visitorData.hostHouseholdId
            ) {
              validationPassed = true;
            } else {
              validationMessage =
                "You are not authorized to manage visitors for this household.";
            }
          } else {
            validationMessage = "Visitor not found.";
          }
        } else {
          validationMessage = "Insufficient permissions.";
        }
      } else if (
        toolName === "checkin_visitor" ||
        toolName === "checkout_visitor"
      ) {
        if (role === "guard" || role === "admin") {
          // Additional state check
          const visitorDoc = await db
            .collection("visitors")
            .doc(args.visitorId)
            .get();
          if (visitorDoc.exists) {
            const visitorData = visitorDoc.data();
            if (
              toolName === "checkin_visitor" &&
              visitorData.status !== "approved"
            ) {
              validationMessage = "Visitor must be approved before check-in.";
            } else if (
              toolName === "checkout_visitor" &&
              visitorData.status !== "checked-in"
            ) {
              validationMessage =
                "Visitor must be checked-in before check-out.";
            } else {
              validationPassed = true;
            }
          } else {
            validationMessage = "Visitor not found.";
          }
        } else {
          validationMessage =
            "Only guards or admins can check in/out visitors.";
        }
      }

      if (!validationPassed) {
        console.log(
          `[${new Date().toISOString()}] [CHAT] validation FAILED: ${validationMessage}`
        );
        return res
          .status(403)
          .json({ success: false, message: validationMessage });
      }

      console.log(`[${new Date().toISOString()}] [CHAT] validation OK`);

      // 6. Execute tool
      const toolResult = await executeTool(toolName, args, { actorUid: uid });

      // 6.1: Send Notification based on action
      try {
        const visitorDoc = await db
          .collection("visitors")
          .doc(args.visitorId)
          .get();
        if (visitorDoc.exists) {
          const visitorData = visitorDoc.data();
          let notificationTitle = "";
          let notificationBody = "";

          switch (toolName) {
            case "approve_visitor":
              notificationTitle = "Visitor Approved";
              notificationBody = `Visitor ${visitorData.name} has been approved successfully.`;
              break;
            case "deny_visitor":
              notificationTitle = "Visitor Denied";
              notificationBody = `Visitor ${visitorData.name} has been denied entry.`;
              break;
            case "checkin_visitor":
              notificationTitle = "Visitor Checked In";
              notificationBody = `Visitor ${visitorData.name} has checked in successfully.`;
              break;
            case "checkout_visitor":
              notificationTitle = "Visitor Checked Out";
              notificationBody = `Visitor ${visitorData.name} has checked out successfully.`;
              break;
          }

          // Fetch token for current user or target resident/admin
          const actorToken = await getUserFCMToken(uid);
          if (actorToken) {
            await sendToDevice(actorToken, {
              notification: {
                title: notificationTitle,
                body: notificationBody,
              },
              data: { visitorId: args.visitorId, status: visitorData.status },
            });
            console.log(`[CHAT][NOTIFY] Sent ${toolName} notification via FCM`);
          }
        }
      } catch (notifyErr) {
        console.error(
          `[CHAT][NOTIFY] Error sending chat-based notification:`,
          notifyErr.message
        );
      }

      // 7. Log audit event
      await db.collection("events").add({
        type: toolName,
        actorUserId: uid,
        subjectId: args.visitorId,
        payload: args,
        ts: Timestamp.now(),
      });

      return res
        .status(200)
        .json({ success: true, message: toolResult.message, toolResult });
    } else {
      // Normal text response
      const textParts = parts.filter((part) => part.text);
      const messageText = textParts.map((part) => part.text).join(" ");
      return res.status(200).json({ success: true, message: messageText });
    }
  } catch (error) {
    console.error(
      `[${new Date().toISOString()}] [CHAT] Error: ${error.message}`
    );
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
});

export default router;

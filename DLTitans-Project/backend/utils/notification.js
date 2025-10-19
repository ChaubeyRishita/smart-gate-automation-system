import admin from "../config/firebaseAdmin.js";

/**
 * Helper function to format console logs with timestamp.
 * @param {string} tag - A tag for the log (e.g., "SEND_TO_DEVICE").
 * @param {string} msg - The message to log.
 */
function formatLog(tag, msg) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${tag}] ${msg}`);
}

/**
 * Sends a push notification to a single device using FCM.
 * @param {string} token - The FCM registration token of the device.
 * @param {object} payload - The notification payload.
 * @param {object} payload.notification - Required: { title: string, body: string }
 * @param {object} [payload.data] - Optional: Additional data key-value pairs.
 * @returns {object} { success: boolean, result?: any, error?: string }
 */
export async function sendToDevice(token, payload) {
  try {
    // Defensive checks
    if (!token || typeof token !== 'string') {
      throw new Error('Invalid or missing FCM token');
    }
    if (!payload || !payload.notification || !payload.notification.title || !payload.notification.body) {
      throw new Error('Invalid payload: notification with title and body is required');
    }

    // Prepare the message
    const message = {
      token,
      notification: payload.notification,
      data: payload.data || {},
      // Cross-platform defaults
      // apns: {
      //   payload: {
      //     aps: {
      //       sound: 'default',
      //     },
      //   },
      // },
      // webpush: {
      //   notification: {
      //     icon: '/icon.png', // Example, adjust as needed
      //   },
      // },
    };

    const result = await admin.messaging().send(message);
    formatLog('SEND_TO_DEVICE', `Notification sent successfully to token: ${token.substring(0, 10)}...`);
    return { success: true, result };
  } catch (error) {
    formatLog('SEND_TO_DEVICE', `Failed to send notification: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Sends a push notification to a topic using FCM.
 * @param {string} topic - The FCM topic name (e.g., "all").
 * @param {object} payload - The notification payload.
 * @param {object} payload.notification - Required: { title: string, body: string }
 * @param {object} [payload.data] - Optional: Additional data key-value pairs.
 * @returns {object} { success: boolean, result?: any, error?: string }
 */
export async function sendToTopic(topic, payload) {
  try {
    // Defensive checks
    if (!topic || typeof topic !== 'string') {
      throw new Error('Invalid or missing topic');
    }
    if (!payload || !payload.notification || !payload.notification.title || !payload.notification.body) {
      throw new Error('Invalid payload: notification with title and body is required');
    }

    // Prepare the message
    const message = {
      topic,
      notification: payload.notification,
      data: payload.data || {},
      // Cross-platform defaults
      apns: {
        payload: {
          aps: {
            sound: 'default',
          },
        },
      },
      webpush: {
        notification: {
          icon: '/icon.png', // Example, adjust as needed
        },
      },
    };

    const result = await admin.messaging().send(message);
    formatLog('SEND_TO_TOPIC', `Notification sent successfully to topic: ${topic}`);
    return { success: true, result };
  } catch (error) {
    formatLog('SEND_TO_TOPIC', `Failed to send notification: ${error.message}`);
    return { success: false, error: error.message };
  }
}

import admin from "../config/firebaseAdmin.js";

// Replace with your actual user UID
const uid = "1TwFuhJQ9BPZXKdFXNUUWRVomWB2";

(async () => {
  try {
    const customToken = await admin.auth().createCustomToken(uid);
    console.log("\nCustom Token generated successfully:\n");
    console.log(customToken);
  } catch (error) {
    console.error("\nError generating custom token:", error.message);
  }
})();

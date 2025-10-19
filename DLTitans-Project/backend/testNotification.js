import './config/firebaseAdmin.js'; // Import Firebase Admin initialization
import { sendToDevice, sendToTopic } from './utils/notification.js';

// Mock valid token (in real scenario, use actual FCM token)
const mockToken = 'mock-fcm-token-for-testing';
const mockTopic = 'test-topic';

// Test payload
const validPayload = {
  notification: { title: 'Test Title', body: 'Test Body' },
  data: { key: 'value' }
};

const invalidPayload = { notification: { title: 'Test' } }; // Missing body
const emptyPayload = {};
const nullToken = null;
const emptyToken = '';

async function runTests() {
  console.log('Starting thorough testing of notification.js...\n');

  // Test sendToDevice - Happy path (will fail due to mock token, but test structure)
  console.log('1. sendToDevice - Valid inputs');
  let result = await sendToDevice(mockToken, validPayload);
  console.log('Result:', result);

  // Test sendToDevice - Invalid token
  console.log('\n2. sendToDevice - Invalid token (null)');
  result = await sendToDevice(nullToken, validPayload);
  console.log('Result:', result);

  console.log('\n3. sendToDevice - Invalid token (empty string)');
  result = await sendToDevice(emptyToken, validPayload);
  console.log('Result:', result);

  // Test sendToDevice - Invalid payload
  console.log('\n4. sendToDevice - Invalid payload (missing body)');
  result = await sendToDevice(mockToken, invalidPayload);
  console.log('Result:', result);

  console.log('\n5. sendToDevice - Invalid payload (empty object)');
  result = await sendToDevice(mockToken, emptyPayload);
  console.log('Result:', result);

  // Test sendToTopic - Happy path
  console.log('\n6. sendToTopic - Valid inputs');
  result = await sendToTopic(mockTopic, validPayload);
  console.log('Result:', result);

  // Test sendToTopic - Invalid topic
  console.log('\n7. sendToTopic - Invalid topic (null)');
  result = await sendToTopic(null, validPayload);
  console.log('Result:', result);

  console.log('\n8. sendToTopic - Invalid topic (empty string)');
  result = await sendToTopic('', validPayload);
  console.log('Result:', result);

  // Test sendToTopic - Invalid payload
  console.log('\n9. sendToTopic - Invalid payload (missing body)');
  result = await sendToTopic(mockTopic, invalidPayload);
  console.log('Result:', result);

  console.log('\n10. sendToTopic - Invalid payload (empty object)');
  result = await sendToTopic(mockTopic, emptyPayload);
  console.log('Result:', result);

  console.log('\nTesting complete.');
}

runTests().catch(console.error);

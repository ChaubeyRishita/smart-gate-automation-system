// Import required modules
import express from 'express';
import visitorRoutes from './visitorRoutes.js';

// Create a router instance
const router = express.Router();

// Use visitor routes
router.use('/visitor', visitorRoutes);


// Route for chat functionality
router.post('/chat', (req, res) => {
  // TODO: Implement chat logic
  res.json({ message: 'Chat endpoint - to be implemented' });
});

// Route for notifications
router.post('/notify', (req, res) => {
  // TODO: Implement notification logic
  res.json({ message: 'Notify endpoint - to be implemented' });
});

// Export the router
export default router;

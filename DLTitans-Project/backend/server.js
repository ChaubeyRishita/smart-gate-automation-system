// Import required modules
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// import './config/firebaseAdmin.js'; // Import Firebase Admin initialization
// import './config/firestoreConfig.js'; // Import Firestore configuration

// Get the directory name for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from .env file
dotenv.config();

// Create an Express application
const app = express();

// Middleware setup
app.use(express.json()); // Parse JSON bodies
app.use(cors()); // Enable CORS for all routes

// Base route for health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Import and use routes from the routes folder
import routes from './routes/index.js';
import visitorRoutes from './routes/visitorRoutes.js';
import chatRoute from './routes/chatRoute.js';
import authRoutes from './routes/authRoutes.js';

app.use('/', routes);
app.use('/api/visitors', visitorRoutes);
app.use('/api', chatRoute);   // or app.use('/api/chat', chatRoute) — the route file expects POST /chat
app.use('/api/auth', authRoutes);


// Set the port from environment variable or default to 5000
const PORT = process.env.PORT || 5000;

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// -------------------------

// Global error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Something broke!');
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});


// -------------------------

// Export the Express app for potential use in other modules
export default app;

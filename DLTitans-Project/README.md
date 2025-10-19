# MyGate-Style Community App (DL Titans Assignment)

## 1. Project Overview
This project replicates a **MyGate-style gated community system** where residents can pre-authorize visitors, guards manage entry/exit, and admins oversee operations. The platform includes:
- Role-based authentication using Firebase Auth and custom claims.
- Visitor approvals, denials, check-ins, and check-outs.
- Real-time push notifications using Firebase Cloud Messaging (FCM).
- Immutable audit logging.
- An `AI Copilot (Gemini 2.5 Flash)` that executes actions like “approve Ramesh” or “check in Mr Verma”.

---

## 2. System Architecture
**Frontend:** React (Vite)  
**Backend:** Node.js + Express  
**Database:** Firestore (users, visitors, events, households)  
**Authentication:** Firebase Auth + custom claims  
**Notifications:** Firebase Cloud Messaging  
**AI Model:** Gemini 2.5 Flash  
**Hosting:** Frontend (Vercel), Backend (Render)

Architecture Flow:

```bash
Client (Resident | Guard | Admin)
↓ Firebase Auth (ID Token) + Custom Claims
Backend (Express Server)
↓ Validates Role & State
Firestore ←→ FCM Push ←→ Devices
↓
Gemini 2.5 Flash (AI Copilot)
```
---

## 3. Setup Instructions

Follow these steps to set up the project locally after cloning it from the GitHub repository.

### Prerequisites
- Node.js (version 16 or higher) installed on your system.
- npm (comes with Node.js) or yarn.
- Git installed.
- A Firebase project set up (for backend and frontend configurations).

### Step 1: Clone the Repository
Clone the repository from GitHub to your local machine.

```bash
git clone <repository-url>
cd DLTitans-Project
```
Replace `<repository-url>` with the actual GitHub repository URL.

### Step 2: Set Up the Backend
Navigate to the backend directory and install the dependencies.

```bash
cd backend
npm install
```
Create the `.env` file by copying from the provided `.env.example` file and fill in the required environment variables (e.g., Firebase configuration, API keys, etc.).

```bash
cp .env.example .env
```
Edit the `.env` file with your specific values. Ensure all necessary environment variables are set, such as Firebase service account keys, database URLs, and any other secrets.

### Step 3: Set Up the Frontend
Navigate to the frontend directory and install the dependencies.

```bash
cd ../frontend
npm install
```
Create the `.env` file by copying from the provided `.env.example` file and fill in the required environment variables (e.g., Firebase configuration, API endpoints, etc.).

```bash
cp .env.example .env
```
Edit the `.env` file with your specific values. Ensure all necessary environment variables are set, such as Firebase API keys and project IDs.

### Step 4: Configure Firebase
- Ensure your Firebase project is set up with Firestore, Authentication, and any other required services.
- Update the Firebase configuration files (`firebase.json`, `firestore.rules`, etc.) if needed.
- For the backend, verify `backend/config/firebaseAdmin.js` and `backend/config/firestoreConfig.js` are correctly configured with your Firebase project details.
- For the frontend, verify `frontend/src/utils/firebase.js` is set up with your Firebase web app configuration.

### Step 5: Seed the Database (Optional)
If you need to populate the database with initial data, run the seed script.

```bash
cd ../backend
node seed/seedData.js
```

### Step 6: Run the Application
Start the backend server.

```bash
cd backend
npm start
```
In a new terminal, start the frontend development server.

```bash
cd frontend
npm run dev
```
The frontend should now be accessible at `http://localhost:5173` (or the port specified in your Vite config), and the backend at `http://localhost:5000` (or as configured).

## 4. Role-Based Access Control (RBAC)
- `Resident` - Create, approve, deny visitors of their own household
- `Guard` - Check in/out approved visitors
- `Admin` - Manage all visitors and oversee all operations
- `Default Role` - New signups are Residents

Enforced through Firebase custom claims and Firestore Security Rules.

## 5. AI Copilot (Chat)

### Model: 
`Gemini 2.5 Flash`

### Available Tools

```bash
approve_visitor(visitorId: string)
deny_visitor(visitorId: string, reason?: string)
checkin_visitor(visitorId: string)
checkout_visitor(visitorId: string)
```
### Behavior

- When a user provides a **visitor ID**, the Copilot directly executes the command.

- When a user provides only a visitor name, the backend performs resolution logic:
  - Queries Firestore for that visitor.
  - Verifies state (pending, approved, checked-in).
  - Executes the appropriate tool.
- All actions trigger notifications and audit logs.

## 6. Notifications
- `Visitor Created` - Push notification received by **Resident/Admin**
- `Approved/Denied` - Push notification received by **Guard/Resident**
- `Checked-In/Out` - Push notification received by **All roles**

Notifications are sent via **FCM HTTP v1** through **Firebase Admin SDK**.
Each user stores their device token in Firestore under `/users/{uid}/fcmToken`.

## 7. Audit Logging

Every critical action appends a record in `events`:

```json
{
  "type": "approve_visitor",
  "actorUserId": "uid123",
  "subjectId": "visitor456",
  "payload": {...},
  "ts": "timestamp"
}
```
Audit logs are immutable and timestamped.

## 8. Security & Privacy
- Role enforcement via custom claims and Security Rules.
- Server validates every tool/action call.
- Environment secrets stored in `.env`.
- MFA recommended for admin accounts.

## 9. API Endpoints

```bash
POST /api/visitors/createVisitor
POST /api/visitors/approveVisitor
POST /api/visitors/denyVisitor
POST /api/visitors/checkinVisitor
POST /api/visitors/checkoutVisitor
POST /api/chat
GET  /api/visitors/visitors
GET  /api/visitors/visitor/:id
```

## 10. Data Model
- `users` - displayName, email, householdId, role, fcmToken, createdAt
- `visitors` - name, nameLower, phone, purpose, hostHouseholdId, status, approvedBy, approvedAt, createdAt
- `events` - type, actorUserId, subjectId, payload, ts
- `households` - address, createdAt, householdId, residentsId

## 11. Cost & Deployment
- Gemini 2.5 Flash API cost: minimal (chat-based invocation only).
- Firebase Spark Plan: free for Auth + Firestore + FCM.
- Frontend deployed on Vercel, backend on Render.

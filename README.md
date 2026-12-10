# NexusERP — MERN ERP & Task Management System

A production-style, role-based Enterprise Resource Planning (ERP) and Task Management System built with the MERN stack (**MongoDB Atlas, Express.js, React.js, Node.js**), **Redux Toolkit**, and **Tailwind CSS v4**.

## Key Features

- **Role-Based Access Control (RBAC)**: Strict `super_admin` and `user` roles enforced on both backend middleware and frontend routes.
- **Secure Authentication**: JWT authentication, `bcryptjs` password hashing, inactive user blocking, password change, and idempotent Super Admin seeding.
- **Super Admin Dashboard**: Real-time database statistics (users, tasks, overdue counts, completion rate), Recharts status distribution chart, and recent audit activity feed.
- **User Management**: Full CRUD, search, status/department filtering, pagination, activate/deactivate toggle, password reset, CSV export, and safe task reassignment on user deletion.
- **Task Management**: Full CRUD, assignment/reassignment to active users, date validation, overdue calculation, Table & Kanban views, search/filter/sort/pagination, and CSV export.
- **User Dashboard & My Tasks**: Personal metrics, upcoming deadlines, and task progress/status/remarks updates.
- **Notifications & Audit Logs**: In-app notifications with unread badge and system-wide audit trail.

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS v4, Redux Toolkit, React Router DOM, Axios, Lucide React, React Hot Toast, Recharts
- **Backend**: Node.js, Express.js, MongoDB Atlas, Mongoose, JWT, bcryptjs, Helmet, CORS, Express Rate Limit

## MongoDB Atlas Setup

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions.
3. Under **Network Access**, add your IP address (or `0.0.0.0/0` for development/testing).
4. Click **Connect -> Drivers**, copy the connection string, and replace `<username>`, `<password>`, and database name in `server/.env`.

## Installation & Running

### 1. Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Edit server/.env and set your MONGODB_URI and JWT_SECRET
npm run seed
npm run dev
```

### 2. Frontend Setup
```bash
cd client
npm install
cp .env.example .env
npm run dev
```

### 3. Production Build
```bash
cd client
npm run build
```

## Architecture & Data Flow

- **Backend (MVC)**: `routes/` -> `middleware/authMiddleware.js` -> `controllers/` -> `models/` (Mongoose) + `services/` (Audit & Notifications) -> `middleware/errorMiddleware.js`.
- **Authentication Flow**: Client submits credentials to `POST /api/auth/login` -> Server verifies password & active status -> Returns JWT -> Client stores token in `localStorage` and attaches `Authorization: Bearer <token>` via Axios interceptor.
- **Redux Data Flow**: Components dispatch `createAsyncThunk` actions (`authSlice`, `userSlice`, `taskSlice`, `dashboardSlice`) -> Axios calls Express API -> `extraReducers` update store state (`pending`, `fulfilled`, `rejected`).
- **Database Relationships**: `Task.assignedTo` and `Task.assignedBy` reference `User._id`; `Notification.recipient` references `User._id` and `relatedTask` references `Task._id`; `AuditLog.performedBy` references `User._id`.

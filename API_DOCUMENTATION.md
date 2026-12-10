# API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require header: `Authorization: Bearer <token>`

## Authentication (`/api/auth`)
- `POST /auth/login` — Authenticate user with `{ email, password }`. Returns `{ user, token }`.
- `POST /auth/logout` — Log out current user (protected).
- `GET /api/auth/me` — Get current authenticated user profile (protected).
- `PATCH /api/auth/profile` — Update permitted profile fields `{ fullName, phone }` (protected).
- `PATCH /api/auth/change-password` — Change password `{ currentPassword, newPassword }` (protected).

## Users (`/api/users`) — `super_admin` only
- `GET /api/users` — List users with `search`, `status`, `department`, `role`, `page`, `limit`.
- `GET /api/users/:id` — Get single user details & task stats.
- `POST /api/users` — Create new user.
- `PUT /api/users/:id` — Update user details.
- `PATCH /api/users/:id/status` — Toggle active/inactive status.
- `PATCH /api/users/:id/reset-password` — Reset user password `{ newPassword }`.
- `DELETE /api/users/:id` — Delete user (safely reassigns associated tasks).

## Tasks (`/api/tasks`)
- `GET /api/tasks` — List tasks (Super Admin sees all; User sees only assigned tasks). Supports `search`, `status`, `priority`, `assignedTo`, `overdue`, `sortBy`, `sortOrder`, `page`, `limit`.
- `GET /api/tasks/:id` — Get task details (Users restricted to own tasks).
- `POST /api/tasks` — Create & assign task (`super_admin` only).
- `PUT /api/tasks/:id` — Update task (`super_admin` full edit; `user` status/progress/remarks only).
- `PATCH /api/tasks/:id/progress` — Update task progress/status/remarks/attachments.
- `POST /api/tasks/:id/submit` — Submit assigned task for Super Admin review.
- `PATCH /api/tasks/:id/review` — Approve, reject, or reopen a task with feedback (`super_admin` only).
- `POST /api/tasks/:id/comments` — Add a comment to a task.
- `DELETE /api/tasks/:id` — Delete task (`super_admin` only).

## Dashboard (`/api/dashboard`)
- `GET /api/dashboard/admin` — Super Admin real-time stats, status distribution, recent activities (`super_admin` only).
- `GET /api/dashboard/user` — User personal stats & upcoming deadlines.

## Notifications & Audit Logs
- `GET /api/notifications` — Get user notifications & unread count.
- `PATCH /api/notifications/read-all` — Mark all notifications as read.
- `PATCH /api/notifications/:id/read` — Mark single notification as read.
- `GET /api/audit-logs` — Get paginated audit logs (`super_admin` only).

# Debugging Report

This report documents actual issues encountered during implementation and verification.

## 1. Frontend Build Failed (`'vite' is not recognized`)
- **Affected file**: `client/package.json` / `client/node_modules`
- **Root cause**: `npm install` in `client` had not completed in the sandboxed environment due to network isolation.
- **How identified**: Running `cd client; npm run build` exited with code 1 (`'vite' is not recognized as an internal or external command`).
- **Fix applied**: Re-ran `cd client; npm install` with network access enabled.
- **Why the fix works**: Installs `vite`, `@tailwindcss/vite`, and all frontend dependencies into `client/node_modules`.
- **Verification result**: Verified via `cd client; npm run build` (see final verification status).

## 2. Live MongoDB Atlas End-to-End Testing
- **Status**: **Pending external credentials (`MONGODB_URI`)**.
- **Details**: Per project requirements, no local or mock database was substituted. Once `server/.env` is configured with a valid MongoDB Atlas `MONGODB_URI`, run `npm run seed` and `npm run dev` in `server/` to execute the full 18-step live workflow.

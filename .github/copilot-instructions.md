# Copilot Instructions for GMS Codebase

## Project Overview

- This is a large Next.js monorepo for HR, attendance, and company management, using React, Tailwind, and custom hooks.
- Major features: multi-company permissions, dynamic roles, attendance, email templates, and employee management.
- Key directories:
  - `src/app/`: Next.js app routes and pages (e.g., `hr/employee`, `hr/attendence`)
  - `src/components/`: UI and form components, organized by domain
  - `src/hooks/`: Custom React hooks for API/data logic
  - `src/lib/`: Shared libraries (API, auth, etc.)
  - `scripts/`: Data seeding and migration scripts
  - `docs/`: Architecture, integration, and feature documentation

## Key Patterns & Conventions

- **API Data:** Use hooks in `src/hooks/` (e.g., `useApi.js`, `useCrud.js`) for all data fetching/mutation. Avoid direct fetch/axios in components.
- **Permissions:** Multi-company and dynamic permission logic is in `src/hooks/usePermissions.js` and `src/hooks/useUserCompanyRoles.js`. See `DYNAMIC_PERMISSIONS_GUIDE.md` and `MULTI_COMPANY_PERMISSIONS.md`.
- **Forms:** Use controlled components. Form state is usually managed with `useState` and updated via `handleChange`.
- **Filtering/Search:** Filters are passed as objects to hooks. Always debounce search terms before API calls.
- **UI:** Use components from `src/components/ui/` for consistency. Pagination, modals, and banners are reusable.
- **Date Handling:** All date/times are handled in UTC. See `test-timezone-handling.js` and `TIMEZONE_INTEGRATION_SUMMARY.md`.
- **Seeding:** Use scripts in `scripts/` for initial data and permissions. See `seedPermissions.js`, `seedSystemUser.js`.

## Developer Workflows

- **Dev server:** `npm run dev` (Next.js)
- **Seeding:** `node scripts/seedPermissions.js` (or other scripts in `scripts/`)
- **Testing:** Run test files directly with `node` (e.g., `node test-user-company-role-model.js`)
- **Linting:** `npm run lint` (uses `eslint.config.mjs`)
- **Build:** `npm run build`

## Integration Points

- **Email:** Email templates and services in `src/components/email-templates/` and `docs/EMAIL_SERVICE_DOCUMENTATION.md`.
- **Attendance:** Attendance upload and processing in `docs/ATTENDANCE_UPLOAD_DOCUMENTATION.md`.
- **External:** AWS SES integration example in `examples/aws-ses-email-service-payload.json`.

## Examples

- See `examples/` for API usage and integration patterns.
- See `ENHANCED_USECRUD_USAGE.md` for advanced CRUD patterns.

## Tips for AI Agents

- Always check `docs/` for feature-specific guides before making changes.
- When adding features, follow the structure and naming in `src/app/` and `src/components/`.
- For permissions or roles, update both backend scripts and frontend hooks.
- Use UTC for all date/time logic.
- Prefer hooks and shared utilities over duplicating logic in components.

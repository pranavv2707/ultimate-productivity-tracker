# Deployment Checklist

## Pre-Deploy
- Ensure `DATABASE_URL` is configured in the deployment environment.
- Run TypeScript checks and tests locally.
- Apply latest Drizzle migrations.
- Confirm authentication callback and cookie domain settings for production URL.

## Build & Release
- Run the production build.
- Start the server in production mode and verify `/api/trpc` responds.
- Verify core app tabs: dashboard, academics, music, gym, food, projects, analytics.
- Validate CRUD flows for assignments, tasks/subtasks, and milestones.

## Post-Deploy Smoke Tests
- Sign in and sign out flow works.
- Create/edit data in each tracker and refresh to confirm persistence.
- Validate project completion percentage updates after toggling task/subtask/milestone completion.
- Verify toast notifications appear for successful and failed actions.

## Monitoring
- Track server logs for API errors and auth failures.
- Track client errors for failed queries/mutations.
- Review DB health metrics during first 24 hours after release.

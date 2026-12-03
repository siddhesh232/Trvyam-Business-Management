# Trvyam Management - mobile app (React Native + TypeScript)

React Native 0.88 (CLI, not Expo), React 19, Redux Toolkit, React Navigation 7, Axios, React Hook Form + Zod,
`react-native-keychain` (secure token storage), `react-native-bootsplash` (native launch screen), `react-native-svg` (icons).
Bundle / application id: `com.trvyam.management` (**confirm before store release**). Brand colour `#253300` on `#F7F5EC`.

## Run it
```bash
cd Frontend
npm ci                      # .npmrc sets legacy-peer-deps
cp .env.example .env        # API_BASE_URL (Android emulator: http://10.0.2.2:5000/api/v1)
npm start                   # Metro
npm run android             # needs Android Studio / SDK
cd ios && bundle install && bundle exec pod install && cd .. && npm run ios   # macOS only
```
Quality gates (all enforced by `.github/workflows/mobile-ci.yml`): `npx tsc --noEmit`, `npx eslint src __tests__ test-utils index.js --ext .ts,.tsx,.js --max-warnings 0`, `npx jest`.

## Configuration (never commit real values)
`API_BASE_URL` and `APP_ENV` are injected at build time from `.env` / `.env.production` by `react-native-dotenv` (see `src/constants/appConstants.ts`).
There is **no hard-coded production URL**; the only fallback is the Android-emulator dev address. Use HTTPS for production
(release builds disallow cleartext HTTP).

## Structure (mandatory layout from the project brief)
```
src/components/{common,buttons,inputs,cards,modals,loaders,feature-specific}   one component per file
src/constants/   colors, dimensions, strings, apiEndpoints, appConstants
src/navigation/  AppNavigator (session-driven), AuthNavigator, MainNavigator, ProfileNavigator, types
src/screens/     Splash, Authentication, Dashboard, Business, BusinessAdmin, Expenses, Members, Products, Profile, Settings (+ Customers, Sales, Reports folders reserved)
src/store/       reducers/ (RTK slices), actions/ (thunks), selectors/, store.ts, hooks.ts
src/theme/       theme, typography, spacing, shadows
src/utils/       apiClient, validation (zod), formatters (Indian number format), dateUtils, helpers, storage (Keychain)
src/services/    thin API wrappers (no UI, no Redux)        src/types/ wire types mirroring the API
src/hooks/       reusable hooks                              test-utils/ test helpers
```
Rules: one screen per file, no logic in `index.js`, API calls only in `services/`, business logic in thunks/utils, theme tokens only (no hard-coded colours/sizes).

## Security model
- Only the **refresh token** is persisted, in the iOS Keychain / Android Keystore. The short-lived access token lives in memory.
- Axios interceptor refreshes on 401 **single-flight** (the API rotates refresh tokens and revokes every session if an old one is re-used).
  A refresh that fails because the network is down does **not** sign the user out; only a server rejection does.
- UI gating (`PermissionGate`, `RequireAdmin`, role-based tabs) is a usability layer. The API independently enforces every permission.
- Money is displayed, never calculated, on the client (the server owns all arithmetic).

## Native assets
- Launch screen: generated with `npx react-native-bootsplash generate src/assets/branding/logo-full.png --platforms=android,ios --background=F7F5EC --logo-width=168 --assets-output=assets/bootsplash` (dark-mode/brand image need a paid generator licence and are not used).
- App icons: generated from `src/assets/branding/app-icon-1024-preview.png` (iOS full set without alpha; Android legacy square + round). Android adaptive-icon layers can be added later.
- The Android release build uses the template's **debug keystore**: provide your own keystore through CI secrets before publishing to Play. iOS needs a Mac runner and Apple signing.

## Status
Phases 8-10 (setup, design system, splash, navigation, secure auth) are done with real API integration for: login, session restore,
logout, Admin password reset/change, consolidated dashboard (Admin), business list, business detail with the permission-aware business dashboard, expenses (list, add, edit, delete), Admin members (list, create, edit, set password, delete), Admin business management (create/edit/delete, team, permissions editor), profile, settings. Remaining screens (Phase 11+):
customers, products, sales, payments, invoices, returns, reports, adjustments, audit log.

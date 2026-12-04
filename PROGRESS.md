# Progress Checklist
- [x] Phase 1 - FRD analysis (`Documentation/Architecture/01-requirements-breakdown.md`)
- [x] Phase 2 - Solution architecture (draft)
- [x] Phase 3 - Database schema + ER diagram (draft)
- [x] API list, screen inventory, navigation, permission matrix (draft)
- [x] Branding assets received (logo, app name)
- [ ] **Approval of the above** ← current gate
- [x] Phase 4 - Backend solution setup (code written; Domain project builds locally; full build NOT yet verified - see below)
- [x] Phase 5 - Database layer: entities, Fluent config, DbContext (audit + soft delete), InitialCreate migration, SQL view/trigger migration, admin seeder - **verified by CI on real SQL Server 2022 (commit 204fb28)**
- [x] Phase 6 - Authentication & authorization (login, JWT, refresh rotation + reuse detection, Admin SMTP reset, Admin-set member passwords, permission engine, rate limiting) - **verified by CI (commit 3782842)**
- [x] Phase 7 - Backend business APIs (all slices CI green; last commit 13e1bed):
  - [x] 7a Users, businesses, member mapping (min-one-member rule), per-business permissions
  - [x] 7b Product catalogue, global customers (find-or-create by mobile, business tags)
  - [x] 7c Expenses + permission-gated member-wise breakdown, sales orders with server-side pricing
  - [x] 7d Payments (history, reversal, overpayment guard), GST invoices (numbering, CGST/SGST/IGST, PDF, cancel)
  - [x] 7e Returns + credit notes, financial adjustments, dashboard (per business + consolidated), daily/weekly/monthly/custom reports, audit-log API
- [x] Phase 8 - React Native project (RN 0.88, TypeScript, Redux Toolkit, React Navigation, Axios, RHF+Zod, Keychain) - tsc/eslint/52 Jest tests + Android/iOS bundles + Android release APK build all pass in `Mobile CI` (commit 1b6843f)
- [x] Phase 9 - Design system (theme tokens from brand #253300) + reusable components (one per file)
- [x] Phase 10 - Native splash (bootsplash) + animated splash + app icons + session-driven navigation (Splash/Auth/Main, role-gated)
- [~] Phase 11-13 - Screens/Redux/API integration: DONE for auth (login, restore, logout, Admin reset/change password), consolidated dashboard, business list, profile, settings. Business detail + permission-aware business dashboard (sales/payments/expenses/profit/member-wise/recent, period chips, team) also done. **Admin business management done** (create/edit/deactivate/delete a business, team assignment, per-member permissions editor with all 21 flags). **Admin Members module done** (Admin-only tab: list/search/paging, create with role + business assignment, edit/deactivate, set password, delete). **Expense member-wise screen done** (Expenses -> View member-wise totals, needs ViewMemberWiseExpenses; Purchased-by / Entered-by switch, per-member totals + counts, grand total with the server's basis label). **Admin all-customers list done** (Businesses tab -> All customers, Admin only: whole shared database with business tags, search/paging, edit any customer via `GET/PUT /customers`). **Customers module done** (business-scoped list with search/paging, add via find-or-create by mobile with outcome message, edit of the shared record; gated by ViewCustomers/AddCustomers/EditCustomers). **Products module done** (Admin-only Products tab: catalogue list/search/paging, create/edit with cost price + GST/HSN + business mapping, delete; read-only per-business catalogue for members with `ViewProducts`, selling price only). **Sales module done** (business screen -> Sales; list with search, payment-status filter and paging, detail with the server's lines and totals, create with customer picker (search with ViewCustomers, find-or-create by mobile with AddCustomers) and catalogue product picker (needs ViewProducts), edit and delete gated by the server's canEdit/canDelete; every figure is the server's, the form calculates nothing; Admin-only price override). **Expenses module done** (list with paging + permission-gated total, add/edit/delete with server field errors, module entry card on the business screen). TODO: all other screens (see Frontend/README.md)
- [ ] Phases 14-16 (backend, DB migrations, auth, APIs, RN app, tests, builds, docs)

Build/test status: GitHub Actions builds the solution and runs unit + SQL Server database tests on every backend push (green as of Phase 5). The authoring sandbox cannot reach NuGet, so verification happens in CI. The mobile app is verified by `Mobile CI` (typecheck, lint, Jest, Android release build). iOS cannot be built in the authoring environment (needs macOS).

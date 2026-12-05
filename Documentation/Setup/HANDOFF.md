# HANDOFF - Trvyam Management (Business Management App)

> **Purpose:** attach this file to a NEW Claude chat to continue exactly where the previous chat stopped.
> It contains no secrets. Last updated at the end of the chat session in which the backend (Phases 1-7), mobile foundation (8-10), business detail, **Expenses** and **Admin Members** and **Admin business management** (Phase 11 slices 1-4) were completed.

---------------------------------------------------------------------
## 0. How to resume (read this first)

**Instruction for the new Claude:**
1. Read this whole file. It is the project memory. The repository is the source of truth for code; this file is the source of truth for *context, rules and decisions*.
2. Ask the user for a **new GitHub fine-grained Personal Access Token** (repo `siddhesh232/Trvyam-Business-Management`; permissions: **Contents: read/write, Workflows: read/write, Actions: read, Metadata: read**; short expiry). Never write it into any file, git config, commit or log. Tell the user to revoke old tokens (earlier tokens were pasted in the old chat).
3. Clone the repo (command in Appendix B), run `git log --oneline | head` and read `PROGRESS.md`, `Documentation/Setup/open-decisions.md`, `Documentation/Architecture/*.md`.
4. Recreate the CI helper `ci.py` (Appendix A) and continue with **section 10 (next steps)**.
5. Be honest about verification: say what was built vs what was actually built/tested (see section 3 on what can and cannot be verified).

**Instruction for the user:** in the new chat attach (a) this file, and optionally (b) the FRD PDF `Business_Management_Application_Functional_Requirements_v2_0.pdf` (content is v2.1) and (c) the logo PNG. Then paste a fresh token when asked and say "continue".

---------------------------------------------------------------------
## 1. Snapshot

| Item | Value |
|---|---|
| Product | **Trvyam Management** - swipe-inspired business management app: multiple businesses, one Admin, members with per-business permissions, global customers, product catalogue, expenses, sales, payments, GST invoices, returns/credit notes, dashboards, reports, audit log |
| Owner / GitHub | `siddhesh232` - repo **https://github.com/siddhesh232/Trvyam-Business-Management** (PUBLIC), branch `main` |
| Commit identity | Name `Siddhesh`, email `dandekarsiddhesh.02@gmail.com` |
| Stack (mandatory, do not change) | React Native + TypeScript + Redux Toolkit + React Navigation + Axios + React Hook Form + Zod/Yup; ASP.NET Core Web API (.NET 10, C#) + EF Core + FluentValidation + JWT/refresh + Swagger + structured logging (Serilog); Microsoft SQL Server |
| Budget | User **cannot pay for anything**: free services only (SMTP via Gmail app password / Brevo free tier; QuestPDF Community licence - user must confirm eligibility) |
| App name / ID | "Trvyam Management"; proposed bundle/package ID `com.trvyam.management` (**not yet confirmed by user**) |
| Branding | Logo in `Frontend/src/assets/branding/` (original, trimmed, emblem, 1024 icon preview). Brand colour **#253300** (dark olive); proposed background **#F7F5EC**. Logo is a raster PNG (SVG master would be better) |
| Language/locale | India: INR, GST (CGST/SGST/IGST), IST dates, Indian number grouping |

### Phase status (master-prompt phases)
| Phase | Scope | Status |
|---|---|---|
| 1-3 | FRD analysis, architecture, DB schema + ERD, API list, screens, permission matrix | Done, **approved by user** |
| 4 | Backend setup | Done, CI green |
| 5 | DB layer: entities, Fluent config, DbContext (audit + soft delete), migrations, seeder | Done, CI green |
| 6 | Auth & authorization (JWT, refresh rotation, Admin SMTP reset, permission engine) | Done, CI green |
| 7 | All backend business APIs (7a-7e) | **Done, CI green (commit 13e1bed + docs 3e473b9)** |
| 8 | React Native project setup (RN 0.88, TS, Redux Toolkit, React Navigation, Axios, RHF+Zod, Keychain) | **Done** - tsc, eslint (0 warnings), 52 Jest tests, Android+iOS JS bundle all pass in `Mobile CI` |
| 9 | Theme + reusable components | **Done** |
| 10 | Splash (native + animated) + navigation + app icons | **Done** (native parts compile-verified by Android CI only; iOS unverified - needs a Mac) |
| 11-13 | Screens, Redux, API integration | **Partially done**: auth flows, consolidated dashboard (Admin), business list, business detail + permission-aware business dashboard, **Expenses (list/add/edit/delete + permission-gated total)**, **Admin Members (list/create/edit/business assignment/set password/delete, Admin-only tab)**, **Admin business management (create/edit/deactivate/delete, team, 21-flag permissions editor)**, **Customers (business list, find-or-create add, edit)**, **Products (Admin catalogue CRUD + business mapping; read-only per-business catalogue for ViewProducts)**, profile, settings. **All other screens pending** (section 10; next is Sales) |
| 14 | Testing/bug fixing | backend tests done; frontend: 244 Jest tests so far (foundation + every finished module); per-screen tests grow with Phase 11 |
| 15 | Android/iOS build prep | pending |
| 16 | Documentation + final review | pending |

---------------------------------------------------------------------
## 2. Binding rules from the user's master prompt (condensed - these still apply)

**Role:** act as a full senior team (architect, DB architect, UI/UX, C#/ASP.NET dev, RN dev, QA, DevOps). The FRD is the primary source of truth; do not skip/simplify requirements.

**Architecture:** Clean Architecture (Domain / Application / Infrastructure / API / Tests), no over-engineering. Suggested tree `Backend/ Frontend/ Database/ Documentation/ README.md` (already in the repo).

**Database:** SQL Server only; EF Core Fluent API + migrations; indexes, unique/check constraints, soft delete, audit, transactions; money = fixed-precision decimal.

**Backend rules:** async everywhere, DTOs (never expose entities), FluentValidation, DI, central exception handling, structured logging, pagination/filtering/sorting, transactions where needed, all business rules + all permission checks on the server, Swagger, integration tests.

**Frontend mandatory folder structure (must be preserved; subfolders may be added):**
```
src/
  components/ { common, buttons, inputs, cards, modals, loaders, feature-specific }
  constants/  { colors.ts, dimensions.ts, strings.ts, apiEndpoints.ts, appConstants.ts }
  navigation/ { AppNavigator.tsx, AuthNavigator.tsx, MainNavigator.tsx, types.ts }
  screens/    { Splash, Authentication, Dashboard, Business, Members, Customers, Expenses, Sales, Reports, Profile, Settings }
  store/      { actions/, reducers/, selectors/, store.ts }
  theme/      { theme.ts, typography.ts, spacing.ts, shadows.ts }
  utils/      { apiClient.ts, validation.ts, helpers.ts, storage.ts, dateUtils.ts, formatters.ts }
```
(Also needed and allowed: Products, Payments, Invoices, Admin screens folders; `services/`, `types/`, `hooks/`.)

**Mandatory coding rules (frontend):** every screen in its own file; every reusable component in its own file; never put the app in App.tsx; never combine screens in one file; API calls separate from UI; business logic separate from UI; reusable components; strongly typed interfaces; no duplication; consistent naming.

**Splash/branding:** dedicated splash with the real logo centred at original proportions, branded background, subtle loading animation, smooth transition; native Android splash + iOS launch screen; app icon from the logo. Do not use a generic logo.

**UI/UX:** premium, consistent colours/typography/spacing/radius/shadows, centralised design system/theme tokens (no hard-coded styling), loading/empty/error/success states, confirmation dialogs, keyboard handling, safe areas, many screen sizes. **Do not claim pixel-perfect accuracy without reference designs.**

**Navigation:** React Navigation; splash, auth, main, protected, permission-based navigation; block restricted screens on direct navigation; **backend authorization is always enforced independently**.

**Redux Toolkit:** logical slices (auth, user, business, members, customers, expenses, sales, dashboard, reports...), typed hooks, separate actions/reducers/selectors (interpreted as RTK slices + thunks + selectors within those folders).

**Integration:** Axios centralised client, environment-specific API URL (never hard-code production URLs), auth header, JWT + refresh handling, interceptors, typed responses, **tokens in secure storage (Keychain/Keystore), not plain AsyncStorage**, no mock data in production flows.

**Security:** hashing, JWT validation, refresh rotation, role + permission auth, HTTPS, input validation, SQL-injection prevention, secure storage, session expiry. Never commit passwords, connection strings with credentials, signing keys or secrets.

**Testing:** backend unit/service/integration/auth/authorization/DB tests (done); frontend component/screen/navigation/form-validation/API-integration tests (pending).

**Build/deploy:** Android APK/AAB, iOS archive config, app IDs, icons, splash, env config, deployment + setup docs.

**Process:** after every phase verify, build, run tests, fix, update docs, keep a progress checklist (`PROGRESS.md`). Do not proceed with broken dependencies.

**Final deliverables:** RN app, ASP.NET API, SQL schema + ERD, migrations, API docs, auth, integration, unit + integration tests, Android/iOS build config, env examples, deployment docs, architecture docs.

---------------------------------------------------------------------
## 3. Environment facts and the verification workflow (IMPORTANT)

The authoring sandbox is Ubuntu 24 with these limits (they shaped the whole workflow):
- **NuGet (api.nuget.org) is blocked**, so backend packages cannot be restored locally. `.NET 10 SDK` can be installed via `apt-get install dotnet-sdk-10.0` (works) and the dependency-free `Domain` project compiles locally. Everything else is verified by **GitHub Actions**.
- **npm registry works** (node 22), so the React Native JS/TS code *can* be installed, typechecked, linted and unit-tested locally.
- **Allowed network domains:** api.github.com, github.com, raw.githubusercontent.com, npm registries, pypi, ubuntu archives, crates. GitHub **Actions log downloads are blocked** (they redirect to blob.core.windows.net), so CI results are read through the **check-run annotations API** (see `ci.py`).
- Android Gradle/Maven builds and iOS builds cannot run in the sandbox: use GitHub Actions runners (ubuntu for Android; macOS runner + user-supplied signing for iOS).

**The verification loop that worked for all of Phases 4-7:** write code -> `git push` -> `python3 ci.py <TOKEN> 6000` (waits for the Actions run of HEAD, prints failed steps + compiler errors + test failure messages) -> fix -> repeat. Workflows in `.github/workflows/`:
- `backend-ci.yml`: builds the solution, starts a throwaway SQL Server 2022 container with a random password, runs all tests (`TEST_SQL_CONNECTION`), and converts test failures into `::error title=TestFailure::` annotations.
- `generate-migration.yml`: **EF migrations are generated by CI** (no NuGet locally). Commit a file `Backend/migration-request.txt` whose first line is the migration name; the workflow runs `dotnet ef migrations add`, commits the migration and deletes the request file. Then `git pull --rebase`. (The generated commit does not trigger CI; push any further commit to trigger it. A push that changes only the model before the migration lands will show failing DB tests - ignore that run.) SQL-only migrations (views/triggers) are written by hand with `[DbContext]`+`[Migration("id")]` attributes.

**Mobile verification (added in Phases 8-10):**
- JS/TS can be fully verified in the sandbox: `cd Frontend && npx tsc --noEmit && npx eslint src __tests__ test-utils index.js --ext .ts,.tsx,.js --max-warnings 0 && npx jest`, **and** a release bundle check `npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output /tmp/a.bundle` (also `--platform ios`). Do the bundle check: Jest passes things Metro cannot bundle (this caught zod v4's `export * as ns` syntax).
- `.github/workflows/mobile-ci.yml`: job 1 = typecheck + lint + Jest + Android/iOS bundle; job 2 (needs job 1) = Android **release APK** build (uploaded as artifact `trvyam-management-android-release-apk`, signed with the template debug keystore). Errors are surfaced as annotations (`AndroidBuild`, `Typecheck`, `Lint`, `Jest`, `BundleAndroid`, `BundleIos`). GitHub's shell runs `bash -e`: use `set +e` before commands whose failure you want to capture.
- `ci.py` now takes a third arg: `python3 ci.py <TOKEN> 3500 "Mobile CI"` (default workflow is "Backend CI"). The Android job takes ~12+ minutes; poll the run via the API in short calls (a single sandbox command is limited to 300 s).
- iOS cannot be built here (no macOS); the iOS native edits (SceneDelegate splash hook, icons, storyboard) are unverified until built on a Mac/CI macOS runner.

Token handling: pass the PAT only per command (git `-c http.extraheader="Authorization: Basic $(printf 'siddhesh232:%s' "$T" | base64 -w0)"`, API `Authorization: Bearer`). It must never be stored.

---------------------------------------------------------------------
## 4. Repository layout (as pushed)

```
Backend/
  BusinessManagement.Domain/          entities, enums, exceptions, pure billing logic (SalesCalculator, InvoiceRules, ReturnRules, FinancialMath, ReportBuckets, PaymentMath)
  BusinessManagement.Application/     services, DTO records, FluentValidation validators, abstractions (IAppDbContext, ICurrentUser, ...)
  BusinessManagement.Infrastructure/  AppDbContext, Fluent configurations, migrations, SMTP email (MailKit), QuestPDF invoice PDF, PBKDF2 hasher, seeder
  BusinessManagement.API/             controllers, Program.cs, middleware (ProblemDetails), JWT service, filters, rate limiting
  BusinessManagement.Tests/           unit tests + SQL Server integration tests (xUnit, FluentAssertions)
  README.md  (env vars)  Directory.Build.props  BusinessManagement.sln
Database/Schema/001_schema.sql (approved design draft), Database/ERD/erd.mmd
Documentation/Architecture/01..06-*.md, Documentation/Database/ERD.md, Documentation/API/api-endpoints.md (draft), Documentation/Setup/open-decisions.md
Frontend/   React Native app (see Frontend/README.md for structure, security model, scripts); branding in Frontend/src/assets/branding/
.github/workflows/ backend-ci.yml, generate-migration.yml
docker-compose.yml (local SQL Server; needs MSSQL_SA_PASSWORD env)   .env.example   PROGRESS.md   README.md
```
Backend env vars (never commit values): `ConnectionStrings__Default`, `Jwt__SigningKey` (>=32 bytes; app refuses to start without), `Database__MigrateOnStartup=true` (migrate + seed Admin), `Seed__AdminUsername/AdminPassword(>=12 chars)/AdminEmail[/AdminName/AdminMobile]`, `Email__Host/Port/Security/User/Password/FromAddress/FromName`, `RateLimiting__AuthPermitPerMinute`, `Swagger__Enabled`.

---------------------------------------------------------------------
## 5. Backend conventions (follow these when extending)

- Services live in Application, take `IAppDbContext` + `IBusinessAccessService` + `ICurrentUser`; controllers are thin. Permission checks happen **in the services** (`access.RequireAsync(businessId, Permission.X, ct)`), because per-record own-record rules need them. Non-members get **404** (existence hidden), members lacking a permission get **403**.
- Errors -> RFC 7807 ProblemDetails with `code` and `traceId`: 400 validation (`errors` dictionary), 401, 403, 404, 409 conflict, **422 business-rule violation** (e.g. `overpayment`, `business_incomplete`), 429 rate limit.
- Validation: FluentValidation validators auto-run via a global action filter for every action argument that has a registered validator (query records included). Use `Fail.Validation(field,msg)` for service-level 400s.
- AppDbContext: auto-stamps CreatedAt/By, UpdatedAt/By; writes `AuditLogs` (old/new values, user, IP) in the same transaction; hides soft-deleted rows via global query filters. **Soft delete by setting `IsDeleted = true` (not `Remove`)** where dependents may be tracked. Excluded from audit: tokens, `InvoiceSequence`, the audit log itself; `PasswordHash`/`TokenHash` never audited.
- Money: `decimal`, 2dp, `MidpointRounding.AwayFromZero`; all calculations are server-side (client only displays).
- Concurrency: payments/invoices/returns "touch" the SalesOrder (`UpdatedAt = now`) so its RowVersion advances; `DbUpdateConcurrencyException` -> 409. Invoice/credit-note numbers use `InvoiceSequenceAllocator` (row-locking UPDATE inside the transaction; allocate BEFORE loading tracked entities because it may clear the change tracker).
- IDs are `long`; dates are `DateOnly`; times UTC (`DateTime`); enums are strings in JSON; JSON camelCase; null properties omitted.
- Pagination: `?page&pageSize(max 100)&sort&q` -> `{ items, total, page, pageSize }`.
- Adding a model change: edit entity + Fluent config, create `Backend/migration-request.txt`, push, pull the generated migration.

---------------------------------------------------------------------
## 6. Domain rules and decisions taken (full list: `Documentation/Setup/open-decisions.md`, items 1-37)

**Roles & access:** exactly one Admin (unique filtered index). Members created/managed by Admin only; **members cannot change their own password or profile** (FRD: only Admin sets member passwords - interpretation, ask user if they want self-change). Employee role exists, **view-only** (view permissions only, no write). Admin password reset = emailed temporary password (14 chars, 6 h, single use, hashed). Business access = active `BusinessMembers` row; capability = `BusinessPermissions` flags (21 flags, deny by default, `ViewBusiness` default true). A business must always keep >=1 active Member (enforced on create/replace/user changes/delete). Removing a member **deactivates** the mapping.
**"Members previously marked for a business are auto-selected on business creation" is NOT implemented** (no storage before a business exists); Admin picks members. Possible future: "default for new businesses" flag.
**Permissions:** `ViewBusiness, ViewCustomers, AddCustomers, EditCustomers, ViewProducts, ViewSales, AddSales, EditOwnSales, DeleteOwnSales, ViewExpenseTotal, AddExpenses, EditOwnExpenses, DeleteOwnExpenses, ViewMemberWiseExpenses, RecordPayments, ViewPayments, EditOwnPayments, DeleteOwnPayments, GenerateInvoices, ViewInvoices, ViewReports`. "Own" = the user who **created/entered** the record (payments: `ReceivedBy`). `ViewMemberWiseExpenses` never grants edit rights.
**Customers:** global, unique by normalised mobile (digits; strips +91/0 prefix); tagged to businesses; `POST .../customers/resolve` = find-or-create + tag; lookup is read-only; members only see tags of businesses they belong to.
**Products:** Admin-managed; cost (purchase) price is **Admin-only**; members see active products mapped to their business. Sales items snapshot name/HSN/unit/price/GST rate. Members always sell at catalogue price; only Admin may override price.
**Expenses:** `PurchasedBy` vs `CreatedBy`; amounts GST-inclusive; members without ViewMemberWise see only records they created/purchased; total needs ViewExpenseTotal; `/expenses/by-member?basis=purchasedBy|createdBy` is labelled and reconciles with `/expenses/summary`.
**Sales pricing (SalesCalculator):** GST-exclusive prices; per line: qty x price - item discount - pro-rata share of order discount (largest-remainder to the paisa) = taxable; GST on taxable; order totals = sums of lines; no round-off line.
**Payments:** many per sale; calculated status/outstanding (SQL view `vw_SalesOrderPaymentSummary`, also C#); overpayment blocked (422); reversal instead of delete (status Reversed, reason, who, when); advance/adjustment workflow deferred.
**Invoices:** need business GSTIN+address+state; number `INV/26-27/00001` per business per financial year (Apr-Mar, IST), never reused; CGST+SGST (same state) vs IGST by place of supply (customer state/GSTIN else business state; unregistered buyer => intra-state); odd paisa goes to SGST; PDF from frozen snapshot (QuestPDF Community; "Rs." text); DB triggers block editing/deleting issued invoices; Admin can cancel (number kept) which unlocks the sale; sale locked while invoice active.
**Returns (Admin only):** pro-rata, remainder on last return; credit note `CN/26-27/00001` auto-issued if invoice exists; sale with returns locked; invoice with credit notes cannot be cancelled; returns reduce amount due (RefundDue when overpaid).
**Dashboard/profit (FinancialMath):** Net sales = taxable sales - taxable returns; Output GST = GST on sales - GST on returns; Net GST payable = Output GST - eligible input GST; **Net profit = Net sales - (expenses - eligible input GST) + other adjustments**; Cash flow = received - expenses. Dashboard sections are `null` unless permitted (sales: ViewSales; payments: ViewPayments; expense total: ViewExpenseTotal|MemberWise; profit: ViewReports; member-wise: ViewMemberWise). Reports daily/weekly/monthly/custom; buckets add up to totals. **Accountant must validate formulas.**

---------------------------------------------------------------------
## 7. API surface (generated from controllers; Swagger is authoritative)

Base `/api/v1`. All routes need `Authorization: Bearer <access JWT>` except those marked anonymous. "see service" = permission/role is checked inside the service. Business-scoped routes use `{businessId:long}`.

| Method | Route | Controller | Gate |
|---|---|---|---|
| GET | `/api/v1/audit-logs` | AuditLogsController | Admin |
| POST | `/api/v1/auth/admin/forgot-password` | AuthController | anonymous |
| POST | `/api/v1/auth/admin/reset-password` | AuthController | anonymous |
| POST | `/api/v1/auth/change-password` | AuthController | Admin |
| POST | `/api/v1/auth/login` | AuthController | anonymous |
| POST | `/api/v1/auth/logout` | AuthController | see service |
| POST | `/api/v1/auth/refresh` | AuthController | anonymous |
| GET | `/api/v1/businesses` | BusinessesController | see service |
| POST | `/api/v1/businesses` | BusinessesController | Admin |
| DELETE | `/api/v1/businesses/{businessId:long}` | BusinessesController | Admin |
| GET | `/api/v1/businesses/{businessId:long}` | BusinessesController | see service |
| PUT | `/api/v1/businesses/{businessId:long}` | BusinessesController | Admin |
| GET | `/api/v1/businesses/{businessId:long}/adjustments` | AdjustmentsController | see service |
| POST | `/api/v1/businesses/{businessId:long}/adjustments` | AdjustmentsController | see service |
| DELETE | `/api/v1/businesses/{businessId:long}/adjustments/{id:long}` | AdjustmentsController | see service |
| GET | `/api/v1/businesses/{businessId:long}/customers` | BusinessCatalogController | see service |
| GET | `/api/v1/businesses/{businessId:long}/customers/lookup` | BusinessCatalogController | see service |
| GET | `/api/v1/businesses/{businessId:long}/sales/lookup/products` | BusinessCatalogController | AddSales or EditOwnSales |
| GET | `/api/v1/businesses/{businessId:long}/sales/lookup/customers` | BusinessCatalogController | AddSales (q 2+ chars) |
| POST | `/api/v1/businesses/{businessId:long}/customers/resolve` | BusinessCatalogController | see service |
| PUT | `/api/v1/businesses/{businessId:long}/customers/{customerId:long}` | BusinessCatalogController | see service |
| GET | `/api/v1/businesses/{businessId:long}/dashboard` | DashboardController | see service |
| GET | `/api/v1/businesses/{businessId:long}/expenses` | ExpensesController | see service |
| POST | `/api/v1/businesses/{businessId:long}/expenses` | ExpensesController | see service |
| GET | `/api/v1/businesses/{businessId:long}/expenses/by-member` | ExpensesController | see service |
| GET | `/api/v1/businesses/{businessId:long}/expenses/summary` | ExpensesController | see service |
| DELETE | `/api/v1/businesses/{businessId:long}/expenses/{id:long}` | ExpensesController | see service |
| PUT | `/api/v1/businesses/{businessId:long}/expenses/{id:long}` | ExpensesController | see service |
| GET | `/api/v1/businesses/{businessId:long}/invoices` | InvoicesController | see service |
| GET | `/api/v1/businesses/{businessId:long}/invoices/{invoiceId:long}` | InvoicesController | see service |
| POST | `/api/v1/businesses/{businessId:long}/invoices/{invoiceId:long}/cancel` | InvoicesController | see service |
| GET | `/api/v1/businesses/{businessId:long}/invoices/{invoiceId:long}/pdf` | InvoicesController | see service |
| PUT | `/api/v1/businesses/{businessId:long}/members` | BusinessesController | Admin |
| GET | `/api/v1/businesses/{businessId:long}/members/{userId:long}/permissions` | BusinessesController | Admin |
| PUT | `/api/v1/businesses/{businessId:long}/members/{userId:long}/permissions` | BusinessesController | Admin |
| GET | `/api/v1/businesses/{businessId:long}/my-permissions` | BusinessesController | see service |
| GET | `/api/v1/businesses/{businessId:long}/products` | BusinessCatalogController | see service |
| GET | `/api/v1/businesses/{businessId:long}/reports` | DashboardController | see service |
| GET | `/api/v1/businesses/{businessId:long}/sales` | SalesController | see service |
| POST | `/api/v1/businesses/{businessId:long}/sales` | SalesController | see service |
| DELETE | `/api/v1/businesses/{businessId:long}/sales/{id:long}` | SalesController | see service |
| GET | `/api/v1/businesses/{businessId:long}/sales/{id:long}` | SalesController | see service |
| PUT | `/api/v1/businesses/{businessId:long}/sales/{id:long}` | SalesController | see service |
| POST | `/api/v1/businesses/{businessId:long}/sales/{saleId:long}/invoice` | InvoicesController | see service |
| GET | `/api/v1/businesses/{businessId:long}/sales/{saleId:long}/payments` | PaymentsController | see service |
| POST | `/api/v1/businesses/{businessId:long}/sales/{saleId:long}/payments` | PaymentsController | see service |
| PUT | `/api/v1/businesses/{businessId:long}/sales/{saleId:long}/payments/{paymentId:long}` | PaymentsController | see service |
| POST | `/api/v1/businesses/{businessId:long}/sales/{saleId:long}/payments/{paymentId:long}/reverse` | PaymentsController | see service |
| GET | `/api/v1/businesses/{businessId:long}/sales/{saleId:long}/returns` | ReturnsController | see service |
| POST | `/api/v1/businesses/{businessId:long}/sales/{saleId:long}/returns` | ReturnsController | see service |
| GET | `/api/v1/customers` | CustomersController | Admin |
| GET | `/api/v1/customers/{id:long}` | CustomersController | Admin |
| PUT | `/api/v1/customers/{id:long}` | CustomersController | Admin |
| GET | `/api/v1/dashboard/consolidated` | DashboardController | Admin |
| GET | `/api/v1/me` | MeController | see service |
| PUT | `/api/v1/me` | MeController | Admin |
| GET | `/api/v1/products` | ProductsController | Admin |
| POST | `/api/v1/products` | ProductsController | Admin |
| DELETE | `/api/v1/products/{id:long}` | ProductsController | Admin |
| GET | `/api/v1/products/{id:long}` | ProductsController | Admin |
| PUT | `/api/v1/products/{id:long}` | ProductsController | Admin |
| PUT | `/api/v1/products/{id:long}/businesses` | ProductsController | Admin |
| GET | `/api/v1/users` | UsersController | Admin |
| POST | `/api/v1/users` | UsersController | Admin |
| DELETE | `/api/v1/users/{id:long}` | UsersController | Admin |
| GET | `/api/v1/users/{id:long}` | UsersController | Admin |
| PUT | `/api/v1/users/{id:long}` | UsersController | Admin |
| GET | `/api/v1/users/{id:long}/businesses` | UsersController | Admin |
| POST | `/api/v1/users/{id:long}/set-password` | UsersController | Admin |

**Key payload notes for the mobile client**
- `POST /auth/login {username,password}` -> `{accessToken, accessTokenExpiresAt, refreshToken, refreshTokenExpiresAt, user:{id,name,username,role,mobile,email,dateOfBirth,avatarUrl}}`. Access token ~15 min; refresh 14 days, **rotated on every use**; reusing an old refresh token revokes all sessions (client must serialize refresh calls: single-flight). `POST /auth/refresh {refreshToken}`; `POST /auth/logout {refreshToken}`.
- After login call `GET /businesses/{id}/my-permissions` -> `{businessId, role, permissions:{ViewSales:true,...}}` to drive UI (server re-checks everything).
- Admin-only password flow: `admin/forgot-password {identifier}` (always 202) then `admin/reset-password {identifier,temporaryPassword,newPassword,confirmPassword}`. `change-password` revokes all sessions (client must log out/in). Password policy: >=10 chars with a letter and a digit.
- Dashboards return nullable sections; amounts are JSON numbers with 2 decimals (display only - never compute money on the client); dates `yyyy-MM-dd`.
- Payment modes: `Cash, Upi, BankTransfer, Cheque, Card, Other`. Adjustment types `OtherIncome|Loss|Adjustment`, direction `IncreasesProfit|DecreasesProfit`. Invoice status `Issued|Cancelled|Amended`, doc type `TaxInvoice|CreditNote`.
- PDF: `GET .../invoices/{id}/pdf` returns `application/pdf` (needs auth header, so download via authenticated request then open/share the file).
- Rate limit: auth endpoints 10/min per IP (429).

---------------------------------------------------------------------
## 8. Test conventions (backend)

- DB-backed tests use `[SqlFact]` (skipped when `TEST_SQL_CONNECTION` is absent) and a per-class/collection real SQL Server database.
- API tests: xUnit collection `"Api"` with `ApiFixture` (one `WebApplicationFactory<Program>`, env vars set before host creation because `Program.cs` reads config eagerly), `FakeEmailSender`, helper `TestApi` (sign-in, builders that go through the real API). Tests restore global state they change (e.g. Admin password).
- Money assertions are hand-calculated exact values (e.g. sale 1,237.31; dashboard net profit 930).
- Known CI noise: Node.js 20 deprecation warning and "no trx files" warning - harmless.

---------------------------------------------------------------------
## 9. Gotchas learned (save time)

1. `ExecuteUpdate`/`Remove` interplay: do not `Remove` soft-deletable entities with tracked dependents (restricted FKs make EF throw); set `IsDeleted = true`.
2. EF + tables with triggers: declare `HasTrigger(...)` or inserts/updates using OUTPUT fail.
3. `params` arrays do not accept target-typed `new(...)`; use a helper.
4. Async methods cannot have `out` params; return tuples.
5. `Program.cs` config read eagerly -> test config must be env vars.
6. Missing `using` lines in new test files were the most common CI failure; copy usings from sibling test files (`BusinessManagement.Tests.Database` for `SqlFact`).
7. Heredoc brace expansion fails in `/bin/sh` here: create directories with explicit commands.
8. A push that touches only non-`Backend/**` files does not trigger backend CI.
9. QuestPDF Community licence must be confirmed by the user; PDF prints "Rs." (font lacks the rupee glyph).

**Frontend gotchas (Phases 8-10):**
10. Use `bash -c`/`bash <<EOF` for `mkdir -p a/{b,c}` and heredoc batches: `/bin/sh` does not expand braces and silently creates literally-named folders.
11. `@testing-library/react-native` is **pinned to v13** (v14 made `render`/`fireEvent` async). Do not upgrade without rewriting tests.
12. Never call `jest.resetAllMocks()` in tests: it wipes library mocks (safe-area-context). Use the `resetMocks(...services)` helper in `Frontend/test-utils/renderWithProviders.tsx`. The Keychain fake in `jest.setup.js` uses plain functions for the same reason.
13. `jest.config.js` `transformIgnorePatterns` allow-lists react-navigation, react-native-*, react-redux, @reduxjs, immer, redux, reselect (ESM packages). Add new ESM-only deps there.
14. `babel.config.js` needs `@babel/plugin-transform-export-namespace-from` for zod v4 under Metro; `react-native-dotenv` injects `@env` (module declared in `src/@types/env.d.ts`).
15. RN 0.88 iOS uses `SceneDelegate` (not AppDelegate) as the React Native entry; the BootSplash hook is `override func customize(_ rootView: UIView)` there.
16. `react-native-bootsplash` generation is free; its dark-mode/brand-image options need a paid licence key (not used). Regenerate with the command in `Frontend/README.md`.
17. Refresh-token rotation: the HTTP layer MUST refresh single-flight; a refresh that fails because the network is down must NOT sign the user out (only a server 401 does). Both are unit-tested in `__tests__/utils/apiClient.test.ts`.

18. **Screen effects run even when `RequireAdmin`/`PermissionGate` hides the content.** Gate the data requests themselves by role/permission (e.g. `if (isAdmin) dispatch(...)`), not only the JSX. A test ("non-Admin never calls the API") caught this on the Members screens.
19. `PUT` endpoints replace every field (users: `dateOfBirth`, `avatarUrl`, `email`): send back values the form does not edit or the server clears them (see `utils/memberForm.ts`).
20. Screens that use `useFocusEffect` need `jest.mock('@react-navigation/native', ...)` (pattern in `__tests__/screens/ExpenseListScreen.test.tsx`) when rendered without a `NavigationContainer`; form screens that load data on mount need `await act(async () => {})` after render to avoid act() warnings.
21. `fetchBusinesses.fulfilled` replaces `business.items`: in tests that preload businesses, the mocked `businessService.list` must return the same data.
22. Server validation errors arrive keyed in PascalCase (`UnitPrice`); use `fieldErrorFor(fieldErrors, 'unitPrice')` (currently exported from `utils/expenseForm.ts`; could move to `utils/helpers.ts`).
23. The sandbox `/bin/sh` rejects `<( )` process substitution: wrap multi-line scripts in `bash <<'EOF'`.
24. Team pickers load at most 100 people (`pageSize: 100`); if a deployment ever has more, add search/paging to `TeamPicker`.
25. The admin permissions endpoint speaks `canViewBusiness`; `my-permissions` speaks `ViewBusiness`. Always go through `utils/permissions.ts`.

---------------------------------------------------------------------
## 10. Next steps (what to do now)

### Current status of the mobile app
Implemented and verified (Jest 180 tests, tsc, eslint, Android+iOS bundles; Android release build in CI):
- **Foundation:** RN 0.88 TS app in `Frontend/` (`com.trvyam.management`, display name "Trvyam Management"); design system (`src/theme`, `src/constants/colors.ts` from brand #253300); reusable components, one per file (AppText, Icon [SVG], BrandLogo, ScreenContainer, InlineMessage, EmptyState, ErrorState, Avatar, Badge, PrimaryButton, LinkButton, FormTextInput (RHF), Card, StatCard, BusinessCard, ConfirmDialog, Loader, PermissionGate, RequireAdmin).
- **Plumbing:** `utils/apiClient.ts` (Axios, bearer, single-flight refresh, ProblemDetails -> `ApiError`), `utils/storage.ts` (Keychain: refresh token only), `services/` (auth, business, dashboard), Redux Toolkit store (`store/reducers|actions|selectors`, `createAppStore()` factory, session bridge to the HTTP layer), zod validation mirroring the server password policy, Indian number/date formatters.
- **Navigation:** session-driven root (`AppNavigator`: Splash -> Auth | Main | SplashError), `AuthNavigator` (Login, AdminForgotPassword, AdminResetPassword), `MainNavigator` tabs (Dashboard, Businesses, Profile -> ProfileHome/ChangePassword(Admin only)/Settings).
- **Screens done (real API):** Splash (+SplashError with retry), Login, Admin forgot/reset password, Dashboard (Admin: consolidated figures + per-business rows; Member: assigned businesses; rows open the business), Business list (search, pull-to-refresh, opens detail), **BusinessDetail** (overview, period chips All time/This month/Last 30 days, then ONLY the dashboard sections the API returned: sales, payments, expenses, member-wise breakdown with basis label, profit + formula, recent sales/expenses, plus the team list; a note when no figures are enabled), Profile (sign-out confirm), Change password (Admin), Settings.
- **Navigation additions:** `BusinessNavigator` (BusinessList -> BusinessDetail{businessId,name}) inside the Businesses tab; `hooks/useOpenBusiness` opens a business from any tab. Store: `business.details[id]`, `dashboard.byBusiness[id]` (keeps last good data while refreshing/failing), `fetchBusinessDetail`, `fetchBusinessDashboard`. The API omits null sections, so `BusinessDashboard` section fields are optional in `types/api.ts`.
- **Expenses (slice 2):** `BusinessModulesCard` on BusinessDetail (the module entry point: add one row per new module there, gated with `selectCanAny`), `ExpenseListScreen` (paged, pull-to-refresh, total/eligible GST only with `ViewExpenseTotal`, add button gated by `AddExpenses`, edit/delete shown only per row `canEdit`/`canDelete` from the server, confirm-before-delete) and `ExpenseFormScreen` (zod string fields -> numbers in `utils/expenseForm.ts`, server field errors mapped to inputs, Admin-only purchaser chips, GST-claimable switch). Store: `expense.byBusiness[id]` + `summaryByBusiness[id]`.
- **Admin Members (slice 3):** Admin-only **Members tab** (`MemberNavigator`: MemberList -> MemberForm -> MemberPassword). List with debounced search + paging; create (role Member/Employee, username, mobile, optional email, password, business chips); edit (profile, active switch, business re-assignment; unedited `dateOfBirth`/`avatarUrl` are sent back because PUT replaces every field); set password (never stored in Redux); delete with confirmation. Server rules surface as banners (e.g. a business must keep >= 1 active member -> 422). Store: `member` slice. New reusable pieces: `SearchField`, `store/actions/serializeError.ts` (keeps `fieldErrors`), `selectCanAny`, `Icon` `users`.
- **Admin business management (slice 4):** Admin-only. "New business" button on the Business list; `BusinessAdminCard` on BusinessDetail (Edit details, Team & permissions). `BusinessFormScreen` (create with first team: Members >= 1 required + optional Employees; edit with active switch; soft delete with confirmation -> `popToTop`; `logoUrl` is not editable and is sent back unchanged), `BusinessTeamScreen` (replace the team via `PUT /businesses/{id}/members`; list of assigned people -> permissions) and `MemberPermissionsScreen` (grouped switches from `constants/permissions.ts`; **Employees are shown only View* flags**; saves all 21 flags). **Wire note:** the admin permissions endpoint uses `canViewBusiness`-style names while `my-permissions` uses `ViewBusiness`; `utils/permissions.ts` converts and a test guards that all 21 flags are grouped exactly once. Per-member permissions live in screen state (not Redux); the `business` slice handles create/update/members/delete (list + detail + counts).
- **Native:** bootsplash launch screen (logo on #F7F5EC) wired in MainActivity + SceneDelegate + `RNBootSplash.hide` on navigation ready; iOS AppIcon set + Android legacy launcher icons generated from the logo.

- **Products (slice 5):** Admin-only **Products tab** (`ProductNavigator`: ProductList -> ProductForm). List with debounced search + paging (cost price shown to Admin only); create/edit sends the full record (PUT replaces every field) including `businessIds` (chips; replaces the mapping), active switch, confirm-before-delete (server soft-deletes; past sales keep their snapshot); server field errors (duplicate SKU -> 409 `Sku`) map onto inputs. Members with `ViewProducts` get `BusinessCatalogScreen` (BusinessStack `BusinessCatalog`, row `open-catalog` in `BusinessModulesCard`): active products mapped to the business, selling price + GST/HSN only; the request is made only when `selectCan(businessId,'ViewProducts')` holds. Store: `product` slice (`items` for Admin, `catalogByBusiness[id]`; saving/deleting clears the catalogue cache; everything reset on logout/session expiry). New: `package` icon, `utils/productForm.ts`, `productSchema`.

- **Customers (slice 6):** BusinessStack `CustomerList` / `CustomerForm`, entry row `open-customers` in `BusinessModulesCard` (shown for ViewCustomers or AddCustomers). The list is requested only with ViewCustomers (an add-only member sees just the Add button); rows open the editor only with EditCustomers. Add = `POST /businesses/{id}/customers/resolve` (find-or-create by mobile, tags the business; name is needed only for a new mobile and the server's field error is shown; result message: new / existing linked / already here). Edit = `PUT .../customers/{id}` (mobile fixed; the record is shared, so the store refreshes it in every loaded business list). Store: `customer` slice `byBusiness[id]`, reset on logout/session expiry. New: `customerSchema(mode)`, `utils/customerForm.ts`. **Admin all-customers list (slice 7):** button `all-customers` on the Businesses list (Admin only) -> `AllCustomers` -> `AdminCustomerForm` (BusinessStack). Uses `GET /customers` (all businesses' tags shown by name) and `PUT /customers/{id}`; `customer.all` in the store, kept in sync with business lists on edit. Admins cannot add a customer from here (adding needs a business, so use the business's Add customer).

- **Expense member-wise screen (slice 8):** `ExpenseByMember` (BusinessStack), button `open-member-wise` on the expense list under `PermissionGate ViewMemberWiseExpenses`. `GET /businesses/{id}/expenses/by-member?basis=PurchasedBy|CreatedBy`; the request is made only with the permission; a result for the other basis is never shown under the wrong tab. The business dashboard already showed a member-wise card (`MemberExpenseBreakdownCard`, from the dashboard payload); this screen adds the basis switch and record counts. `ExpenseByMember` is one shared type (basis kept as `string`). Store: `expense.byMemberByBusiness`. **Fix:** `saveExpense.fulfilled` used to return early when no list was loaded for that business, which skipped dropping the cached total; it now invalidates the total and member-wise caches first.

Mobile CI status at hand-off: **GREEN on commit e0723b9** (Payments slice; run https://github.com/siddhesh232/Trvyam-Business-Management/actions/runs/47295734504): job 1 (tsc, eslint with 0 warnings, 363 Jest tests, Android + iOS JS bundles) and job 2 (Android release APK build) both succeeded. iOS is not built by CI (needs a Mac). The APK is the artifact `trvyam-management-android-release-apk`, debug-keystore signed, for testing only. **None of the screens has been run on a device/emulator by the assistant; verification is Jest + typecheck + bundle + native compile in CI.** Full chronological detail: `Documentation/Setup/SESSION_LOG.md`.

### Next: Phase 11-13 (build the remaining screens) - recommended order and pattern
Pattern for every module: `services/<x>Service.ts` (typed Axios calls) -> `store/actions/<x>Actions.ts` (createAsyncThunk with `rejectValue: SerializedError`) -> `store/reducers/<x>Reducer.ts` (add logout/sessionExpired reset cases like business/dashboard slices) -> `store/selectors/<x>Selectors.ts` -> screen in `src/screens/<Module>/` using `ScreenContainer`, `Loader`/`ErrorState`/`EmptyState`, `FormTextInput` + zod schema in `utils/validation.ts`, strings in `constants/strings.ts`, endpoints in `constants/apiEndpoints.ts`, wire types in `types/api.ts`; gate actions with `PermissionGate`/`RequireAdmin` (load permissions via `fetchPermissions(businessId)`); add navigation types in `navigation/types.ts`; add Jest tests (service mocked, store via `createAppStore`, screens via `renderWithStore`).
Suggested order (DONE: business detail + dashboard, Expenses, Admin Members, Admin business create/edit/team/permissions, Products): (1) NEXT: Sales (list, create with item picker + server totals shown from the created response, detail); (5) Payments (history, record, reverse with reason); (6) Invoices (view, PDF download/share, cancel) and Returns (Admin); (7) Reports (daily/weekly/monthly/custom) + Adjustments + Audit log (Admin); (8) Profile polish (Admin profile edit via `PUT /me`). For each new module add a row to `BusinessModulesCard` (business-scoped) or a tab/entry (Admin-only). Remember: never compute money on the client; send decimals with <=2 places; dates `yyyy-MM-dd` (a real date picker component does not exist yet; forms use a text field - consider building `DateField`).
Required before store release: confirm bundle id; production `.env.production` (HTTPS `API_BASE_URL`); own Android keystore via CI secrets; Apple signing + macOS runner for iOS; adaptive Android icon layers (optional).

### Plan (phases 8-16)
**8 Project setup (DONE):** `Frontend/` React Native CLI app (TypeScript), deps: `@reduxjs/toolkit react-redux @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context axios react-hook-form zod @hookform/resolvers react-native-keychain react-native-vector-icons (or lucide) react-native-gesture-handler react-native-reanimated (only if needed) react-native-config (or similar) react-native-bootsplash` (native splash). ESLint + Prettier + Jest + React Native Testing Library. Env config via a typed `appConstants`/react-native-config (`API_BASE_URL`), never a hard-coded production URL.
**9 Theme & components (DONE):** tokens from brand `#253300` (+ a derived palette), cream background `#F7F5EC`, typography, spacing, radii, shadows; reusable components each in its own file (Button, TextInput, Select, DatePicker, MoneyText, Card, ListItem, Modal/ConfirmDialog, Loader, EmptyState, ErrorState, Toast, Badge, PermissionGate).
**10 Splash & navigation (DONE):** native splash (react-native-bootsplash, logo from `Frontend/src/assets/branding`) + animated in-app Splash screen; `AppNavigator` decides Auth vs Main from secure-stored refresh token; `AuthNavigator` (Login, AdminForgotPassword, AdminResetPassword); `MainNavigator` tabs filtered by role/permission; protected-route wrapper using `my-permissions`.
**11-13 Screens + Redux + integration (PARTIAL - see above) (screen inventory in `Documentation/Architecture/03-screens-and-navigation.md`):** Dashboard (admin consolidated + business), Businesses (list/detail/form/members/permissions), Members (admin), Customers (lookup/resolve/list/edit), Products (admin catalogue + mapping), Expenses (list/form/summary + member-wise), Sales (list/create with item picker/detail), Payments (history/record/reverse), Invoices (view/PDF/cancel), Returns (admin), Reports, Adjustments (admin), Audit log (admin), Profile/Settings. Axios client with single-flight refresh, ProblemDetails error mapping, loading/empty/error states. RTK slices per module.
**14 Testing:** Jest + RNTL for components, forms (zod), navigation guards, API-client interceptors (mock adapter); keep backend CI green.
**15 Builds:** GitHub Actions: Android debug/release build on ubuntu (signing keys from repo secrets the user sets; never in repo); iOS archive config documented (needs macOS runner + Apple signing).
**16 Docs:** README, architecture, deployment (Docker/IIS/Azure options, env vars, SMTP, backups/restore), mobile build guide, final review checklist.

Also pending (backend, optional/later): void a return, record refunds, "default members for new business" flag, member profile/avatar upload (storage), backups/restore scripts and deployment docs, reverse-proxy forwarded headers, account lockout counter (needs schema change), swagger.json export into docs.

---------------------------------------------------------------------
## 11. Open questions for the user (carry these forward)

1. Confirm bundle/application ID (`com.trvyam.management`?).
2. QuestPDF Community licence eligibility (revenue < ~US$1M) - or switch PDF library.
3. Should members be allowed to change their own password (with current password)?
4. Want a "default for new businesses" flag on members (needs migration)?
5. Accountant validation of the profit/GST definitions (decisions 22, 34, 37) and unregistered-buyer GST treatment (decision 28).
6. Real SMTP credentials for deployment (Gmail app password etc.), hosting target for the API + SQL Server, Apple developer account for iOS.
7. A vector (SVG) master of the logo if available.

---------------------------------------------------------------------
## 12. Chat chronology (short)

1. User supplied a master prompt + FRD v2.1 and asked to build the whole app and push to GitHub. Claude read both, asked for repo details, logo, decisions; delivered the Phase 1-3 approval package; user approved.
2. Phase 4-7 delivered in verified slices with CI (details in `PROGRESS.md`). User chose free SMTP. Logo supplied (transparent PNG), app name "Trvyam Management".
3. All backend work is complete and green.
4. Phases 8-10 delivered in the same chat: RN app foundation, design system, secure auth, navigation, native splash/icons, 52 tests, Mobile CI (JS job green; Android release build verified in CI - see status).
5. User asked for this handoff file (twice) so another chat can continue; it was refreshed at the end.
6. Resumed in a new chat from this file (new token, repo cloned, baseline 68 tests green). Delivered business-module entry card + **Expenses** (commit e273085, CI green) **Admin Members** (17d47d2, CI green) and **Admin business management** (b290361). Handoff refreshed again.

---------------------------------------------------------------------
## Appendix A - `ci.py` (recreate at /home/claude/ci.py; usage `python3 ci.py <TOKEN> [maxchars] [workflow name, default "Backend CI"]`)

It waits for the Backend CI run of the current HEAD commit in `/home/claude/repo`, prints failed steps, and prints failure annotations (compiler errors and test failures). **Backend CI only triggers when files under `Backend/**` or the workflow change.** For mobile CI adapt the workflow name filter.

```python
import sys,json,time,urllib.request,subprocess
T=sys.argv[1]; B="https://api.github.com/repos/siddhesh232/Trvyam-Business-Management"
sha=subprocess.check_output("git -C /home/claude/repo rev-parse HEAD",shell=True).decode().strip()
def get(u):
    r=urllib.request.Request(B+u,headers={"Authorization":"Bearer "+T})
    return json.load(urllib.request.urlopen(r,timeout=30))
run=None
for _ in range(14):
    rs=[r for r in get("/actions/runs?per_page=15")["workflow_runs"] if r["head_sha"]==sha and r["name"]==(sys.argv[3] if len(sys.argv)>3 else "Backend CI")]
    if rs and rs[0]["status"]=="completed": run=rs[0]; break
    time.sleep(15)
if not run: print("still running / no run for",sha[:7]); sys.exit()
print("run",run["id"],run["conclusion"])
jobs=get(f"/actions/runs/{run['id']}/jobs")["jobs"]
for job in jobs:
    print("JOB",job["name"],job["conclusion"])
    for st in job["steps"]:
        if st["conclusion"] not in ("success","skipped"): print("  FAILED STEP:",st["name"])
    for a in get(f"/check-runs/{job['id']}/annotations"):
        if a["annotation_level"]=="failure" and a["message"]!="Process completed with exit code 1.":
            print(" ",a.get("path",""),a.get("start_line",""),"|",a["message"].replace("%0A","\n")[:int(sys.argv[2]) if len(sys.argv)>2 else 3000])
```

## Appendix B - handy commands
```bash
# clone without storing the token
T='<PASTE NEW TOKEN>'; H="Authorization: Basic $(printf 'siddhesh232:%s' "$T" | base64 -w0)"
git -c http.extraheader="$H" clone https://github.com/siddhesh232/Trvyam-Business-Management.git /home/claude/repo
cd /home/claude/repo && git config user.name "Siddhesh" && git config user.email "dandekarsiddhesh.02@gmail.com"
# push / pull
git -c http.extraheader="$H" push origin main
git -c http.extraheader="$H" pull --rebase origin main
# install .NET 10 SDK in a fresh sandbox (only Domain project compiles locally; the rest via CI)
apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq dotnet-sdk-10.0
```

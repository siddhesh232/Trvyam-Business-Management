# Session log: Trvyam Management mobile app (Phase 11 continuation)

Date: 3 Dec 2026. Repo: `siddhesh232/Trvyam-Business-Management` (branch `main`).
Scope: React Native app in `Frontend/`. Backend was not changed in this session.

## Summary

Four feature slices were added on top of `b290361` (green, 180 tests), plus one bug fix. Every slice was verified locally (typecheck, eslint with 0 warnings, Jest, Android and iOS JS bundles) and then by the Mobile CI workflow (Jest job + Android release build).

| # | Commit | Slice | Jest tests | Mobile CI |
|---|--------|-------|-----------:|-----------|
| 0 | `b290361` | Baseline at start of session (Admin business management) | 180 | green (from earlier handoff) |
| 1 | `54daa96` | Products module | 205 | green, run 47022549631 |
| 2 | `3d1b280` | Customers module (business-scoped) | 229 | green, run 47089545174 |
| 3 | `a0e2c3d` | Admin all-customers list + edit | 237 | green, run 47091926949 |
| 4 | `31b2126` | Expense member-wise screen + stale-totals fix | 244 | green, run 47093582820 |

Docs-only commits (`d7a79f0`, `94aacf2`, and the one that adds this file) only touch `PROGRESS.md`, `Frontend/README.md` and `Documentation/Setup/`.

## What was built

### 1. Products (Admin catalogue + member catalogue)
- Admin-only **Products tab**: list with debounced search and paging (cost price shown to Admin only), create/edit form (name, SKU, category, description, selling and cost price, GST rate, HSN, unit, active switch), business mapping via chips, confirm-before-delete.
- Edits send the full record (the API's PUT replaces every field), including `businessIds`, which replaces the mapping.
- Duplicate SKU (409) shows the server message under the SKU field.
- **Read-only business catalogue** for members with `ViewProducts` (row "Products" on the business screen): active, mapped products, selling price + GST/HSN only. The request is made only when the permission is held; the cost price is never requested.
- Store: `product` slice (admin `items`, `catalogByBusiness[id]`); saving or deleting clears the catalogue cache; everything resets on sign-out and session expiry.

### 2. Customers (business-scoped)
- Row "Customers" on the business screen for members with `ViewCustomers` or `AddCustomers`.
- List with search and paging (needs `ViewCustomers`). An add-only member sees only the Add button and no list request is made. Rows open the editor only with `EditCustomers`.
- **Add** uses find-or-create by mobile (`POST .../customers/resolve`), so the same mobile never creates a duplicate. The screen says whether the customer was new, an existing one linked to this business, or already in it. The name is required by the server only for a new mobile; its message is shown under the Name field.
- **Edit**: name, address, GSTIN, state code. The mobile is fixed. The record is shared, so every loaded business list is refreshed after an edit.

### 3. Admin all-customers list
- Button "All customers" on the Businesses list (Admin only) opens the whole shared customer database (`GET /customers`) with each customer's business tags shown by name, search and paging.
- Tap a customer to edit any customer's details (`PUT /customers/{id}`). Admin cannot add from here, because adding needs a business.
- Store: `customer.all`, kept in sync with the per-business lists after an edit.

### 4. Expense member-wise screen
- Button "View member-wise totals" on the expense list, shown only with `ViewMemberWiseExpenses`. The screen has a **Purchased by / Entered by** switch, per-member totals and record counts, and the grand total with the server's basis label.
- The request is made only with the permission. A result for the other basis is never shown under the wrong tab.
- Note: the business dashboard already showed a member-wise card from the dashboard payload. The new screen adds the basis switch and counts. The two share one `ExpenseByMember` type.

## Bug fixed
`saveExpense.fulfilled` returned early when no expense list was loaded for that business, which skipped dropping the cached total (and the new member-wise cache). It now invalidates both first. Covered by a test.

## Verification and its limits
- Local gate per slice: `tsc --noEmit`, `eslint --max-warnings 0`, full Jest, `react-native bundle` for Android and iOS.
- CI (GitHub Actions "Mobile CI"): job 1 = typecheck, lint, tests, both bundles; job 2 = Android release APK build.
- **Not verified:** no screen has been run on a device or emulator, so layout, keyboard behaviour and real navigation are untested. iOS native code is not built by CI (needs a Mac). The money display uses the server's figures; the client never computes totals.

## Test-writing notes (for the next developer)
- Screens that dispatch `fetchPermissions` need `businessService.myPermissions` stubbed, even for the Admin, or the reducer crashes on an `undefined` payload.
- Mock `useFocusEffect` with `useEffect` (see existing screen tests).
- State shapes for tests come from `test-utils/renderWithProviders.tsx` (`stateFor`); new slices must be added there.

## Known gaps / not done
- No date-range filter on the member-wise screen or the expense total (the API supports `from`/`to`).
- No date picker component yet (forms use text fields).
- Admin cannot create a customer from the global list.
- Open questions from the handoff are unchanged (bundle ID `com.trvyam.management`, QuestPDF licence eligibility).

## Next steps (suggested order)
1. Sales: list, create with item picker (totals come from the server response), detail.
2. Payments: history, record, reverse with reason.
3. Invoices: view, PDF download/share, cancel. Returns (Admin).
4. Reports, Adjustments, Audit log (Admin).
5. Profile polish (Admin profile edit via `PUT /me`).

## Security note
A GitHub personal access token was pasted into the chat to allow pushes. It was used per command only (never written to a file or git config). **Revoke it** in GitHub settings once you are done, and create a fresh short-lived one for the next session.

---

# Continuation: Sales module (4 Dec 2026)

Starts from `353c37f` (docs, green on `31b2126`, 244 tests). Scope: React Native app in `Frontend/`; backend not changed.

| # | Commit | Slice | Jest tests | Mobile CI |
|---|--------|-------|-----------:|-----------|
| 5 | `78c1bcb` | Sales list + detail (read-only, `ViewSales`) | 261 | green, run 47164729590 |
| 6 | `0bbc3a3` | Sales create, edit, delete | 315 | green, run 47288722757 |
| 7 | `e0723b9` | Payments: history, record, edit, reverse with reason | 363 | green, run 47295734504 |

## What was built
- **List** (business screen -> Sales): search by customer name or mobile, Unpaid / Part paid / Paid chips, paging, refetch on focus. A member with only `AddSales` sees just the New sale button; no list request is made.
- **Detail**: customer, date, who entered it, lines (quantity, price, discount, GST), the server's totals, received and outstanding, return figures only when something was returned. Edit and Delete show only when the server's `canEdit` / `canDelete` are true; delete asks for confirmation and shows the server's refusal (payments, invoice, returns).
- **Create**: customer picker (search with `ViewCustomers`, find-or-create by mobile with `AddCustomers`), catalogue product picker (`ViewProducts`), per-line quantity and discount, order discount, date. The Admin also gets a per-line price override; members never send one.
- **Edit**: lines come from the saved sale (the names on the sale, so a product that has left the catalogue still shows). The customer is fixed.
- **Money**: the client calculates nothing. The form says totals are calculated when you save; the saved sale is shown with the server's figures.
- **Dashboard** on the business screen now refetches whenever it regains focus, so sales and expense figures are not stale after returning.

## Payments (slice 7 of this continuation)
- **Sale detail** gets a "Payments" button for members with `ViewPayments`.
- **History screen**: server figures for amount due (after returns), received, outstanding and status; refund due when reported. Each payment shows amount, mode, date, who received it, reference and notes. Reversed payments stay in the list with who reversed them and why.
- **Record / edit form**: amount, date, mode chips (Cash, UPI, Bank transfer, Cheque, Card, Other), reference, notes. The amount starts from the server's outstanding figure. Overpayment is the server's call; its message (with the maximum) is shown on the form. A server date error appears under the date field.
- **Reverse**: reusable `ReasonDialog` (reason required, trimmed, max 300). A server refusal shows inside the dialog. The same dialog will serve "cancel invoice".
- **Rules mirrored**: Record button only with `RecordPayments` and something outstanding; Edit and Reverse only where the payment's `canEdit` / `canReverse` are true.
- **Store**: new `payment` slice (history per sale, replaced by whatever the server returns). A payment action also copies the server's received / outstanding / status / return figures onto the cached sale and its list row, so Sales screens are never stale. Nothing is calculated on the client. Cleared on sign-out, password change and session expiry.
- Tests: 363 in total (48 new), no `act` warnings in the new suites.

## Findings worth knowing
- The server stores each line's discount as the item discount plus that line's share of the order discount, and the split is not in the API. The edit form therefore puts the combined discount on each line and starts the order discount at 0. Saving gives the same taxable values and totals; only the item/order split is lost. The form says so.
- On edit the Admin's form keeps the sold price as the override, so an old price is not silently moved to today's catalogue price. A member's edit is re-priced by the server at the current catalogue price (the form says so), because members cannot send a price.
- A sale's product and customer pickers use existing endpoints that need `ViewProducts` and `ViewCustomers` / `AddCustomers`. A member with `AddSales` but none of those can open the form but cannot pick anything; the form explains this. See "Open decisions" below.
- Pickers keep their results in local state so a search does not overwrite the Customers or Products lists in the store.

## Bug / behaviour fixes
- Business screen: the dashboard loaded only on mount; it now loads on focus.

## Verification and its limits
Same gate as before: `tsc --noEmit`, `eslint --max-warnings 0`, full Jest, Android and iOS JS bundles, then Mobile CI (Jest job + Android release build). **Not verified:** no screen has been run on a device or emulator (layout, keyboard, real navigation); iOS native is not built by CI.

## Open decisions (for the owner)
1. Should a member who may add sales but has no `ViewProducts` / `ViewCustomers` / `AddCustomers` be able to create one? Today the app cannot let them pick a product or customer. A sales-specific catalogue/customer lookup on the backend, or granting those permissions together with `AddSales`, would settle it.
2. Sales have no date-range filter in the UI yet (the API supports `from` / `to`), and there is no date picker (text field, as in Expenses).

## Remaining work (as of `e0723b9`)
Backend endpoints not yet used by the app:
1. **Invoices** (5): issue for a sale, list, detail, PDF download/share, cancel with reason (reuse `ReasonDialog`).
2. **Returns** (2): list and create per sale (Admin).
3. **Adjustments** (3): list, create, delete.
4. **Audit log** (1): Admin list with filters.
5. **Profile** (1): Admin edit via `PUT /me`.
Reports: no dedicated report endpoint exists; the dashboards already cover the figures. Confirm with the owner whether a separate Reports screen is wanted.
Polish and risk: date-range filters (API supports `from`/`to`) on Sales, Expenses, member-wise totals; a date picker (forms use text fields); **device/emulator testing of every screen (never done)**; iOS native build (needs a Mac); bundle ID and QuestPDF licence questions; the Sales permission gap above.

## Security note
The GitHub token was pasted into the chat again and used per command only (`http.extraHeader`, never written to config or a file; checked after the push). Revoke it and use a fresh short-lived one next time.

---

# Continuation: Invoices (5 Dec 2026)

Starts from `64494e1` (docs, green on `e0723b9`, 363 tests). Scope: React Native app in `Frontend/`; backend not changed.

| # | Commit | Slice | Jest tests | Mobile CI |
|---|--------|-------|-----------:|-----------|
| 8 | `2b2369a` | Invoices: list, detail, issue from a sale, cancel with reason | 386 | green, run 47405013075 |

## What was built
- **List** (business screen -> Invoices, needs `ViewInvoices`): search by invoice number or customer, All / Issued / Cancelled chips, paging, refetch on focus. No list request without the permission.
- **Detail**: number, status, who issued it, place of supply, the frozen seller and buyer, lines (HSN, quantity, price, discount, GST rate) and totals. All figures come from the server's snapshot. Same-state invoices show CGST and SGST, inter-state ones show IGST. A cancelled invoice shows its reason. A button opens the sale it belongs to.
- **Issue**: on the sale detail, "Issue invoice" for members with `GenerateInvoices` and a sale with no invoice. It asks for confirmation (it locks the sale), then opens the new invoice. Server refusals (for example the business has no GSTIN yet) show on the sale screen.
- **View invoice** appears on the sale detail when the sale has an invoice and the member has `ViewInvoices`.
- **Cancel** (Admin only, Issued tax invoices only): reuses `ReasonDialog`; a server refusal (for example credit notes exist) shows inside the dialog.
- **Store**: new `invoice` slice (list per business, detail per business and id). Issuing sets the cached sale's `invoiceId` and turns off `canEdit` / `canDelete`; cancelling clears `invoiceId`. The sale detail refetches on focus so the server's `canEdit` / `canDelete` replace that guess. Cleared on sign-out, password change and session expiry.

## Not done in this slice
- **PDF download / share.** The endpoint needs the bearer token and the app has no file or share library. It needs a native dependency (a file-download library plus a share one), so it is its own slice: add the libraries, confirm the Android release build and autolinking, and note that it cannot be run on a device here.
- Date-range filter on the invoice list (the API supports `from` / `to`).

## Verification and its limits
Same gate as before: `tsc --noEmit`, `eslint --max-warnings 0`, full Jest (23 new tests, no `act` warnings), Android and iOS JS bundles, then Mobile CI (Jest job and Android release build, both green). **Not verified:** no screen has been run on a device or emulator; iOS native is not built by CI.

## Returns (slice 9 of this log, 5 Dec 2026)

| # | Commit | Slice | Jest tests | Mobile CI |
|---|--------|-------|-----------:|-----------|
| 9 | `a38c16f` | Sales returns: list per sale, Admin records a return | 405 | green, run 47409410494 |

- **List**: sale detail -> Returns (anyone who can open the sale, since the API needs `ViewSales`). Each return shows date, who recorded it, reason, lines, the server's taxable / GST / total and the credit-note number when one was issued.
- **Record** (Admin only): date (text, like the other forms), optional reason (max 300) and a quantity per sale line (blank = not returned, up to 3 decimals). The client does not know how much is left to return or any amount; the server's refusal ("only N left to return", date before the sale) is shown on the form.
- **Store**: new `return` slice (list per sale); the new return is put on top, and the sale detail and list refetch on focus, so returned / net / refund figures come from the server. Cleared on sign-out, password change and session expiry.
- Not done: no return detail screen (the list shows everything), no date picker.

## Adjustments (slice 10 of this log, 5 Dec 2026)

| # | Commit | Slice | Jest tests | Mobile CI |
|---|--------|-------|-----------:|-----------|
| 10 | `cfc40dc` | Adjustments: list, add, delete (Admin) | 432 | green, run 47412572070 |

- **Entry**: a row in the Admin card on the business screen (Admin only). The API is Admin only, so members see a lock message and no request is made.
- **List**: description, type, date, effect on profit, who entered it, and the server's signed amount (+ green, - red). Paging, refetch on focus.
- **Add**: type chips (Other income / Loss / Adjustment), effect on profit, amount (up to 2 decimals), date (text), description (required, max 400). Other income is always "increases profit" and a loss always "decreases profit", which the server enforces; the form fixes the choice and says so. Only "Adjustment" lets you pick. Server field errors show under the field, other refusals on the form.
- **Delete**: confirmation first; the server keeps the record for audit but stops counting it. A failed delete keeps the row and shows the message.
- **Store**: new `adjustment` slice (list per business). Cleared on sign-out, password change and session expiry. The business dashboard already refetches on focus, so profit figures follow.
- Not done: no date-range filter (the API supports `from` / `to`), no edit (the API has no update endpoint).

## Audit log (slice 11 of this log, 5 Dec 2026)

| # | Commit | Slice | Jest tests | Mobile CI |
|---|--------|-------|-----------:|-----------|
| 11 | `ed4f0c7` | Audit log: Admin, read only | 445 | green, run 47478634262 |

- **Entry**: Profile tab -> "Audit log" (Admin only). The audit trail covers all businesses, so it lives with the Admin's own tools rather than inside one business. A member sees a lock message and no request is made.
- **List**: newest first, paged (30). Each row: entity and id, time in India time (UTC+5:30, new `formatDateTimeIst`), who did it ("System" when there is no user), business id, and an action badge (Created, Updated, Deleted, Reversed, Cancelled, Signed in, Permissions changed).
- **Filters** (all sent to the server): action chips, entity name (debounced), from / to dates. A date is only sent once it is a complete, real yyyy-mm-dd, so half-typed text never causes a request or an error.
- **Details**: tap a row to see the IP address and the before / after values the server recorded, indented when they are valid JSON and shown as they are otherwise. Rows with no recorded values say so.
- **Store**: new `audit` slice. Changing a filter replaces the list; later pages append without duplicates. A slower response from an earlier filter is ignored (tracked by request id), so the list always matches the filters on screen. Cleared on sign-out, password change and session expiry.
- Not done: no filter by business or user (the API supports `businessId` / `userId`), no export, and values are shown raw: no field-by-field diff.

## Admin profile edit (slice 12 of this log, 5 Dec 2026)

| # | Commit | Slice | Jest tests | Mobile CI |
|---|--------|-------|-----------:|-----------|
| 12 | `7b7d03a` | Admin edits own profile (`PUT /me`) | 462 | green, run 47481109553 |

- **Entry**: Profile tab -> "Edit profile", shown to the Admin only (the API is Admin only: members' profiles are managed by the Admin). Anyone else who reaches the screen sees a lock message and nothing is sent.
- **Form** (react-hook-form + zod, like the member form): name (required, max 120), mobile (10 to 15 digits), email (required here, valid), photo link (optional, must start with https://). The server replaces every field, so the current photo link is prefilled and sent back; a blank link is sent as null.
- **After saving**: the signed-in user in the store is replaced by what the server returns (it normalises the mobile number), then the screen goes back. This uses a new `updateProfile` thunk handled by the auth slice; the existing `userUpdated` action was not needed.
- **Errors**: field errors from the server appear under the field; any other refusal shows on the form. The screen stays open in both cases.
- Not done: no photo upload (link only), and the Profile screen still shows the initials avatar rather than the photo link.

## Remaining work (as of `7b7d03a`)
1. Invoice PDF download/share (needs native libraries, see above).

Plus the polish and open decisions listed in the previous section.

## Security note
The GitHub token was pasted into the chat again and used per command only (`http.extraHeader`, never written to config or a file; checked after the push). Revoke it and use a fresh short-lived one next time.

## Invoice PDF share / save (slice 13 of this log, 5 Dec 2026)

| # | Commit | Slice | Jest tests | Mobile CI |
|---|--------|-------|-----------:|-----------|
| 13 | `9190110` | Invoice PDF: download, share or save | 474 | green, run 47482808305 |

- **Entry**: button "Share or save PDF" on the invoice detail, for anyone who can open the invoice (`ViewInvoices`). Works for Issued and Cancelled invoices.
- **How it works**: `GET /businesses/{id}/invoices/{id}/pdf` goes through the shared `apiClient` as bytes, so the bearer token, the single token refresh and the 401 handling are reused and the token is never handed to another library. The bytes are base64-encoded by a small tested helper (`utils/base64.ts`, Hermes has no `Buffer`), written to the app cache as `<invoice number, made file-safe>.pdf` with `react-native-blob-util`, then opened in the system share sheet with `react-native-share` (the sheet also offers Save to Files / Drive). Cancelling the sheet is not an error.
- **Errors**: a failed request or write shows "could not be prepared" under the button; a share sheet failure shows "downloaded but could not be shared". The button can be pressed again, and is disabled while working.
- **New dependencies**: `react-native-blob-util@1.2.0`, `react-native-share@12.3.1` (both autolinked; the Android release build in CI passed with them). Jest mocks for both are in `jest.setup.js`.
- **Tests**: 12 new (base64 against `Buffer`, file-name sanitising, service download/share/failure paths, screen success, download failure with retry, share failure, no button without permission).
- **Not verified**: nothing was run on a device. The share sheet, the FileProvider path for the cache file on Android, and whether the server's PDF opens correctly are untested. iOS needs `pod install` and a Mac build (CI does not build iOS native), so check that first. The server response is assumed to be the raw PDF with no wrapper.
- Not done: no in-app PDF preview, no date-range filter on the invoice list.

## Date windows on the Sales, Invoice and Expense lists (slices 14 and 15 of this log)

| # | Slice | Jest tests |
|---|-------|-----------:|
| 14 | All time / This month / Last 30 days chips on the Sales and Invoice lists (shared `RangeChips`, reuses the tested `rangeForPreset`, Indian business day; sent as `from`/`to` together with search and status; "no match" message when a window finds nothing) | 476 |

No native date picker was added (untestable here); free-form custom dates are still not offered.

Slice 15 (477 tests): the same chips on the Expense list. The window applies to the records and to the total card (`ViewExpenseTotal`) together, an empty window says "No expenses in this period.", and the permissions fetch no longer repeats when the window changes.

## Remaining work (as of `9190110`)
No unbuilt backend endpoint is left. What remains is polish and decisions: device/emulator testing of every screen (never done), iOS native build, date-range filters and a date picker, the Sales permission gap, bundle ID and QuestPDF licence questions, and whether a separate Reports screen is wanted.

## Security note
The GitHub token was pasted into the chat again and used per command only (`http.extraHeader`, never written to config or a file; checked after the push). Revoke it and use a fresh short-lived one next time.

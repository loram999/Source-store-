# Security Summary

**Reviewed Files**: 19
**Issues Resolved**: 11

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Payment Endpoint Rate Limits & Brute-Force Lockout | `server.ts` | 76 | Payment deposit, transaction code verification, and withdrawal endpoints lacked per-account/per-IP request limits and per-session verification failure caps, exposing 5-digit Wave transaction verification to rapid guessing. | High | Fixed | Added sliding-window rate limits per IP and authenticated user UID, a 5-failure lockout per deposit session token, and bounded in-memory tracking caches. |
| Cross-Origin & Header Hardening on Payment Routes | `server.ts` | 103 | Payment endpoints accepted requests without enforcing `application/json` content types, same-origin checks, `no-store` cache directives, or security response headers. | Medium | Fixed | Added `assertJsonAndSameOrigin`, disabled client caching on `/api/*`, verified active non-disabled accounts during token lookup, sanitized unexpected 500 errors, and added `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and popup-safe `Cross-Origin-Opener-Policy`. |
| Unbounded Database Collection Listeners | `src/context/StoreContext.tsx` | 548 | Public, authenticated, and admin Firestore listeners subscribed to entire collections without `limit(...)` caps, risking excessive read consumption as catalog and ledger data grow. | Medium | Fixed | Applied explicit `limit(...)` bounds to all public, user-scoped, admin-scoped, and source-document Firestore queries, and capped single-checkout batches to 20 packages. |
| Delegated Admin Escalation & Non-Wave Top-Ups | `firestore.rules` | 380 | Delegated admins could create entries in `/admins/{uid}` despite listing/removal being restricted to the primary admin, and `techStack` only validated its first element while new top-ups/withdrawals still allowed legacy methods. | High | Fixed | Restricted `/admins/{uid}` creation and deletion solely to the verified primary admin, added full 10-element `isValidTechStack` validation, enforced `WavePay`-only creation on `coinTopUps` and `coinWithdrawals`, and validated safe `payoutReference` formatting. |
| Predictable License IDs & Unhandled Attachment Errors | `src/lib/format.ts` | 26 | License keys and document IDs relied on `Math.random()`, and document attachment reads in `SourceFormModal` lacked error handling and `formatSSC` numeric guards. | Low | Fixed | Switched license key and document ID generation to `crypto.getRandomValues`, added numeric fallback guards in `formatSSC` and withdrawal displays, and wrapped attachment `FileReader` calls in `try/catch`. |
| Atomic Wallet Debit on Source Orders | `firestore.rules` | 714 | Source order creation did not enforce atomic buyer SSC deduction and seller net payout verification at the database rule boundary. | High | Fixed | Required `getAfter` atomic buyer `coinBalanceSSC` debit matching `amountKs`, matching `lastOrderId`, seller balance credit for `sellerNetKs`, `paymentMethod == 'SSC Coin'`, and `sellerId != request.auth.uid`. |
| Atomic Wallet Debit on Seller Activation | `firestore.rules` | 782 | Seller service activation orders did not enforce atomic SSC coin deduction against `storeSettings/main.sellerServicePriceKs` inside the Firestore batch rule. | High | Fixed | Enforced `getAfter` atomic buyer `coinBalanceSSC` debit matching `sellerServicePriceKs` and `sellerOrderId == orderId` in both `/users/{uid}` and `/sellerOrders/{orderId}`. |
| Atomic Coin Top-Up & Cash-Out Holds | `firestore.rules` | 815 | Coin balance changes needed strict two-way coupling with reviewed top-up and seller cash-out records. | High | Fixed | Added atomic `getAfter` balance credit rules on `coinTopUps` approval and atomic hold/refund rules on `coinWithdrawals` creation (`amountSSC >= 1000`, active seller only) and rejection. |
| Unsafe URL & SVG Data URI Handling | `src/lib/security.ts` | 1 | Preview images, live preview links, and external download URLs lacked strict protocol and MIME allowlists, allowing `javascript:` or SVG script payloads. | High | Fixed | Enforced `https://` protocol checks via `sanitizeHttpsUrl` / `isSafeHttpsUrl` and raster-only `data:image/(png\|jpeg\|jpg\|webp\|gif);base64,...` checks in `sanitizePreviewImageUrl`, mirrored by `isValidHttpsUrl` and `isValidPreviewImageUrl` in `firestore.rules`. |
| Unsanitized Download Filenames | `src/lib/format.ts` | 91 | Downloaded source archives and markdown attachments passed raw seller-provided filenames to browser download links. | Medium | Fixed | Added `sanitizeFileName` to strip path separators, traversal dot runs, control characters, and reserved OS characters before triggering downloads. |
| Missing Document Security Meta Headers | `index.html` | 5 | Document lacked `referrer` and `X-Content-Type-Options` meta directives for outbound preview links. | Low | Fixed | Added `<meta name="referrer" content="strict-origin-when-cross-origin" />` and `<meta http-equiv="X-Content-Type-Options" content="nosniff" />`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Global Default Deny & Admin RBAC | `firestore.rules` | Global `match /{document=**} { allow read, write: if false; }` safety net with verified email checks and primary bootstrapped admin control over `/admins/{uid}`. |
| Server-Side Payment Secret Isolation | `server.ts` | PayGate API credentials remain strictly in `process.env.PAYGATE_API_KEY` on the server; client code only talks to `/api/paygate/*` with Firebase ID Bearer tokens. |
| Self-Purchase Prevention | `src/context/StoreContext.tsx` & `firestore.rules` | Client `addToBag` and Firestore rules on `/orders/{orderId}` and `/sources/{sourceId}` reject orders where `sellerId == request.auth.uid`. |
| Source Payload & Document Entitlements | `firestore.rules` | `/sourcePayloads/{sourceId}` and private `/sources/{sourceId}/documents/{docId}` are accessible only to Admins, the listing seller, or buyers holding an `/entitlements/{uid}_{sourceId}` record. |
| Seller Cash-Out Validation | `server.ts`, `src/context/StoreContext.tsx`, `firestore.rules` | Withdrawals require active WavePay seller ownership, minimum `1000` SSC (`1 SSC = 1 MMK`), atomic wallet hold on creation, server verification against Firestore before PayGate disbursement, and atomic SSC refund on rejection. |
| Client Error Sanitization | `src/lib/security.ts` & `server.ts` | `getReadableErrorMessage` and `sanitizeHttpError` prevent raw JSON, server stacks, or internal paths from surfacing in the UI or API responses. |

## PoC Verification

### 1. Automated Guessing Against Wave Pay Verification
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Verification Brute-Force & Rate Limits |
| Impact | High |
| Affected File | `server.ts:377` |
| Test Scenario | A caller sends rapid repeated `POST /api/paygate/verify` requests with wrong 5-digit Wave codes for the same `auth_token`, or floods payment routes from one IP/account. |

#### How It Was Fixed
`server.ts` now enforces per-IP and per-UID sliding-window rate limits (`checkRateLimit`), validates code character patterns before calling PayGate, and tracks failed verification attempts per `auth_token` (`MAX_VERIFY_FAILURES_PER_TOKEN = 5`), locking and clearing the pending session token after 5 failures.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request hits `POST /api/paygate/verify` (`server.ts:377`) | `assertJsonAndSameOrigin` and `checkRateLimit` run first |
| 2 | Caller submits wrong 5-digit codes repeatedly (`server.ts:453-459`) | `verifyFailCounts` increments up to 5 and evicts `pendingDeposits` |
| 3 | Subsequent verify attempts hit `server.ts:408-413` | Returns HTTP `429` forcing a new deposit session |

#### Conclusion
**Fix Verified** - Rapid guessing of Wave Pay verification codes is blocked per IP, per user UID, and per deposit session token.

### 2. Primary Admin Delegation Boundary & Non-Wave Top-Up Rejection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Lateral Privilege Escalation & Payment Channel Bypass |
| Impact | High |
| Affected File | `firestore.rules:380`, `firestore.rules:815` |
| Test Scenario | A delegated admin attempts to create `/admins/{otherUid}` or a user submits a direct Firestore `coinTopUps` or `coinWithdrawals` write with `paymentMethod: 'KBZPay'`. |

#### How It Was Fixed
`firestore.rules` restricts `/admins/{uid}` `create` and `delete` strictly to `isBootstrappedAdmin()`, enforces `incoming().paymentMethod == 'WavePay'` on all new `coinTopUps` and `coinWithdrawals` writes, and validates all 10 entries of `techStack` via `isValidTechStack`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Non-primary admin writes `/admins/target_uid` (`firestore.rules:383`) | `isBootstrappedAdmin()` evaluates false |
| 2 | Non-Wave write hits `coinTopUps` (`firestore.rules:817`) or `coinWithdrawals` (`firestore.rules:851`) | `incoming().paymentMethod == 'WavePay'` fails |
| 3 | Firestore rejects the write batch cleanly | **Handled Safely** |

#### Conclusion
**Fix Verified** - Admin delegation and Wave-only financial ledger creation rules are enforced directly at the database layer.

### 3. Client-Side Bypass of Source Order SSC Debit
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Atomic Balance Verification |
| Impact | High |
| Affected File | `firestore.rules:714` |
| Test Scenario | A signed-in user attempts to write an `/orders/{orderId}` and `/entitlements/{uid}_{sourceId}` batch without deducting `amountKs` from `/users/{uid}.coinBalanceSSC`, or sets `sellerId` equal to their own UID. |

#### How It Was Fixed
Firestore security rules for `/orders/{orderId}` and `/users/{uid}` now cross-check each document in the atomic write batch using `getAfter` and `existsAfter`, guaranteeing that the buyer's `coinBalanceSSC` decreases by the exact discounted `amountKs` and `lastOrderId` equals `orderId`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malicious write batch enters `/orders/{orderId}` create rule at `firestore.rules:714` | Input evaluated by rules |
| 2 | `firestore.rules:718` checks `incoming().sellerId != request.auth.uid` and `firestore.rules:731-733` verify `existing.coinBalanceSSC >= amountKs` and `(before - after) == amountKs` with `lastOrderId == orderId` | Mismatched or zero-debit batch rejected |
| 3 | Buyer cannot mint entitlements without paying full SSC balance | **Handled Safely** |

#### Conclusion
**Fix Verified** - Orders and entitlements cannot be created without an exact atomic SSC Coin deduction from the buyer's wallet and valid seller credit.

### 4. Unsafe `javascript:` or SVG Script URI in Listing Preview / External URL
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL & Media Payload Injection |
| Impact | High |
| Affected File | `src/lib/security.ts:1`, `firestore.rules:42` |
| Test Scenario | Submitting `javascript:alert(1)` as `livePreviewUrl` or `data:image/svg+xml;base64,...` as `previewImageUrl` in `SourceFormModal` or directly via Firestore SDK. |

#### How It Was Fixed
Both client utilities (`sanitizeHttpsUrl`, `sanitizePreviewImageUrl`, `isSafeHttpsUrl`, `isSafePreviewImageUrl`) and Firestore rules (`isValidHttpsUrl`, `isValidPreviewImageUrl`) restrict links to `https://` and preview images to `https://` or raster base64 data URLs (`png`, `jpeg`, `jpg`, `webp`, `gif`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Untrusted URL arrives in `SourceFormModal.tsx:269-271` and `StoreContext.tsx:1500-1502` | Passed to `sanitizePreviewImageUrl` / `sanitizeHttpsUrl` |
| 2 | `src/lib/security.ts:6` and `src/lib/security.ts:29-41` reject non-`https:` protocols and non-raster `data:` URIs | Throws validation error before Firestore write |
| 3 | Direct SDK writes hit `firestore.rules:42-53`, which reject non-matching URLs; UI rendering checks `isSafePreviewImageUrl` / `isSafeHttpsUrl` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither executable link schemes nor SVG data URLs can be stored in Firestore or rendered in preview frames.

### 5. Path Traversal Characters in Downloaded Package Filenames
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsanitized Download Filename |
| Impact | Medium |
| Affected File | `src/lib/format.ts:91`, `src/lib/security.ts:58` |
| Test Scenario | A source payload specifies `../../evil\x00name?.zip` as `fileName` when a buyer triggers download. |

#### How It Was Fixed
`downloadBase64File` and `downloadTextFile` pass every filename through `sanitizeFileName`, stripping slashes, parent-directory sequences, control characters, and reserved characters before setting the download attribute.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `downloadBase64File` (`src/lib/format.ts:91`) receives untrusted `fileName` | Calls `sanitizeFileName` |
| 2 | `src/lib/security.ts:59-65` replaces `/`, `\`, collapses `..`, strips control/reserved chars and leading dots | Produces safe single filename segment |
| 3 | Browser download uses the sanitized name only | **Handled Safely** |

#### Conclusion
**Fix Verified** - Seller-supplied filenames are sanitized into safe single-segment filenames prior to browser download.

### 6. Unauthorized or Over-Balance Seller SSC Cash-Out Request
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Role & Atomic Hold Enforcement on Withdrawal |
| Impact | High |
| Affected File | `firestore.rules:846`, `src/context/StoreContext.tsx:1110` |
| Test Scenario | A non-seller requests a cash-out, requests less than `1000` SSC, exceeds `coinBalanceSSC`, or requests without deducting their own wallet balance. |

#### How It Was Fixed
`coinWithdrawals` creation in `firestore.rules` requires `isActiveSeller(request.auth.uid)`, `amountSSC >= 1000`, `paymentMethod == 'WavePay'`, `status == 'pending'`, and atomic deduction of `amountSSC` from `/users/{uid}.coinBalanceSSC` in the same batch; rejection by Admin atomically refunds `existing().amountSSC`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Withdrawal request enters `firestore.rules:846` | Checks `isActiveSeller(request.auth.uid)` and `isValidCoinWithdrawal` |
| 2 | `firestore.rules:859-862` require `coinBalanceSSC >= amountSSC`, `lastWithdrawalId == withdrawalId`, and `(before - after) == amountSSC` | Unfunded or non-seller requests denied |
| 3 | If Admin rejects (`firestore.rules:875-882`), seller wallet receives exact `+ existing().amountSSC` refund | **Handled Safely** |

#### Conclusion
**Fix Verified** - Sellers can only cash out earned SSC balance they hold, and rejected cash-outs atomically restore the held SSC amount.

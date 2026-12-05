# Security Specification — Source Store

## 1. Data Invariants
1. **Identity Integrity**: Every user-owned document (`users/{uid}`, `sellers/{uid}`, `orders/{orderId}`, `sellerOrders/{orderId}`, `entitlements/{entitlementId}`, `coinTopUps/{topUpId}`, `coinWithdrawals/{withdrawalId}`) must strictly match `request.auth.uid` on creation and preserve owner/buyer/seller IDs immutably on updates.
2. **Privilege Isolation**: Users cannot self-assign `isSeller: true`, `sellerStatus: 'active'`, `coinBalanceSSC > 0`, or admin roles on registration. Admin role delegation (`/admins/{uid}`) is strictly restricted to the bootstrapped primary admin. Seller activation requires either an Admin override or an atomic `sellerOrders/{orderId}` write with exact SSC Coin wallet deduction.
3. **Payload Protection**: Source archive bytes (`sourcePayloads/{sourceId}`) are strictly isolated from public `sources/{sourceId}` metadata and require an `entitlements/{uid}_{sourceId}` record, seller ownership, or admin role to read.
4. **Atomic Balance & Order Integrity**:
   - Purchasing a source package (`orders/{orderId}`) must use `SSC Coin` when `amountKs > 0`, block self-purchase (`sellerId != buyerId`), enforce exact discounted SSC price + platform commission math, and atomically debit the buyer's `coinBalanceSSC` while crediting the seller's net `coinBalanceSSC`.
   - Purchasing Seller Service (`sellerOrders/{orderId}`) must atomically debit `sellerServicePriceKs` from the user's `coinBalanceSSC`.
   - New `coinTopUps/{topUpId}` requests require `WavePay` (`amountSSC >= 1000`), and Admin approval atomically credits exact `amountSSC` to `users/{userId}.coinBalanceSSC`.
   - Active sellers requesting a `WavePay` cash-out (`coinWithdrawals/{withdrawalId}`) must atomically hold/deduct `amountSSC` from `users/{uid}.coinBalanceSSC` on creation (preventing double-spend); Admin rejection atomically refunds `amountSSC`, and terminal states (`paid` / `rejected`) are immutable.
5. **URL & Media Hygiene**: Only `https://` URLs are allowed for `livePreviewUrl`, `externalDownloadUrl`, and `photoURL`; `previewImageUrl` only allows `https://` or raster `data:image/(png|jpeg|jpg|webp|gif);base64,...` URIs, rejecting `javascript:` and SVG script vectors.
6. **PII Isolation**: User emails (`users`, `orders`, `sellerOrders`, `coinTopUps`, `coinWithdrawals`) are never publicly readable or listable by unrelated users.
7. **Temporal & Volumetric Integrity**: All `createdAt`/`updatedAt` timestamps must equal `request.time`, all IDs must match `^[a-zA-Z0-9_\\-]+$` (max 128 chars), every `techStack` entry (up to 10 items) is bounded to `<= 40` chars, and all strings/arrays have explicit `.size()` bounds.

## 2. Adversarial Security Controls
1. **Privilege Escalation on Signup**: `POST /users/attacker` with `{ isSeller: true, sellerStatus: "active", coinBalanceSSC: 999999 }` -> `PERMISSION_DENIED`.
2. **Free Seller Unlock**: `PATCH /users/attacker` with `{ isSeller: true, sellerStatus: "active" }` without atomic `sellerOrders` debit -> `PERMISSION_DENIED`.
3. **Underpaid Seller Service**: `POST /sellerOrders/o1` with `amountKs: 1` or without matching wallet debit -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `POST /sources/s1` including `{ featuredOverride: true }` -> `PERMISSION_DENIED`.
5. **Payload Theft**: `GET /sourcePayloads/s1` by user without `entitlements/{uid}_s1` -> `PERMISSION_DENIED`.
6. **Non-Seller Upload**: `POST /sources/s2` by user whose `/users/{uid}.isSeller == false` -> `PERMISSION_DENIED`.
7. **Unpaid Order / Self-Purchase Forgery**: `POST /orders/ord1` without atomic `users/{uid}.coinBalanceSSC` debit or where `sellerId == buyerId` -> `PERMISSION_DENIED`.
8. **Forged Entitlement**: `POST /entitlements/attacker_s1` without an atomic matching `orders/{orderId}` -> `PERMISSION_DENIED`.
9. **Double-Spend Withdrawal**: `POST /coinWithdrawals/w1` with `amountSSC` exceeding `users/{uid}.coinBalanceSSC` or without atomic wallet deduction -> `PERMISSION_DENIED`.
10. **Unsafe URL / XSS Payload**: `POST /sources/s4` with `livePreviewUrl: "javascript:alert(1)"` or `previewImageUrl: "data:image/svg+xml..."` -> `PERMISSION_DENIED`.
11. **PII Scraping**: `LIST /users` or `GET /coinWithdrawals/other` by non-admin user -> `PERMISSION_DENIED`.
12. **Unverified Email Spoof**: Request with `email == 'kp7931374@gmail.com'` and `email_verified == false` -> `PERMISSION_DENIED`.
13. **Non-WavePay Top-Up Creation**: `POST /coinTopUps/top1` with `paymentMethod: 'KBZPay'` -> `PERMISSION_DENIED`.
14. **Delegated Admin Lateral Escalation**: `POST /admins/other_uid` by a non-bootstrapped admin -> `PERMISSION_DENIED`.

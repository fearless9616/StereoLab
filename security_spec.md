# StereoLab 3D — Firestore Security Specification

## 1. Data Invariants
- All user study data (molecules, AI scans, quiz statistics) is stored 100% locally in browser IndexedDB and optionally backed up to the user's private Google Drive `appDataFolder`.
- Firestore stores ONLY `/login_logs/{logId}` append-only authentication analytics records.
- Every `/login_logs/{logId}` document must belong to the authenticated, email-verified user (`uid == request.auth.uid` and `email == request.auth.token.email`), must have `loginTime == request.time`, and cannot be updated or deleted once created.
- PII Isolation: No user may read or list another user's login log documents.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated create on `/login_logs/log1`
2. Unverified email (`email_verified: false`) create on `/login_logs/log2`
3. Identity spoofing: `uid` set to another user's UID
4. Email spoofing: `email` does not match `request.auth.token.email`
5. Shadow field injection: extra key `isAdmin: true` in payload
6. Missing required field: omitting `userAgent`
7. Client-forged timestamp: `loginTime` set to past timestamp instead of `request.time`
8. Resource poisoning ID: `logId` containing invalid characters or > 128 chars
9. String overflow: `userAgent` exceeding 512 chars or `city` exceeding 120 chars
10. Cross-user PII read: User B attempting `get` on User A's `/login_logs/{logId}`
11. Blanket list scrape: `list` query without scoping `uid == request.auth.uid`
12. Audit tampering: Owner attempting `update` or `delete` on an existing `/login_logs/{logId}`

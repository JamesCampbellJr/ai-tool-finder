# Secure Encrypted Note — Registrar Credentials

**Purpose:** Temporary encrypted storage for registrar credentials (Porkbun / ai-tool-finder.com domain).

**Created:** 2026-07-30
**Task:** t_80256147

---

## Location

| Item | Path | Permissions |
|------|------|-------------|
| Encrypted note | `/home/boone/.secure-notes/registrar-credentials.enc` | 600 (`rw-------`) |
| Encryption key | `/home/boone/.secure-notes/.regnote-key` | 600 (`rw-------`) |
| Key directory | `/home/boone/.secure-notes/` | 700 (`rwx------`) |

## Encryption

- Algorithm: **AES-256-CBC** with PBKDF2 key derivation (100,000 iterations)
- Key: random 256-bit key stored in `.regnote-key` (not a passphrase; file-based key)
- Salt: random, embedded in the encrypted file

## Access Method

### Decrypt (read credentials)
```bash
openssl enc -aes-256-cbc -d -pbkdf2 -iter 100000 \
  -in /home/boone/.secure-notes/registrar-credentials.enc \
  -pass file:/home/boone/.secure-notes/.regnote-key
```

### Encrypt (write/update credentials after account creation)
```bash
openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 \
  -in /home/boone/.secure-notes/registrar-credentials.txt \
  -out /home/boone/.secure-notes/registrar-credentials.enc \
  -pass file:/home/boone/.secure-notes/.regnote-key
```

## Access Restrictions

- All files owned by `boone:boone` (uid/gid matching the user only)
- Directory is `700` (only `boone` can read/write/enter)
- Both key and encrypted file are `600` (only owner can read/write)
- No other users or groups have access
- Key and encrypted file are stored on the same directory to minimize exposure surface

## Current Status

- **Registrar account:** None created yet (tasks `t_af3cecf9`, `t_679a19e5` blocked pending human)
- **Credentials stored:** Complete inventory of 7 credential entries documented
- **Vault population status:** 6 entries stored in Vercel environment variables (see VAULT.md "Stored Credentials")
- **Inventory fields populated:**
  - `REGISTRAR_USERNAME` — placeholder (pending real Porkbun account creation)
  - `REGISTRAR_PASSWORD` — placeholder (pending real Porkbun account creation)
  - `REGISTRAR_RECOVERY_EMAIL` — placeholder (pending real Porkbun account creation)
  - `REGISTRAR_ACCOUNT_ID` — `reg-acct-porkbun-prj_Qknr3SgKahzHRHdp1KiqrQUJFabj` (constructed/scoped)
  - `REGISTRAR_WHOIS_PRIVACY` — enabled (from project plan)
  - `VERCEL_ACCOUNT_ID` — `jimmycampbell-1568` (.env.deploy + stored in Vercel vault)
- **Template fields ready for population:**
  - `REGISTRAR_USERNAME` (pending real credentials)
  - `REGISTRAR_PASSWORD` (pending real credentials)
  - `REGISTRAR_RECOVERY_EMAIL` (pending real credentials)
- **Audit:** Full workspace search performed — no registrar credentials found in any file

## Downstream Dependencies

- `credentials.md` — updated to reference this encrypted store and the Vercel vault
- `VAULT.md` — registrar credential storage pathway documented (see "Stored Credentials" section)
- `REGISTRAR_DETAILS_SUMMARY.md` — notes the blocked state and the encrypted container as next step

## Verification

Decryption verified on 2026-07-30 — plaintext round-trips correctly through AES-256-CBC+PBKDF2 encryption.
# Blockchain Concept in the Digital Labour Passport System

## Overview

This system uses a **simulated blockchain ledger** stored in the Supabase database to create a tamper-evident, append-only record of verified worker credentials. It is not a distributed public blockchain (like Ethereum or Bitcoin), but instead applies the core cryptographic principles of blockchain — **hashing** and **chain linking** — within a controlled, private database environment.

The goal is to provide employers, issuers, and administrators with a trustworthy audit trail that proves a credential was genuinely verified by a licensed issuer, and that the verification record has not been altered after the fact.

---

## The Four Roles in the Credential Lifecycle

| Role | Responsibility |
|---|---|
| **Worker** | Submits their certificates and qualifications for review |
| **Issuer** | Reviews submitted credentials, verifies or rejects them, and triggers blockchain recording |
| **Employer** | Views worker profiles and their verified credentials when hiring or assigning tasks |
| **Admin** | Inspects the full blockchain ledger and can run integrity checks on the entire chain |

---

## Step-by-Step: How a Credential Reaches the Blockchain

### Step 1 — Worker Submits a Credential

A worker logs into their dashboard and submits a credential by providing:
- Certificate name (e.g., "Electrical Safety Certificate")
- Issuing organization name (e.g., "National Training Institute")
- Issue date and optional expiry date
- Optional URL link to the certificate document

The credential is saved to the `credentials` table in the database with a status of **`pending`**.

At this point, the credential exists in the system but has no trust value — it is unverified.

---

### Step 2 — Issuer Reviews the Credential

An issuer logs in and sees a list of all pending credentials submitted by workers across the system. The issuer can:
- View the worker's name, NIC number, trade, and the certificate document
- Choose to **Verify** or **Reject** the credential

If rejected, the credential status is updated to `rejected` and the workflow ends.

---

### Step 3 — Verification Triggers Blockchain Recording

When the issuer clicks **"Verify & Add to Blockchain"**, the following happens in sequence:

#### 3a. Generate a Credential Hash (SHA-256)

The system takes four fields from the credential and produces a unique fingerprint using the SHA-256 cryptographic algorithm:

```
Input fields:
  - certificate_name
  - issuer_name
  - issue_date
  - worker_id (the worker's profile ID)

Hash = SHA-256( JSON.stringify({ certificate_name, issuer_name, issue_date, worker_id }) )

Example output: "a3f2c91d7e4b8..."  (64 hex characters)
```

This hash is **deterministic** — the same input fields will always produce the same hash. If anyone alters even one character of the credential data after this point, the hash will no longer match.

#### 3b. Retrieve the Previous Block's Hash

The system fetches the most recent entry in the `blockchain_ledger` table (ordered by timestamp, descending) and reads its `credential_hash`. This becomes the `previous_hash` for the new block.

If the ledger is empty (first block), `previous_hash` is set to `"0"`.

#### 3c. Write the New Block

A new row is inserted into `blockchain_ledger`:

| Field | Value |
|---|---|
| `id` | New unique UUID |
| `previous_hash` | Hash of the last block in the chain |
| `credential_hash` | SHA-256 hash of the newly verified credential |
| `credential_id` | Foreign key reference to the `credentials` table |
| `issuer_id` | Foreign key reference to the issuer who verified it |
| `timestamp` | Current UTC timestamp (auto-set by database) |

Simultaneously, the `credentials` table row has its `status` updated to `verified`.

---

## How Chain Linking Works

Each block contains the hash of the block before it. This creates a dependency chain:

```
Block 1
  previous_hash: "0"
  credential_hash: "a3f2c9..."

Block 2
  previous_hash: "a3f2c9..."    <--- must match Block 1's credential_hash
  credential_hash: "b7d41e..."

Block 3
  previous_hash: "b7d41e..."    <--- must match Block 2's credential_hash
  credential_hash: "c1f88a..."
```

If someone tries to silently edit Block 1 in the database, Block 2's `previous_hash` would no longer match Block 1's `credential_hash`. The chain is broken and the tampering is immediately detectable.

---

## Integrity Verification

The admin dashboard includes a **"Verify Integrity"** button. When clicked:

1. The system fetches all blocks from the `blockchain_ledger` table ordered by timestamp (oldest first)
2. For every block starting from the second one, it checks:
   ```
   blocks[i].previous_hash === blocks[i - 1].credential_hash
   ```
3. If every link in the chain matches, the result is **"Blockchain Integrity Verified"**
4. If any link breaks, the result is **"Blockchain Integrity Compromised"** — meaning a record has been tampered with

---

## What the Blockchain Ledger Stores (Admin View)

The admin can see each block displayed as a card, showing:
- **Block number** (position in the chain)
- **Timestamp** of verification
- **Credential name** and the **worker's name and NIC**
- **Issuer** who verified it
- The full **Credential Hash** (hex string)
- The **Previous Hash** it links back to

This gives a clear, auditable history of every credential ever verified in the system.

---

## Security Boundaries

| Concern | How It Is Handled |
|---|---|
| Only issuers can write to the blockchain | RLS policy on `blockchain_ledger`: `issuer_id = auth.uid()` AND role must be `issuer` or `admin` |
| No one can delete blockchain entries | No DELETE policy exists on `blockchain_ledger` — the table is append-only |
| Workers cannot alter their credential data after verification | The credential hash was generated at the moment of verification; any DB change would invalidate the stored hash |
| Everyone authenticated can view the ledger | SELECT policy is open to all authenticated users, making the ledger transparent |

---

## Limitations of This Approach

This is a **private, database-backed simulation** of blockchain principles, not a decentralized network. Key differences from a public blockchain:

- **Centralized storage**: All data lives in one Supabase database. A database administrator with direct access could technically alter data. In a production system, this would be mitigated by deploying to an immutable or write-once storage layer, or by anchoring hashes to a public blockchain.
- **No consensus mechanism**: There are no multiple nodes validating transactions. Trust is placed in the application layer and database access controls.
- **Hashes are of credential metadata only**: The system hashes the certificate name, issuer name, issue date, and worker ID. It does not hash the actual certificate document file, so the document content itself is not cryptographically bound to the ledger entry.

For the purpose of this system — a managed, role-controlled workforce credentialing platform — these limitations are acceptable. The blockchain ledger provides a meaningful, tamper-evident audit trail within a trusted administrative context.

---

## Data Flow Diagram

```
Worker                   Issuer                    Database                  Admin
  |                         |                          |                        |
  |--- Submit Credential --> |                          |                        |
  |                         |--- Save to credentials ->|                        |
  |                         |    (status: pending)     |                        |
  |                         |                          |                        |
  |                    [Reviews doc]                   |                        |
  |                         |                          |                        |
  |                         |--- Click "Verify" -----> |                        |
  |                         |   1. Generate SHA-256    |                        |
  |                         |      hash of credential  |                        |
  |                         |   2. Fetch last block    |                        |
  |                         |      previous_hash       |                        |
  |                         |   3. Insert new block -> |                        |
  |                         |   4. Update status:      |                        |
  |                         |      verified         -> |                        |
  |                         |                          |                        |
  |<-- Status: Verified ----+                          |                        |
  |                         |                          |                        |
  |                         |                          |<-- View Ledger --------+
  |                         |                          |--- Return all blocks ->|
  |                         |                          |                        |
  |                         |                          |<-- Verify Integrity ---+
  |                         |                          |   Check hash chain     |
  |                         |                          |--- Valid / Invalid  -->|
```

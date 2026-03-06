# Seed Data Guide

This guide will help you populate the Digital Labour Passport system with sample data for demonstration and testing purposes.

## Quick Start Demo Data

Follow these steps in order to create a complete demonstration dataset:

### Step 1: Create User Accounts

Register the following accounts at `/auth/register`:

#### Admin Account
- **Name**: System Admin
- **Email**: admin@dlp.com
- **Password**: admin123
- **Role**: Admin

#### Issuer Account
- **Name**: National Training Institute
- **Email**: issuer@nti.com
- **Password**: issuer123
- **Role**: Issuer

#### Employer Accounts
1. **Name**: ABC Construction Ltd
   - **Email**: employer1@abc.com
   - **Password**: employer123
   - **Role**: Employer

2. **Name**: XYZ Builders
   - **Email**: employer2@xyz.com
   - **Password**: employer123
   - **Role**: Employer

#### Worker Accounts
1. **Name**: John Smith
   - **Email**: john.smith@email.com
   - **Password**: worker123
   - **Role**: Worker

2. **Name**: Sarah Johnson
   - **Email**: sarah.johnson@email.com
   - **Password**: worker123
   - **Role**: Worker

3. **Name**: Michael Chen
   - **Email**: michael.chen@email.com
   - **Password**: worker123
   - **Role**: Worker

4. **Name**: Priya Patel
   - **Email**: priya.patel@email.com
   - **Password**: worker123
   - **Role**: Worker

5. **Name**: Ahmed Hassan
   - **Email**: ahmed.hassan@email.com
   - **Password**: worker123
   - **Role**: Worker

---

### Step 2: Create Worker Profiles

Sign in as each worker and complete their profile:

#### John Smith (Electrician)
- **NIC**: NIC-001-2024
- **Trade**: Electrician
- **Experience**: 8 years

Add Credentials:
1. Electrical Safety Certificate
   - Issuer: National Safety Board
   - Issue Date: 2023-01-15
   - Expiry Date: 2025-01-15
   - Document URL: https://example.com/cert1.pdf (or leave blank)

2. Advanced Electrical Systems
   - Issuer: Technical College
   - Issue Date: 2022-06-20
   - Expiry Date: 2026-06-20
   - Document URL: https://example.com/cert2.pdf (or leave blank)

#### Sarah Johnson (Mason)
- **NIC**: NIC-002-2024
- **Trade**: Mason
- **Experience**: 6 years

Add Credentials:
1. Professional Masonry Certificate
   - Issuer: Construction Institute
   - Issue Date: 2023-03-10
   - Expiry Date: 2025-03-10

2. Brick Laying Specialist
   - Issuer: National Training Institute
   - Issue Date: 2022-09-05
   - No Expiry Date

#### Michael Chen (Plumber)
- **NIC**: NIC-003-2024
- **Trade**: Plumber
- **Experience**: 10 years

Add Credentials:
1. Licensed Plumber Certificate
   - Issuer: Plumbing Association
   - Issue Date: 2023-02-20
   - Expiry Date: 2026-02-20

2. Gas Fitting License
   - Issuer: Safety Authority
   - Issue Date: 2023-05-15
   - Expiry Date: 2024-05-15

#### Priya Patel (Carpenter)
- **NIC**: NIC-004-2024
- **Trade**: Carpenter
- **Experience**: 5 years

Add Credentials:
1. Advanced Carpentry Certificate
   - Issuer: Woodworking Institute
   - Issue Date: 2023-04-01
   - Expiry Date: 2025-04-01

2. Furniture Making Specialist
   - Issuer: Craft Academy
   - Issue Date: 2022-11-10
   - No Expiry Date

#### Ahmed Hassan (Welder)
- **NIC**: NIC-005-2024
- **Trade**: Welder
- **Experience**: 7 years

Add Credentials:
1. Certified Welder License
   - Issuer: Welding Board
   - Issue Date: 2023-07-01
   - Expiry Date: 2025-07-01

---

### Step 3: Verify Credentials (Issuer)

Sign in as **issuer@nti.com** and verify the following credentials:

**Approve These (to create blockchain entries):**
- John Smith: Electrical Safety Certificate
- John Smith: Advanced Electrical Systems
- Sarah Johnson: Professional Masonry Certificate
- Sarah Johnson: Brick Laying Specialist
- Michael Chen: Licensed Plumber Certificate
- Priya Patel: Advanced Carpentry Certificate
- Ahmed Hassan: Certified Welder License

**Leave Pending:**
- Michael Chen: Gas Fitting License (to demonstrate filtering)

This creates 7 blockchain entries demonstrating the ledger system.

---

### Step 4: Create Projects (Employers)

#### ABC Construction Ltd (employer1@abc.com)

**Project 1: Downtown Office Tower**
Tasks:
1. Install Main Electrical Panel
   - Required Trade: Electrician
   - Required Certificate: Electrical Safety Certificate
   - Assign to: John Smith

2. Build Lobby Entrance Wall
   - Required Trade: Mason
   - Required Certificate: Professional Masonry Certificate
   - Assign to: Sarah Johnson

3. Install Building Plumbing System
   - Required Trade: Plumber
   - Required Certificate: Licensed Plumber Certificate
   - Assign to: Michael Chen

**Project 2: Shopping Mall Renovation**
Tasks:
1. Custom Woodwork Installation
   - Required Trade: Carpenter
   - Required Certificate: Advanced Carpentry Certificate
   - Assign to: Priya Patel

2. Structural Steel Welding
   - Required Trade: Welder
   - Required Certificate: Certified Welder License
   - Assign to: Ahmed Hassan

#### XYZ Builders (employer2@xyz.com)

**Project 1: Residential Complex Phase 1**
Tasks:
1. Electrical Rough-In Work
   - Required Trade: Electrician
   - Required Certificate: Advanced Electrical Systems
   - Assign to: John Smith

2. Foundation Brickwork
   - Required Trade: Mason
   - Required Certificate: Brick Laying Specialist
   - Assign to: Sarah Johnson

3. Kitchen Cabinet Installation
   - Required Trade: Carpenter
   - Required Certificate: Advanced Carpentry Certificate
   - Leave Unassigned (to show available tasks)

---

## Verification Steps

After completing the seed data:

### As Admin (admin@dlp.com)

1. Check Dashboard Statistics:
   - Total Workers: 5
   - Verified Credentials: 7
   - Total Projects: 3
   - Blockchain Entries: 7

2. View Blockchain Ledger:
   - Verify 7 blocks are created
   - Check integrity (should be valid)
   - Review hash chains

### As Worker

Each worker should see:
- Their complete profile
- Credential status (verified/pending)
- Assigned tasks in their dashboard

### As Employer

Each employer should see:
- Their projects
- Tasks with assigned/unassigned status
- Verified workers pool (5 workers with valid credentials)

### As Issuer

Should see:
- All submitted credentials
- Ability to verify pending credentials
- History of verified credentials

---

## Testing Scenarios

### Scenario 1: Expired Certificate
1. Create a new worker with an expired certificate
2. Try to assign them to a task
3. Verify they don't appear in eligible workers list

### Scenario 2: Blockchain Integrity
1. Sign in as Admin
2. Go to Blockchain Ledger
3. Click "Verify Integrity"
4. Should show "Blockchain Integrity Verified"

### Scenario 3: Credential Verification Flow
1. Worker submits new certificate
2. Issuer reviews and approves
3. Check blockchain for new entry
4. Worker becomes eligible for matching tasks

### Scenario 4: Task Allocation Logic
1. Create task requiring specific trade + certificate
2. System filters eligible workers
3. Only shows workers with:
   - Matching trade
   - Verified certificate
   - Non-expired certificate

---

## Database Direct Access (Optional)

If you need to inspect or modify data directly, you can use the Supabase dashboard or SQL queries:

### View All Workers with Credentials
```sql
SELECT
  wp.nic,
  p.name,
  wp.trade,
  wp.experience,
  c.certificate_name,
  c.status
FROM worker_profiles wp
JOIN profiles p ON wp.user_id = p.id
LEFT JOIN credentials c ON wp.id = c.worker_id
ORDER BY p.name;
```

### View Blockchain Ledger
```sql
SELECT
  bl.*,
  c.certificate_name,
  p.name as issuer_name
FROM blockchain_ledger bl
JOIN credentials c ON bl.credential_id = c.id
JOIN profiles p ON bl.issuer_id = p.id
ORDER BY bl.timestamp DESC;
```

### View Project Task Assignments
```sql
SELECT
  proj.project_name,
  t.task_name,
  t.required_trade,
  t.required_certificate,
  wp.nic,
  p.name as worker_name
FROM tasks t
JOIN projects proj ON t.project_id = proj.id
LEFT JOIN worker_profiles wp ON t.assigned_worker_id = wp.id
LEFT JOIN profiles p ON wp.user_id = p.id
ORDER BY proj.project_name, t.task_name;
```

---

## Tips for Demonstration

1. **Start with Admin View**: Show system statistics first
2. **Demonstrate Worker Flow**: Register → Profile → Submit Credential → View Tasks
3. **Show Issuer Power**: Verify credentials → Blockchain entry
4. **Highlight Blockchain**: Show hash chains and integrity verification
5. **Demonstrate Smart Allocation**: Create task → Show filtered workers → Assign
6. **Show Security**: Try accessing another role's dashboard (should redirect)

## Troubleshooting

**Workers not appearing for task assignment:**
- Check if credentials are verified (not just pending)
- Verify certificate hasn't expired
- Ensure trade category matches exactly

**Blockchain integrity fails:**
- This shouldn't happen in normal use
- Indicates data tampering or corruption
- Demonstrates the security feature

**Cannot access certain pages:**
- Check you're signed in with correct role
- RLS policies restrict access by role
- Sign out and sign in with appropriate account

---

## Clean Up

To reset the system:

1. Delete all data from tables (in order):
   - blockchain_ledger
   - credentials
   - tasks
   - projects
   - worker_profiles
   - profiles

2. All users remain in Supabase Auth (can't be deleted via app)
3. Start fresh with Step 1 above

---

This seed data provides a comprehensive demonstration of all system features and workflows.

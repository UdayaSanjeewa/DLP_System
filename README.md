# Blockchain-Enabled Digital Labour Passport (DLP)

A web-based academic prototype system for the construction industry that manages worker credentials digitally with simulated blockchain-based verification.

## Overview

The Digital Labour Passport (DLP) system provides:
- Digital storage of worker credentials
- Certificate verification through training institutes
- Simulated blockchain ledger for credential immutability
- Smart task allocation based on verified skills
- Role-based access control for different user types

## Tech Stack

- **Framework**: Next.js 13 with App Router
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **UI Components**: shadcn/ui with Radix UI
- **Styling**: Tailwind CSS
- **Blockchain**: Simulated using database ledger table with SHA-256 hashing

## System Roles

### 1. Worker
- Create and manage digital passport profile
- Upload certificates for verification
- View credential status
- View assigned tasks

### 2. Employer (Contractor/Site Manager)
- Create construction projects
- Create tasks with skill requirements
- Assign tasks to verified workers
- Browse verified worker pool

### 3. Issuer (Training Institute)
- Review submitted credentials
- Verify or reject certificates
- Add verified credentials to blockchain

### 4. Admin
- View system statistics
- Monitor blockchain ledger
- Verify blockchain integrity

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Supabase account (database already configured)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Environment variables are already configured in `.env` file

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Test Accounts

For quick testing, use these pre-configured accounts or register new ones:

| Role     | Email                  | Password   |
|----------|------------------------|------------|
| Worker   | worker@example.com     | password123|
| Employer | employer@example.com   | password123|
| Issuer   | issuer@example.com     | password123|
| Admin    | admin@example.com      | password123|

**Note**: If test accounts don't work, register new accounts at `/auth/register`

## Using the System

### First-Time Setup

1. **Register Users**
   - Navigate to `/auth/register`
   - Create accounts for each role:
     - Worker account
     - Employer account
     - Issuer account
     - Admin account

2. **Worker Setup**
   - Sign in as Worker
   - Complete profile with:
     - NIC/ID Number
     - Trade Category (e.g., Electrician, Mason, Plumber)
     - Years of Experience
   - Add credentials:
     - Certificate Name
     - Issuing Organization
     - Issue Date
     - Expiry Date (optional)
     - Certificate Document URL (link to your certificate file)

3. **Issuer Verification**
   - Sign in as Issuer
   - Review pending credentials
   - Verify legitimate credentials
   - System automatically:
     - Generates SHA-256 hash
     - Creates blockchain entry
     - Links to previous block

4. **Employer Task Assignment**
   - Sign in as Employer
   - Create a project
   - Add tasks with requirements:
     - Task name
     - Required trade
     - Required certificate (optional)
   - Assign to verified workers
   - System only shows workers with:
     - Matching trade category
     - Valid (non-expired) verified certificates

5. **Admin Monitoring**
   - Sign in as Admin
   - View system statistics
   - Review blockchain ledger
   - Verify chain integrity

## Database Schema

### Tables

- **profiles**: User information with role
- **worker_profiles**: Worker-specific details and digital passport ID
- **credentials**: Worker certificates and verification status
- **projects**: Construction projects created by employers
- **tasks**: Tasks within projects with skill requirements
- **blockchain_ledger**: Immutable ledger of verified credentials

### Key Features

- Row Level Security (RLS) enabled on all tables
- Role-based access policies
- UUID primary keys for all entities
- Automatic timestamp tracking

## Simulated Blockchain

The blockchain simulation includes:

1. **Block Structure**
   - Previous hash (links to last block)
   - Credential hash (SHA-256 of credential data)
   - Timestamp
   - Issuer ID

2. **Immutability**
   - Data cannot be edited once created
   - Each block references the previous block's hash
   - Broken chain can be detected through integrity check

3. **Integrity Verification**
   - Admin can verify the entire chain
   - Checks that each block's previous_hash matches the actual previous block
   - Reports any tampering or inconsistencies

## Academic Focus

This system demonstrates:

1. **Credential Immutability**
   - Once verified, credentials are recorded in blockchain
   - Any tampering breaks the chain
   - Transparent verification history

2. **Skill-Based Task Allocation**
   - Workers must have verified credentials
   - Expired certificates prevent task assignment
   - Trade matching ensures qualified workers

3. **Role-Based Security**
   - Each role has specific permissions
   - Database-level security with RLS
   - Protected routes and API endpoints

## Sample Test Flow

1. **Create Test Worker**
   - Register as Worker
   - Complete profile: "John Smith", Electrician, 5 years
   - Add credential: "Electrical Safety Certificate"

2. **Verify Credential**
   - Register as Issuer
   - Review John's certificate
   - Approve and add to blockchain

3. **Create Project & Task**
   - Register as Employer
   - Create project: "Office Building Construction"
   - Add task: "Install Electrical System"
   - Require: Electrician trade + Electrical Safety Certificate
   - Assign to John Smith

4. **Monitor System**
   - Sign in as Admin
   - View statistics
   - Check blockchain ledger
   - Verify integrity

## Security Features

- Password encryption via Supabase Auth
- Row Level Security policies
- Role-based access control
- Protected API routes
- Certificate expiry validation
- Blockchain integrity verification

## Limitations (Academic Prototype)

- Simulated blockchain (not distributed)
- No cryptographic wallet integration
- File uploads stored as URLs (not actual file storage)
- No real-time notifications
- Simplified task management
- No payment processing

## Future Enhancements (Beyond Scope)

- Real blockchain integration (e.g., Ethereum)
- IPFS for credential file storage
- Smart contracts for automated verification
- Mobile application
- QR code passport verification
- Multi-language support
- Advanced analytics dashboard

## License

Academic use only - Final Year Dissertation Project

## Support

For issues or questions, refer to the system documentation or contact the development team.

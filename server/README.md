# ReferralHub API Server

Express.js backend for the ReferralHub job referral platform.

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Configure your .env file with Supabase credentials

# Run development server
npm run dev
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_KEY` | Supabase anon/public key |
| `SUPABASE_SERVICE_KEY` | Supabase service role key (for admin operations) |
| `JWT_SECRET` | Secret key for JWT signing |
| `JWT_EXPIRES_IN` | Token expiration time (default: 7d) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `PORT` | Server port (default: 3001) |

## Database Setup

Run `supabase_schema.sql` in your Supabase SQL Editor to create all tables.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register with email/password
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/google` - Google OAuth login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update basic info
- `PUT /api/users/role` - Change role
- `PUT /api/users/candidate-profile` - Update candidate profile
- `PUT /api/users/referee-profile` - Update referee profile
- `GET /api/users/referees` - Browse referees

### Jobs
- `GET /api/jobs` - List jobs (with filters)
- `GET /api/jobs/:id` - Job details
- `POST /api/jobs` - Create job (referee)
- `PUT /api/jobs/:id` - Update job
- `DELETE /api/jobs/:id` - Delete job

### Referrals
- `POST /api/referrals` - Request referral
- `GET /api/referrals` - List referrals
- `PUT /api/referrals/:id/accept` - Accept (referee)
- `PUT /api/referrals/:id/reject` - Reject (referee)
- `PUT /api/referrals/:id/cancel` - Cancel (candidate)

### Notifications
- `GET /api/notifications` - List notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read

## Project Structure

```
server/
├── src/
│   ├── index.js           # Entry point
│   ├── config/
│   │   ├── supabase.js    # Database client
│   │   └── constants.js   # App constants
│   ├── middleware/
│   │   ├── auth.js        # JWT auth
│   │   ├── tierLimit.js   # Tier restrictions
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── jobs.js
│   │   ├── referrals.js
│   │   └── notifications.js
│   └── services/
│       ├── authService.js
│       ├── userService.js
│       ├── jobService.js
│       ├── referralService.js
│       └── notificationService.js
├── supabase_schema.sql    # Database schema
└── .env.example
```

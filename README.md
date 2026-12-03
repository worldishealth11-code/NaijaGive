# NaijaGive

NaijaGive is a Node.js and MongoDB charity fundraising API that connects NGOs, donors, and administrators. NGOs submit campaigns, administrators approve or reject them, and donors can make donations after a campaign becomes active.

## Table of contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Running the server](#running-the-server)
- [Authentication](#authentication)
- [User roles](#user-roles)
- [API overview](#api-overview)
- [Request examples](#request-examples)
- [Payment status](#payment-status)
- [Security](#security)
- [Frontend integration](#frontend-integration)
- [Deployment notes](#deployment-notes)
- [Troubleshooting](#troubleshooting)

## Features

- User registration and login
- Donor, NGO, and Admin roles
- JWT authentication and role-based authorization
- NGO campaign creation and management
- Admin campaign approval and rejection
- Public active-campaign listings
- Donor donation records
- Admin donation management and statistics
- Audit logs for administrative actions
- Multiple supported campaign currencies
- Request-rate limiting and request-size limits
- Helmet security headers and CORS configuration

## Technology stack

- Node.js
- Express
- MongoDB Atlas or MongoDB Community Server
- Mongoose
- JSON Web Tokens
- bcryptjs
- express-rate-limit
- Helmet
- CORS
- Paystack SDK integration in progress

## Project structure

```text
NaijaGive/
├── backend/
│   ├── server.js
│   └── src/
│       ├── app.js
│       ├── config/
│       │   └── db.js
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── scripts/
│       ├── services/
│       └── utils/
├── .env.example
├── .gitignore
├── package.json
└── package-lock.json
```

## Getting started

### Prerequisites

- Node.js 18 or newer
- npm
- MongoDB Atlas or a local MongoDB instance
- A frontend using React, Vue, Next.js, or another framework

### Installation

```powershell
git clone https://github.com/worldishealth11-code/NaijaGive.git
cd NaijaGive/backend/src/
npm install
```

Copy the example environment file:

```powershell
Copy-Item .env.example .env
```

Then update `.env` with real configuration values.

## Environment variables

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/naijagive
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_URL=http://localhost:5173
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
AUTH_RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX=10
```

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API server port. Defaults to `3000`. |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Secret used to sign and verify JWT tokens. |
| `FRONTEND_URL` | Yes | Comma-separated allowed frontend origins for CORS. |
| `RATE_LIMIT_WINDOW_MS` | No | Global rate-limit window in milliseconds. |
| `RATE_LIMIT_MAX` | No | Maximum global requests per window. |
| `AUTH_RATE_LIMIT_WINDOW_MS` | No | Authentication rate-limit window. |
| `AUTH_RATE_LIMIT_MAX` | No | Maximum authentication requests per window. |

Never commit `.env`, MongoDB credentials, JWT secrets, or Paystack secret keys.

## Running the server

Development mode:

```powershell
npm run dev
```

Production-style startup:

```powershell
npm start
```

The API will normally be available at:

```text
http://localhost:3000
```

Health check:

```text
GET http://localhost:3000/api/v1/health
```

Example response:

```json
{
  "success": true,
  "message": "NaijaGive API is running",
  "version": "1.0.0"
}
```

## Authentication

Protected routes require a Bearer JWT in the `Authorization` header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

Access tokens currently expire after **7 days**.

A successful login returns:

```json
{
  "success": true,
  "message": "Login successful",
  "token": "JWT_TOKEN",
  "user": {
    "id": "USER_ID",
    "name": "User Name",
    "email": "user@example.com",
    "role": "Donor"
  }
}
```

Recommended frontend storage:

- Store the token in memory or a secure cookie.
- Do not expose it in URLs.
- Clear it when the user logs out or it expires.
- For production, prefer HTTP-only secure cookies or short-lived access tokens with refresh tokens.

## User roles

| Role | Responsibilities |
|---|---|
| `Donor` | Browses campaigns and makes donations. |
| `Ngo` | Creates, views, updates, and deletes eligible campaigns. |
| `Admin` | Manages users and campaigns, approves campaigns, rejects campaigns, and views donation data. |

Existing campaign/NGO access can be promoted manually with:

```powershell
npm run make-admin
npm run make-ngo
```

Configure the emails inside `makeAdmin.js` or `makeNgo.js` before running these scripts.

## API overview

### Health

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/v1/health` | Public | API health status |
| GET | `/api/v1/about` | Public | API information |

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Register a user |
| POST | `/api/v1/auth/login` | Public | Login and receive a JWT |

### Profile

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/profile` | Authenticated | Get the current user's profile |

### Campaigns

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/v1/campaigns` | Public | List active campaigns |
| GET | `/api/v1/campaigns/:id` | Public | Get an active campaign |
| POST | `/api/v1/campaigns` | NGO | Create a campaign |
| GET | `/api/v1/campaigns/my-campaigns` | NGO | List campaigns created by the logged-in NGO |
| PATCH | `/api/v1/campaigns/:id` | NGO owner | Update a pending campaign |
| DELETE | `/api/v1/campaigns/:id` | NGO owner | Delete a campaign |
| PATCH | `/api/v1/campaigns/:id/status` | Admin | Approve or reject a campaign |

### Donations

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/donations` | Donor | Create a donation record |
| POST | `/api/v1/donations/initialize` | Donor | Initialize a payment |
| GET | `/api/v1/donations/my-donations` | Donor | View personal donations |
| GET | `/api/v1/donations` | Admin | List all donations |
| GET | `/api/v1/donations/stats` | Admin | View donation statistics |
| GET | `/api/v1/donations/reference/:reference` | Admin | Find a donation by reference |
| PATCH | `/api/v1/donations/:id/status` | Admin | Update donation status |
| DELETE | `/api/v1/donations/:id` | Admin | Delete a donation |

### Admin

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/admin/dashboard` | Admin | Admin dashboard |
| GET | `/api/admin/users` | Admin | List users |
| PATCH | `/api/admin/users/:id/role` | Admin | Change a user's role |
| DELETE | `/api/admin/users/:id` | Admin | Delete a user |
| GET | `/api/admin/campaigns` | Admin | List all campaigns |
| PATCH | `/api/admin/campaigns/:id/approve` | Admin | Approve a campaign |
| PATCH | `/api/admin/campaigns/:id/reject` | Admin | Reject a campaign |

## Request examples

### Register

```http
POST /api/v1/auth/register
Content-Type: application/json
```

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "role": "Ngo"
}
```

Valid roles:

```text
Donor
Ngo
Admin
```

If `role` is omitted, the API defaults to `Donor`.

### Login

```http
POST /api/v1/auth/login
Content-Type: application/json
```

```json
{
  "email": "jane@example.com",
  "password": "password123"
}
```

### Create a campaign

```http
POST /api/v1/campaigns
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
```

```json
{
  "title": "School Supply Fund",
  "description": "Provide notebooks, bags, uniforms, and learning materials for children.",
  "targetAmount": 500000,
  "targetCurrency": "NGN"
}
```

Supported currencies include:

```text
NGN, USD, EUR, GBP, GHS, KES, ZAR, XOF
```

New campaigns begin with the `pending` status and require administrator approval.

### Create a donation record

```http
POST /api/v1/donations
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
```

```json
{
  "campaignId": "CAMPAIGN_MONGODB_ID",
  "amount": 5000
}
```

## Campaign lifecycle

```text
Ngo creates campaign
        ↓
      pending
     ↙      ↘
active     rejected
    ↓
completed
```

- NGO-created campaigns start as `pending`.
- An Admin can approve or reject a pending campaign.
- Only active campaigns appear in public listings.
- Donors can donate only to active campaigns.
- A campaign can be updated or deleted by its NGO owner while pending.

## Payment status

Paystack-related code currently exists in the backend, but live or test payment processing requires:

- A Paystack account
- A Paystack test secret key
- A callback URL
- A verified Paystack webhook configuration
- Server verification of Paystack events

Do not add a Paystack secret key to frontend code or commit it to Git.

Recommended future environment variables:

```env
PAYSTACK_SECRET_KEY=sk_test_replace_me
PAYSTACK_PUBLIC_KEY=pk_test_replace_me
PAYSTACK_CALLBACK_URL=http://localhost:3000/api/v1/donations/paystack/callback
```

## Security

The backend includes:

- bcrypt password hashing
- JWT authentication
- Role authorization middleware
- Helmet security headers
- CORS origin restrictions
- Global request-rate limiting
- Separate authentication rate limiting
- JSON body and URL-encoded body size limits

Additional production requirements:

- Use environment-specific JWT secrets.
- Use MongoDB network restrictions and least-privilege database users.
- Never allow public self-registration as Admin in a production system.
- Verify all Paystack webhook signatures server-side.
- Use HTTPS for the frontend and backend.
- Use short-lived access tokens and refresh-token rotation for highly sensitive deployments.
- Add centralized validation and request logging.

## Frontend integration

Set the frontend API base URL:

```text
Local API: http://localhost:3000/api/v1
```

Example JavaScript configuration:

```javascript
const API_BASE_URL = "http://localhost:3000/api/v1";

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("naijagive_token");

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}
```

Example login call:

```javascript
const result = await apiRequest("/auth/login", {
  method: "POST",
  body: JSON.stringify({
    email: "jane@example.com",
    password: "password123"
  })
});

localStorage.setItem("naijagive_token", result.token);
```

Local frontend default:

```text
http://localhost:5173
```

Add other frontend URLs as comma-separated origins:

```env
FRONTEND_URL=http://localhost:5173,https://your-frontend-domain.com
```

## Deployment notes

Before deployment:

1. Change `JWT_SECRET` to a strong random value.
2. Replace the MongoDB URI with a production database URI.
3. Set `FRONTEND_URL` to the production frontend domain.
4. Enable HTTPS.
5. Configure Paystack keys and webhook URLs after account verification.
6. Update CORS and CSP configuration for production domains.
7. Add logging and monitoring.
8. Use a process manager or platform-managed Node.js service.
9. Restrict MongoDB Atlas network access.
10. Test every role and campaign lifecycle in the production environment.

Do not ship `.env`, database passwords, API secrets, or generated credentials to frontend developers.

## Troubleshooting

### MongoDB connection fails

- Confirm `MONGODB_URI` is correct.
- Check MongoDB Atlas IP/network access settings.
- Confirm the database username and password are URL-encoded if they contain special characters.
- Confirm the database cluster is running.

### CORS error

- Add the frontend origin exactly to `FRONTEND_URL`.
- Restart the backend after changing `.env`.
- For local Vite, the default origin is `http://localhost:5173`.

### `403` permission error

- Confirm the JWT belongs to the correct user.
- Confirm the user has the required role.
- The campaign must belong to the logged-in NGO for owner operations.

### `401` token error

- Confirm the token is included as `Bearer <token>`.
- Confirm the token has not expired.
- Check that `JWT_SECRET` matches the server environment that generated the token.

### Payment initialization fails

- Paystack integration is waiting for valid account credentials and configuration.
- Confirm `PAYSTACK_SECRET_KEY` exists before enabling live initialization.
- Never place the secret key in frontend JavaScript.

## License

ISC

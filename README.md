# PayVault — Digital Wallet & Payment REST API

A production-ready backend API simulating a digital wallet system with peer-to-peer transfers, OTP verification, and JWT authentication.

🔗 **Live API:** https://payvault-api-r02m.onrender.com  
📄 **Swagger Docs:** https://payvault-api-r02m.onrender.com/api-docs  
🖥️ **Frontend (React UI):** https://github.com/Mitesh4123/payvault-ui · https://payvault-ui.vercel.app

---

## Features

- **JWT Authentication** — Access token + refresh token flow with bcrypt password hashing
- **Wallet Management** — Auto-created wallet on registration, real-time balance tracking
- **Deposits & Withdrawals** — With full transaction history, pagination, and filters
- **Atomic P2P Transfers** — MongoDB sessions ensure no partial transfers on failure
- **OTP Verification** — Required for transfers above ₹1000 threshold
- **Rate Limiting** — Brute force protection on auth and general routes
- **Swagger UI** — Fully documented and interactively testable API
- **Consistent Error Handling** — Uniform JSON responses across all endpoints

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js |
| Framework | Express.js |
| Database | MongoDB Atlas (Mongoose) |
| Authentication | JWT (jsonwebtoken + bcryptjs) |
| Validation | express-validator |
| Documentation | Swagger UI (swagger-jsdoc) |
| Deployment | Render |

---

## API Endpoints

### Auth
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register user + auto-create wallet | ❌ |
| POST | `/api/auth/login` | Login and get tokens | ❌ |
| POST | `/api/auth/refresh` | Refresh access token | ❌ |

### Wallet
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/wallet/balance` | Get wallet balance | ✅ |
| GET | `/api/wallet/transactions` | Transaction history with filters & pagination | ✅ |

### Transactions
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/transactions/deposit` | Deposit funds | ✅ |
| POST | `/api/transactions/withdraw` | Withdraw funds | ✅ |
| POST | `/api/transactions/transfer` | P2P transfer (OTP required above ₹1000) | ✅ |
| POST | `/api/transactions/transfer/request-otp` | Request OTP for large transfer | ✅ |

### OTP
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/otp/send` | Send OTP | ✅ |
| POST | `/api/otp/verify` | Verify OTP | ✅ |

---

## Architecture

```
src/
├── config/
│   ├── db.js              # MongoDB connection
│   └── swagger.js         # Swagger/OpenAPI setup
├── models/
│   ├── User.js            # User schema
│   ├── Wallet.js          # Wallet schema
│   ├── Transaction.js     # Transaction schema (indexed)
│   └── OTP.js             # OTP schema (TTL index)
├── controllers/           # Route handlers
├── services/
│   ├── wallet.service.js  # Atomic transfer logic
│   └── otp.service.js     # OTP generation & verification
├── middleware/
│   ├── auth.middleware.js # JWT verification
│   ├── validate.middleware.js
│   ├── rateLimiter.js
│   └── errorHandler.js
├── routes/
├── utils/
│   ├── generateToken.js   # JWT helpers
│   └── apiResponse.js     # Consistent response format
├── app.js
└── server.js
```

---

## Key Design Decisions

**Atomic Transfers** — P2P transfers use MongoDB sessions. Both the debit and credit records are written in a single transaction — if either fails, both are rolled back. No partial transfers possible.

**Password Security** — `passwordHash` field has `select: false` on the User model, ensuring it is never accidentally returned in API responses.

**OTP TTL Index** — Expired OTPs are automatically deleted by MongoDB using a TTL index, keeping the collection clean without a cron job.

**Consistent Responses** — Every endpoint returns `{ success, message, data }` making the API predictable and easy to integrate.

---

## Getting Started

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (free tier works)

### Installation

```bash
# Clone the repo
git clone https://github.com/Mitesh4123/payvault.git
cd payvault

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Fill in your MONGO_URI and JWT secrets in .env

# Start development server
npm run dev
```

### Environment Variables

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_ROUNDS=12
OTP_EXPIRY_MINUTES=5
TRANSFER_OTP_THRESHOLD=1000
```

---

## Testing the API

Import the Postman collection from `/postman/PayVault.postman_collection.json` or use the live Swagger UI at https://payvault-api-r02m.onrender.com/api-docs.

**Quick test flow:**
1. `POST /api/auth/register` — create account
2. Copy `accessToken` from response
3. `POST /api/transactions/deposit` with Bearer token — add funds
4. `POST /api/transactions/transfer` — send to another user

---

## Author

**Mitesh Thummar**  
B.Tech Information Technology — St. Vincent Pallotti College of Engineering, Nagpur  
[GitHub](https://github.com/Mitesh4123) · [LinkedIn](https://linkedin.com/in/miteshthummar)

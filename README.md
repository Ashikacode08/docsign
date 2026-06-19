# DocSign — Document Signature App

A full-stack MERN document signing app with PDF upload, signature collection, and audit trails.

## Project Structure

```
docsign/
├── server/          # Node.js + Express + MongoDB backend
│   ├── models/      # Mongoose schemas (User, Document, Signature, AuditLog)
│   ├── routes/      # API routes (auth, docs, signatures, audit)
│   ├── middleware/  # JWT auth + audit logging
│   └── server.js   # Entry point
└── client/          # React + Vite + Tailwind frontend
    └── src/
        ├── pages/   # Login, Register, Dashboard, SignPage
        ├── hooks/   # useAuth context
        └── utils/   # Axios API client
```

## Setup

### 1. Backend

```bash
cd server
cp .env.example .env   # Fill in your values
npm install
npm run dev
```

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

### 3. Environment Variables (server/.env)

| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Random secret string for JWT signing |
| `FRONTEND_URL` | e.g. `http://localhost:5173` |
| `SMTP_*` | Optional — email config for signing links |

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| POST | `/api/docs/upload` | Upload PDF |
| GET | `/api/docs` | List user's docs |
| GET | `/api/docs/:id` | Get single doc |
| DELETE | `/api/docs/:id` | Delete doc |
| POST | `/api/signatures` | Save signature field |
| GET | `/api/signatures/:id` | Get signatures for doc |
| POST | `/api/signatures/finalize` | Embed signatures into PDF |
| POST | `/api/signatures/send-link` | Email signing link to signer |
| PATCH | `/api/signatures/:sigId/respond` | Signer accepts/rejects |
| GET | `/api/audit/:docId` | Audit trail for a document |

## Deployment

- **Frontend**: Vercel or Netlify (set `VITE_API_URL` if not proxying)
- **Backend**: Render or Railway
- **Database**: MongoDB Atlas

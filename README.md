# Skill-Fit — Full-stack service & part-time work marketplace

React + Vite frontend, Node.js + Express API, MongoDB + Mongoose, JWT authentication and Socket.IO notifications.

## Requirements
- Node.js 20+ and npm
- MongoDB running locally OR a MongoDB Atlas connection string

## Setup (VS Code terminal)
1. Extract this ZIP and open the `skill-fit-fullstack` folder in VS Code.
2. Create `server/.env` by copying `server/.env.example` and fill in `MONGODB_URI` and a long random `JWT_SECRET`.
3. Run:

```bash
npm install
npm run install:all
npm run dev
```

Frontend: http://localhost:5173  
Backend health: http://localhost:5000/api/health

If PowerShell blocks npm scripts, use the VS Code terminal with Command Prompt, or run `npm.cmd` instead of `npm`.

## MongoDB
Create a free MongoDB Atlas cluster, create a database user, allow your development IP in Network Access, and copy the Node.js connection string into `MONGODB_URI`. The database and collections are created automatically on the first successful write. No demo users, jobs, or transactions are seeded.

For local MongoDB, use `mongodb://127.0.0.1:27017/skillfit`.

## Accounts
- Register as **Customer** to post service/job requests and manage applications.
- Register as **Service Provider** to add skills, see matching approved posts and apply.
- There is intentionally no Admin role or admin dashboard.

## Marketplace workflow
1. Customer creates a post under one of the seven categories.
2. Provider sees posts only when their selected skills match the post category or required skills.
3. Provider applies; the customer reviews applications and accepts one.
4. Customer/provider update progress through agreed workflow; provider submits completion and customer confirms it.
5. Customer can review the provider after completion.

## Payments and commission — important
The app records transaction/commission information only when a payment is explicitly recorded. It does **not** pretend to collect or transfer real money. A live payment flow requires a merchant account and API credentials from a supported Bangladesh payment gateway (for example, SSLCommerz or a bank/MFS merchant provider), plus webhook verification, refund/dispute handling and payout arrangements. Configure those credentials and implement/enable the provider-specific adapter before accepting real payments. The commission percentage is configurable with `PLATFORM_COMMISSION_PERCENT` and `CUSTOMER_FEE_PERCENT`; confirm legal, tax and gateway requirements before launch.

## Real-time behavior
Socket.IO sends live in-app notifications to connected users. MongoDB stores users, jobs, applications, notifications, reviews and transaction records. Real-time notifications require the app to remain connected; stored notifications are available after reconnecting.

## Production checklist
- Use HTTPS and a strong unique JWT secret.
- Configure MongoDB Atlas IP/network access and backups.
- Configure CORS `CLIENT_URL` to your deployed frontend origin.
- Add rate limiting, email verification, password reset, file storage (Cloudinary/S3), gateway webhooks and moderation/report handling before public launch.
- Never commit `.env` or expose gateway secrets in the frontend.

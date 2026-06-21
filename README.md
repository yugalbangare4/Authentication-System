# 🔐 Secure Auth Service

A production-ready, full-stack authentication system inspired by Supabase/Firebase Auth. Built with security and developer experience in mind.

## ✨ Features
- **Stateless Sessions**: JWT-based access and refresh token rotation.
- **Robust Security**: Bcrypt password hashing, rate-limiting, and brute-force protection.
- **Email Verification**: 6-digit OTP email verification via Nodemailer.
- **Smart Password Reset**: Anti-enumeration forgot-password flows.
- **Modern UI**: Clean React frontend with a 6-box OTP input component.

## 🛠️ Tech Stack
- **Backend**: Node.js, Express, TypeScript, Prisma ORM, SQLite.
- **Frontend**: React, Vite, TypeScript.

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)

### Installation
1. Clone the repo: `git clone https://github.com/yourusername/auth-system.git`
2. Install Backend dependencies: `cd Backend && npm install`
3. Install Frontend dependencies: `cd frontend && npm install`

### Environment Variables
Create a `.env` file in the `/Backend` directory based on the `.env.example` file.

### Running the App
1. Generate Prisma Client: `cd Backend && npx prisma generate && npx prisma db push`
2. Start Backend: `npm run dev`
3. Start Frontend: `cd ../frontend && npm run dev`

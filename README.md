# NestJS Auth & Permission Service

Backend assignment built using NestJS, TypeScript, Prisma ORM, and PostgreSQL. It covers full user authentication (JWT, 2FA, Session Management, Google OAuth2), role/permission authorization, and Account Management (Suspension & Deletion).

---

## Tech Stack

- **Framework**: NestJS (TypeScript)
- **Database**: PostgreSQL (Neon DB)
- **ORM**: Prisma ORM
- **Authentication**: Passport.js, JWT, bcrypt, otplib

---

## Features

### Authentication & Account Management
- **Register & Login**: Password hashing with `bcrypt` and JWT authentication.
- **Access & Refresh Tokens**: Short-lived access tokens (15m) and long-lived refresh tokens (7d).
- **Session Management**: Multi-device login tracking (IP, User-Agent, hashed refresh tokens).
- **Session Revocation**: Single device logout and all-device logout support.
- **Two-Factor Authentication (2FA)**: TOTP setup with Google Authenticator QR code.
- **Forgot & Reset Password**: Token-based password reset with auto-session logout.
- **Email Verification**: Account activation using verification tokens.
- **Google OAuth2**: Social login via Google.
- **Account Management**: Account deletion (soft delete), account suspension/reactivation, and role delegation.

### Authorisation & Access Control
- **Role-Based Access Control (RBAC)**: `@Roles()` decorator and `RolesGuard` (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `EMPLOYEE`, `CUSTOMER`).
- **Permission-Based Access Control (PBAC)**: Feature-level permissions via `PermissionsGuard`.
- **Resource Ownership Check**: `OwnershipGuard` ensuring customers can only access their own records.
- **Account Suspension & Deletion**: Account status checks on login/guards and soft deletion (`deletedAt`).

---

## Project Structure

```text
src/
├── auth/
│   ├── dto/
│   ├── strategies/      # JWT and Google strategies
│   ├── auth.controller.ts
│   ├── auth.module.ts
│   └── auth.service.ts
├── common/
│   ├── decorators/      # @CurrentUser, @Roles, @RequirePermissions, @CheckOwnership
│   └── guards/          # JwtAuthGuard, RolesGuard, PermissionsGuard, OwnershipGuard
├── users/
├── records/             # Resource ownership example module
├── prisma/
├── app.module.ts
└── main.ts
```

---

## Environment Variables (`.env`)

Create a `.env` file in the root directory:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/auth_db?schema=public"

JWT_ACCESS_SECRET="your_jwt_access_secret"
JWT_ACCESS_EXPIRATION="15m"

JWT_REFRESH_SECRET="your_jwt_refresh_secret"
JWT_REFRESH_EXPIRATION="7d"

GOOGLE_CLIENT_ID="your_google_client_id"
GOOGLE_CLIENT_SECRET="your_google_client_secret"
GOOGLE_CALLBACK_URL="http://localhost:3000/auth/google/callback"
```

---

## Setup & Running Locally

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Push Database Schema**:
   ```bash
   npx prisma db push
   npx prisma generate
   ```

3. **Start Development Server**:
   ```bash
   npm run start:dev
   ```

Server will run on `http://localhost:3000`.

---

## API Routes Summary

### Auth (`/auth`)
- `POST /auth/register` - User registration
- `POST /auth/login` - User login (returns access & refresh tokens)
- `POST /auth/login/2fa` - 2FA passcode login step
- `POST /auth/refresh` - Get new access token using refresh token
- `GET /auth/me` - Get profile (Protected)
- `POST /auth/logout` - Logout current device
- `POST /auth/logout-all` - Logout all active sessions
- `GET /auth/sessions` - View active device sessions
- `POST /auth/2fa/generate` - Generate 2FA secret & QR code
- `POST /auth/2fa/enable` - Confirm passcode & enable 2FA
- `POST /auth/forgot-password` - Request password reset token
- `POST /auth/reset-password` - Reset password with token
- `POST /auth/send-verification` - Request email verification token
- `POST /auth/verify-email` - Confirm email verification token
- `GET /auth/google` - Initiate Google OAuth login

### Users (`/users`)
- `GET /users/me` - Get profile and permissions
- `DELETE /users/me` - Self soft account deletion
- `GET /users` - List all users (Admin only)
- `PATCH /users/:id/roles` - Update user roles (Admin only)
- `PATCH /users/:id/status` - Suspend/reactivate account (Admin only)

### Records (`/records`)
- `POST /records` - Create customer record
- `GET /records/:id` - Fetch record (Enforces ownership check)

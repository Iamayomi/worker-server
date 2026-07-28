# Authentication Module

## Overview

Single authentication system supporting all three account types (Talent, Client, Partner). One email equals one user account. Each user belongs to exactly one account type.

## Registration

### Account Types

| Account Type | Pages | Experience |
|---|---|---|
| Talent | 2 Pages | Personal info → Professional info |
| Client | 2 Pages | Contact info → Company info |
| Partner | 1 Page | All info on single page |

### Talent Registration

**Page 1 — Personal Information**

Collects identity and authentication data.

Fields:
- First name
- Last name
- Email address
- Password
- Country
- Phone number (optional)

After submission:
- User account created
- Empty talent profile created
- Registration marked as In Progress
- User proceeds to page 2

**Page 2 — Professional Information**

Collects career-related information.

Fields:
- Professional title
- Years of experience
- Skills
- Preferred employment type
- Preferred work arrangement (Remote, Hybrid, On-site)
- Resume (optional)
- Portfolio (optional)
- LinkedIn profile (optional)

After submission:
- Talent profile updated
- Registration marked as completed
- Authentication tokens generated
- Verification email sent
- User automatically logged in
- Redirected to Talent Dashboard

### Client Registration

**Page 1 — Contact Information**

Collects information about the account owner.

Fields:
- First name
- Last name
- Email address
- Password
- Phone number
- Country

After submission:
- User account created
- Empty client profile created
- Registration marked as In Progress

**Page 2 — Company Information**

Collects company details.

Fields:
- Company name
- Industry
- Company size
- Website
- Company description
- Company logo (optional)

After completion:
- Client profile updated
- Registration marked as completed
- Authentication tokens generated
- Verification email sent
- User automatically logged in
- Redirected to Client Dashboard

### Partner Registration

Single page collecting all information at once.

Fields:
- Organization name
- Partner type
- Website
- Country
- Contact person's first name
- Contact person's last name
- Email
- Password
- Phone number

After submission:
- User account created
- Partner profile created
- Registration marked as completed
- Authentication tokens generated
- Verification email sent
- User automatically logged in
- Redirected to Partner Dashboard

## Login

When a user logs in, the system:

1. Validates the email and password
2. Confirms the account is active
3. Generates a new access token
4. Generates a refresh token
5. Returns the user's basic information, account type, role, and authentication tokens
6. Redirects the user to the appropriate dashboard based on their account type

## Automatic Login

Once registration is successfully completed, the platform automatically signs the user in. There is no need for the user to manually log in immediately after creating an account. This creates a smoother onboarding experience and reduces friction.

## Email Verification

Email verification happens after registration, not before.

Immediately after the account is created:
- The user receives a verification email
- The user is already signed in
- The user can access their dashboard

However, certain sensitive features remain locked until the email address is verified.

### Talent

Can:
- Complete profile
- Browse jobs
- Save jobs

Cannot:
- Apply for jobs
- Message employers

### Client

Can:
- Access dashboard
- Edit company profile
- Browse talent

Cannot:
- Publish jobs
- Contact candidates
- Purchase premium services

### Partner

Can:
- Access dashboard
- Edit organization profile

Cannot:
- Publish partnership opportunities
- Access restricted partner features

After the user clicks the verification link, the account becomes fully active and all features are unlocked.

## Password Recovery

If a user forgets their password:

1. They enter their email address
2. The platform sends a secure password reset email
3. The user opens the reset link
4. The user creates a new password
5. The old password becomes invalid
6. The user signs in using the new password

## Features

- Login
- Register
- Logout
- Refresh Token
- Email Verification
- Forgot Password
- Reset Password
- Two-Factor Authentication
- OAuth (Google, LinkedIn, Microsoft)

## Dashboard Routing

After authentication, users are directed to different dashboards:

- Talent → Talent Dashboard
- Client → Client Dashboard
- Partner → Partner Dashboard

The dashboard is determined by the account type, not the user's role.

## Authorization

Every protected request follows the same process:

1. The user sends an authenticated request
2. The system validates the authentication token
3. The system identifies the user
4. The system checks the account status
5. The system checks the user's role
6. The requested action is either permitted or denied

This ensures that users only access resources they are authorized to use.

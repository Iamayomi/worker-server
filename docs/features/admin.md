# Admin Panel

## Overview

The Admin Panel provides platform administrators with tools to manage users, content, verification, payments, and ensure trust and safety.

## User Management

- View all users
- Search and filter users
- View user details
- Suspend users
- Activate users
- Block users
- Delete users
- View user activity logs

## Job Management

- Review job postings
- Approve or reject jobs
- Feature jobs
- Remove jobs
- View job analytics

## Company Management

- View all companies
- Review verification requests
- Verify or reject companies
- View company details
- Manage company listings

## Partner Management

- View all partners
- Review partner applications
- Approve or reject partners
- View partner activity
- Manage partnership agreements

## Application Management

- View all applications
- Monitor application flow
- Resolve disputes
- Track hiring metrics

## Reports

- User growth reports
- Revenue reports
- Hiring activity reports
- Platform health metrics
- Custom report generation

## Payment Management

- View all transactions
- Process refunds
- Manage subscriptions
- View revenue analytics
- Handle payment disputes

## Subscription Management

- View all subscriptions
- Manage plan changes
- Handle cancellations
- View subscription analytics

## Verification Management

- Review verification requests
- Approve or reject verifications
- View verification documents
- Manage verification tiers
- Track verification metrics

## Trust & Safety

### Report Users

- Users can report other users
- Reports are reviewed by admins
- Actions taken: warning, suspension, ban

### Block Users

- Block specific users from contacting you
- Blocked users cannot see your profile
- Admin can unblock users

### Fraud Detection

- Automated fraud detection
- Suspicious activity alerts
- Account behavior analysis
- IP and device tracking

### Duplicate Account Detection

- Identify duplicate accounts
- Merge duplicate profiles
- Prevent account proliferation
- Maintain data integrity

### Content Moderation

- Review reported content
- Remove inappropriate content
- Enforce content guidelines
- Monitor messaging for abuse

### Audit Logs

- Track all admin actions
- User activity logs
- System change logs
- Security event logs
- Export for compliance

## API Endpoints

```
GET    /admin/users
GET    /admin/users/:id
PATCH  /admin/users/:id/status
DELETE /admin/users/:id

GET    /admin/jobs
GET    /admin/jobs/:id
PATCH  /admin/jobs/:id/status

GET    /admin/companies
GET    /admin/companies/:id
PATCH  /admin/companies/:id/verification

GET    /admin/partners
GET    /admin/partners/:id
PATCH  /admin/partners/:id/status

GET    /admin/applications
GET    /admin/reports
POST   /admin/reports/:id/action

GET    /admin/payments
POST   /admin/payments/:id/refund

GET    /admin/subscriptions

GET    /admin/verifications
PATCH  /admin/verifications/:id

GET    /admin/audit-logs
GET    /admin/analytics
GET    /admin/analytics/dashboard
```

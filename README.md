# Exomaerc

Exomaerc uses three independent TypeScript applications. Run the commands below from each application's directory in separate terminals. Use Node.js 24 and MySQL, with a dedicated local database.

| App | Local address | Stack |
| --- | --- | --- |
| `api/` | http://127.0.0.1:8000/graphql | Express 5, Apollo Server 5, Prisma 7, MySQL, CASL |
| `admin/` | http://127.0.0.1:3001 | Next.js, React, Tailwind, Apollo Client, Redux Toolkit |
| `frontend/` | http://127.0.0.1:3000 | Next.js, React, Tailwind, Apollo Client, Redux Toolkit |

Copy `api/.env.example` to `api/.env` and the Next.js examples to `.env.local` in each application. Set both database configurations to the same database and use independent random JWT secrets for each token type. Keep the example ports aligned if you change them.

In `api/`:

```sh
npm ci
npm run db:deploy
npm run build
npm run seed
npm run dev
```

Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` to bootstrap a staff account on a fresh database. Seeding an existing account preserves its password. With no email, the seed only sets up roles and permissions. The customer verification migration keeps existing records and starts them unverified until the customer account flow is implemented.

In `admin/` and `frontend/`:

```sh
npm ci
npm run build
npm run dev
```

Both Next.js apps use the App Router and a same-origin GraphQL route. New API features follow the existing schema, resolver, service and mapping structure. The storefront starts with a public home route and separate customer session cookies. Customer sign-up, verification and password recovery are Phase 2 work.

To smoke test the admin, sign in with the seeded account, open Roles, reload, and sign out. A logged-out user should not be able to query roles. Check that the storefront opens and that its GraphQL proxy can reach the API without sending admin session cookies.

## Phase 1 staff management

After switching to `phase-1`, run `npm run db:deploy` from `api/` and restart the API and admin app. The migration adds an audit table and makes admin email addresses unique. Existing databases with duplicate admin emails or addresses longer than 254 characters need those records resolved before applying the migration.

Sign in as a Super Admin and open **Admins**. Create a test admin with a password of at least 12 characters, assign a role, then edit and deactivate the account. An inactive account cannot sign in or use its current session. Reactivate the account to allow sign-in again.

The `list-admins`, `add-admins`, and `edit-admins` permissions control staff access. A Super Admin manages role definitions and assignments. Staff account creation, updates, activation and deactivation are recorded in `admin_activity_logs`.

## Phase 2 staff customer management

On `phase-2`, run `npm run db:deploy` and `npm run seed` from `api/`, then restart the API and admin app. Existing databases need unique customer emails of at most 254 characters before applying the migration.

Open **Customers** as a Super Admin, or assign the relevant customer permissions from **Roles**. Add a customer, then open their Edit page to manage named addresses. The first address is the default. Making another address the default switches the existing flag. Deleting the default promotes the newest remaining address.

### Storefront customer accounts

Open **My Account** at http://127.0.0.1:3000/account. The storefront supports sign-up, email verification, sign-in, password reset, profile editing, and a self-service address book. Staff-created customers start unverified and can use **Resend verification** with their email.

For local testing, stop the API and storefront, run `npm ci` in each, and run `npm run db:deploy` in `api/`. Set the following values in `api/.env` before restarting:

```dotenv
NODE_ENV=development
FRONTEND_URL=http://127.0.0.1:3000
CUSTOMER_MAIL_OUTBOX=./customer-mail-outbox
```

Open the newest message in `api/customer-mail-outbox/` to find the verification or reset link. Use the email address in the message to identify the right account. The outbox is for local development only. For real email delivery, configure `CUSTOMER_SMTP_HOST`, `CUSTOMER_SMTP_PORT`, `CUSTOMER_SMTP_SECURE`, `CUSTOMER_SMTP_USER`, `CUSTOMER_SMTP_PASSWORD`, and `CUSTOMER_SMTP_FROM`. Set `FRONTEND_URL` to the public storefront origin and use `NODE_ENV=production` for secure cookies.

Verification links expire after 24 hours. Password reset links expire after 30 minutes. Both are single-use. Password resets invalidate previous customer sessions. Customer and admin sign-ins use separate cookies and signing secrets.

Guest account linking needs guest checkout records. When checkout is added, link records only after proving ownership of the guest order and verifying the matching customer email.

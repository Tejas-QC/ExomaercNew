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

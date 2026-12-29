
<div align="center">

<img src="https://raw.githubusercontent.com/SamRepository25/CodeForge/main/public/codeforge-logo.webp" alt="CodeForgeDev logo" width="112" />

# CODEFORGEDEV

### Forge Ideas into Reality.

**A personal developer portfolio · Cybersecurity · Systems · Engineering**

[![Website](https://img.shields.io/badge/LIVE_WEBSITE-0B1510?style=for-the-badge&logo=vercel&logoColor=9BE28F)](https://codeforgedev.vercel.app)
[![Repository](https://img.shields.io/badge/GITHUB_REPOSITORY-0B1510?style=for-the-badge&logo=github&logoColor=9BE28F)](https://github.com/SamRepository25/CodeForge)
[![Releases](https://img.shields.io/badge/RELEASES-0B1510?style=for-the-badge&logo=git&logoColor=9BE28F)](https://github.com/SamRepository25/CodeForge/releases)

[Overview](#overview) · [Features](#features) · [Technology Stack](#technology-stack) · [Getting Started](#getting-started) · [Security](#security)

</div>

---

CodeForgeDev is a personal developer portfolio and technical knowledge platform built to present projects, share technical writing, and document a hands-on journey through software development, cybersecurity, and systems.

---

## ◈ Overview

CodeForgeDev brings a developer portfolio, project showcase, technical blog, and private administration area together in one full-stack application.

The platform is designed around practical engineering: building useful software, documenting what is learned, and treating security, accessibility, and maintainability as part of the development process.

## ◈ Features

### ▸ Public website
- Responsive portfolio and personal profile pages.
- Project showcase with project details and external resources.
- Technical blog with article pages, categories, tags, and search.
- Markdown-based article content with GitHub Flavored Markdown support.
- Contact form with server-side processing and optional email notifications.
- Search-engine foundations, including metadata, sitemap, and robots configuration.
- Consistent visual design across desktop and mobile layouts.

### ▸ Administration
- Protected administration area backed by Supabase Authentication.
- Multi-factor authentication support.
- Administrative tools for managing blog content and reviewing contact messages.
- Account and session-related controls.
- Dashboard data refresh with loading and feedback states.

### ▸ Security and reliability
- Supabase-backed authentication and PostgreSQL data storage.
- Database Row Level Security (RLS) for access control.
- Server-side handling for privileged operations and sensitive credentials.
- Contact-form spam protection using Cloudflare Turnstile.
- Optional Resend notifications for contact-form submissions.
- Custom error, offline, and maintenance experiences.

> Features and integrations may depend on the production environment configuration. See [Environment variables](#environment-variables).

---

## ◈ Technology Stack

| Area | Technologies |
|---|---|
| Application | React 19, TypeScript |
| Build and development | Vite 8, TanStack Start, TanStack Router |
| Styling and UI | Tailwind CSS 4, Radix UI, shadcn/ui patterns |
| Interaction and motion | Framer Motion, Embla Carousel |
| Data and state | TanStack Query |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Content rendering | React Markdown, remark-gfm |
| Forms | React Hook Form |
| Email notifications | Resend |
| Bot protection | Cloudflare Turnstile |
| Analytics | Vercel Analytics |
| Hosting | Vercel |

---

## ◈ Architecture

At a high level, CodeForgeDev separates the public website from protected administrative functionality. Supabase provides authentication and database services, while trusted server-side code handles operations that must not run with public browser credentials.

```text
                    ┌─────────────────┐
                    │   CODEFORGEDEV  │
                    └─────────────────┘
                         CodeForgeDev
                            |
             +--------------+--------------+
             |                             |
        Public Website               Admin Area
             |                             |
    +--------+--------+             Authentication
    |        |        |                    |
 Portfolio  Projects  Blog             Admin Tools
    |        |        |                    |
    +--------+--------+--------------------+
                            |
                     Server-side Logic
                            |
                    Supabase Services
                     |            |
                 Supabase Auth  PostgreSQL
                            |
                         Vercel
```

---

## ◈ Getting Started

### ▸ Prerequisites

- Node.js (use a current supported LTS release).
- npm.
- A Supabase project for local application data and authentication.

### 1. Clone the repository

```bash
git clone https://github.com/SamRepository25/CodeForge.git
cd CodeForge
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and provide the values for your environment.

```bash
# Windows Command Prompt
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

Do not commit your real `.env` file. Keep server-only credentials out of browser-accessible variables.

### 4. Start the development server

```bash
npm run dev
```

Vite will print the local development URL in the terminal.

---

## ◈ Environment Variables

The repository includes [`.env.example`](./.env.example) as the reference for the current configuration.

| Variable | Purpose |
|---|---|
| `SUPABASE_PROJECT_ID` | Supabase project identifier |
| `SUPABASE_URL` | Server-side Supabase project URL |
| `VITE_SUPABASE_URL` | Supabase URL used by the Vite application |
| `SUPABASE_PUBLISHABLE_KEY` | Public/publishable Supabase API key |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key exposed to the Vite application |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only privileged Supabase credential |
| `RESEND_API_KEY` | Optional contact-form email notification integration |
| `CONTACT_NOTIFY_EMAIL` | Recipient for contact-form notifications |
| `CONTACT_FROM_EMAIL` | Sender address for Resend notifications |
| `TURNSTILE_SECRET_KEY` | Server-side Cloudflare Turnstile verification |
| `TURNSTILE_HOSTNAMES` | Allowed production hostnames for Turnstile verification |
| `VITE_TURNSTILE_SITE_KEY` | Public Turnstile site key used by the frontend |
| `CONTACT_IP_HASH_SALT` | Salt used for contact-form rate-limit IP hashing |
| `LOGIN_IP_HASH_SALT` | Server-only salt used for login lockout IP hashing |

Some integrations are optional, but production behavior may depend on their configuration. Check the comments in `.env.example` before deploying.

**Never expose `SUPABASE_SERVICE_ROLE_KEY`, Resend secrets, Turnstile secrets, or private salts through `VITE_` variables or client-side code.**

---

## ◈ Development Commands

| Command | Description |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run build:dev` | Create a development-mode build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript type checker |
| `npm run format` | Format files with Prettier |

---

## ◈ Database and Migrations

Supabase configuration and database migrations are maintained in the `supabase/` directory.

- Review existing migrations before making schema changes.
- Apply database changes deliberately and test them in a non-production environment first.
- Preserve and verify Row Level Security policies when changing tables or access patterns.
- Never use a service-role credential in browser code.

Refer to the repository's migration documentation, [`MIGRATION.md`](./MIGRATION.md), for project-specific migration guidance.

---

## ◈ Deployment

CodeForgeDev is hosted on **Vercel** and connected to its GitHub repository.

**Production:** https://codeforgedev.vercel.app

Before deploying changes:
1. Run the relevant lint, typecheck, and production build checks.
2. Confirm required environment variables are configured in the target environment.
3. Review authentication, authorization, and database-policy changes carefully.
4. Test important public and administrative flows in the deployment preview.
5. Verify the production deployment after release.

---

## ◈ Security

Security is part of the platform's development and maintenance process.

- Keep secrets in environment configuration, never in source control.
- Do not expose the Supabase service-role key to the browser.
- Enforce authorization at trusted server and database boundaries; hiding UI controls is not access control.
- Use and review Row Level Security policies for protected data.
- Validate untrusted input and protect public forms against abuse.
- Test authentication, MFA, session handling, and privileged operations after relevant changes.
- Avoid logging credentials, tokens, or sensitive user data.

If you discover a security issue, please do not publish credentials or exploit details in a public issue. Contact the repository owner privately.

---

## ◈ Roadmap

CodeForgeDev is an actively maintained personal project. Future work may include:

- [ ] Continued accessibility and responsive-design improvements.
- [ ] More technical articles and detailed project case studies.
- [ ] Further improvements to the administration experience.
- [ ] Additional automated tests and release checks.
- [ ] Ongoing performance, reliability, and security hardening.

The roadmap is subject to change as the project evolves.

---

## ◈ Contributing and Feedback

CodeForgeDev is primarily a personal project, but constructive feedback and bug reports are welcome.

When opening an issue, include:
1. A clear description of the problem or suggestion.
2. Reproduction steps, where applicable.
3. Relevant screenshots or sanitized logs.

Never include passwords, access tokens, API keys, or other secrets in issues or pull requests.

---

## ◈ Releases

See the **[GitHub Releases](https://github.com/SamRepository25/CodeForge/releases)** page for published versions and release notes.

---

## ◈ License

CodeForgeDev is distributed under a **Proprietary License**. See [`LICENSE`](./LICENSE) for the applicable terms.

---

## ◈ Author

**B SIMAK AHMED**

Computer Science & Engineering student interested in cybersecurity, systems, cloud technologies, and software development.

- **Portfolio:** https://codeforgedev.vercel.app
- **GitHub:** https://github.com/SamRepository25

---

<div align="center">

---

**CODEFORGEDEV**  
<sub>Forge Ideas into Reality.</sub>

[Visit the website ↗](https://codeforgedev.vercel.app)

</div>

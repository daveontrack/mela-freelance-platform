# OG — One Identity, Every Community

A modern clone of the **OG ecosystem (ogf4m)** — a unified community platform bringing **Freelancing, Dropshipping, and Trading** together under one sovereign identity and handle.

The application is built with **Next.js 15, React 19, TypeScript, Tailwind CSS, Supabase, and Clerk**, with a dual-mode architecture that allows the entire application to run locally without external credentials.

## 🌐 Published Website

**Live Demo:** https://ogf4m-eth.web.app/

The project is deployed and publicly available for demonstration.

---

## ✨ Features

* 🔐 Authentication with Clerk
* 👤 Sovereign user identity and `@handle`
* 🏠 Personalized dashboard
* 💼 Freelancing marketplace
* 🧙 Freelancing wizard
* 📦 Gigs and marketplace management
* 💰 Invoices with ETB support
* 💬 Direct messaging
* 🌐 Community rooms
* 📝 Community posts and comments
* ❤️ Post interactions and likes
* 👥 Followers and following
* 📈 Trading community with waitlist
* ⚙️ Profile and account settings
* 🛡️ Admin functionality
* 🖼️ Profile/avatar upload
* 🏆 `mela` reputation score
* 📱 Responsive modern interface
* 🎨 Custom OG visual design system
* 📴 Fully functional local/demo mode without credentials

---

## 🚀 Running Locally

Clone the repository and install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

The project can run immediately in **local demo mode** without configuring Supabase or Clerk.

---

## 🧪 Demo Mode

The application automatically falls back to a local adapter when the required production environment variables are not configured.

Demo mode uses:

* `localStorage`
* Seeded demo users
* Seeded gigs
* Seeded communities
* Seeded room posts
* Local application state

This allows the complete interface to be explored without external services.

### Demo Flow

1. Start the application.
2. Open `http://localhost:3000`.
3. Use the available demo/sign-in flow.
4. Select a `@handle`.
5. Enter the dashboard.
6. Explore the different ecosystem areas.

Available areas include:

* Dashboard
* Explore
* Freelancing
* Marketplace
* Wizard
* My Gigs
* Invoices
* Communities
* Rooms
* Chat
* Profile
* Settings
* Trading

To reset demo data, clear the site's data from your browser's DevTools.

---

# 🧰 Tech Stack & Architecture

## Core Framework

| Layer         | Technology                                           |
| ------------- | ---------------------------------------------------- |
| Framework     | **Next.js 15** — App Router, React Server Components |
| UI Library    | **React 19**                                         |
| Language      | **TypeScript 5.7**                                   |
| Type Checking | **TypeScript strict mode / `tsc --noEmit`**          |

## Styling & Animation

* **Tailwind CSS 3.4**
* Custom **gold / cream / ink / abyss** design palette
* Display, sans, and mono typography
* Custom fade-in and fade-up animations
* **Framer Motion** — page and component transitions
* **lucide-react** — icons
* **tailwind-merge** + **clsx** — conditional class composition

## Data & Backend

* **Supabase**

  * PostgreSQL database
  * Database infrastructure
  * Supabase client
* **@supabase/supabase-js**
* Dual Supabase client architecture:

  * Anon client for client-side operations
  * Service-role client for server/admin operations
* SQL schema located at:

```text
supabase/schema.sql
```

### Dual-Mode Data Adapter

The application uses a data adapter architecture located in:

```text
lib/adapters/
```

It supports two implementations:

```text
SupabaseAdapter
LocalAdapter
```

The application automatically selects the appropriate adapter based on environment configuration.

### Production

When Supabase credentials are available:

```text
Application
    ↓
SupabaseAdapter
    ↓
Supabase PostgreSQL
```

### Local / Demo

When Supabase credentials are unavailable:

```text
Application
    ↓
LocalAdapter
    ↓
localStorage + demo seed data
```

No code changes are required to switch between the two modes.

---

# 🔐 Authentication

Authentication is handled through **Clerk**.

Main packages:

```text
@clerk/nextjs
@clerk/themes
```

Clerk protects authenticated application areas through middleware.

Protected functionality includes:

* Dashboard
* Explore
* Profile
* Chat
* Freelancing
* Admin
* Other authenticated application routes

The application also degrades gracefully into local/demo mode when Clerk is not configured.

---

# 🔌 API & Application Services

Next.js API routes provide backend functionality for areas including:

* Community posts
* Community feeds
* Gigs
* Marketplace
* Invoices
* Messages
* Followers
* Trading waitlists
* User administration
* Profile/avatar operations

Server-side functionality is implemented using the Next.js App Router and API routes.

---

# 🏗️ Architecture

The application follows a credential-optional architecture.

```text
                    ┌─────────────────────┐
                    │      Next.js 15     │
                    │     App Router      │
                    └──────────┬──────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
              ▼                ▼                ▼
          React 19        Clerk Auth       API Routes
          UI / RSC        (optional)       Server Logic
              │                │                │
              └────────────────┼────────────────┘
                               ▼
                     ┌─────────────────────┐
                     │    Data Adapter     │
                     │ lib/adapters/index  │
                     └──────────┬──────────┘
                                │
                    ┌───────────┴───────────┐
                    │                       │
                    ▼                       ▼
             SupabaseAdapter          LocalAdapter
                    │                       │
                    ▼                       ▼
              PostgreSQL               localStorage
              + Supabase                 + Demo Seeds
```

This architecture allows the same application to operate as both:

* A fully local development/demo application
* A production application connected to Supabase and Clerk

---

# 📁 Project Structure

```text
app/
  page.tsx                     landing / boot screen
  auth/handler|callback/       authentication return routes
  onboarding/username/         first-handle picker
  dashboard/                   main command dashboard
  explore/                     ecosystem hub picker

  freelancing/
    hub/
    marketplace/
    wizard/
    gigs/
    my-gigs/
    invoices/

  trading/                     waitlist-gated trading hub

  community/[slug]/            community rooms
                               posts + comments

  chat/                         direct messages

  profile/                     user profile
  settings/                    account settings
  admin/                       administration

  api/
    profile/avatar             avatar upload
    admin/delete-user          user deletion
    ...                         other API routes

components/
  layout/
    logo
    headers
    boot screen
    warp portal
    effects
    sphere

  ui/
    button
    input
    card
    avatar
    modal
    tabs
    dropdown
    toast
    spinner

  freelancing/
    gig cards

hooks/
  use-ecosystem.ts
    useFreelancing
    useMessaging
    useCommunities
    useRoomFeed

lib/
  adapters/
    index.ts
    supabase.ts
    local adapter

  supabase-admin.ts
  utils.ts

services/
  thin async service layer over adapters

providers/
  AuthProvider

types/
  domain models
  hub seeds
  community seeds

supabase/
  schema.sql
```

---

# 🏆 `mela` Score System

The OG ecosystem uses a sovereign reputation score called **`mela`**.

The base score starts at:

```text
50
```

Additional score:

```text
+20  per community joined
+5   per follower
```

The score is calculated using:

```text
computeScore
```

located in:

```text
lib/utils.ts
```

---

# 💼 Freelancing

The freelancing ecosystem provides functionality for:

* Marketplace discovery
* Gig creation
* Gig management
* Freelancing wizard
* My gigs
* Invoices
* ETB currency support
* Tax calculations
* Discount calculations
* Client-side print/PDF functionality

---

# 🌐 Communities

Community functionality includes:

* Community hubs
* Rooms
* Posts
* Comments
* Likes
* Community feeds
* Followers

Community posts and comments are supported by both the local and Supabase adapters.

---

# 💬 Messaging

The platform includes direct messaging functionality for communication between users.

Messaging routes and services are implemented through the Next.js application layer.

---

# 📈 Trading

The Trading ecosystem is currently **waitlist-gated**.

Users see a:

> Coming soon

experience while the trading community is being prepared.

This mirrors the intended OG ecosystem experience.

---

# 🗄️ Supabase Production Setup

To run the application with Supabase:

### 1. Create a Supabase project

Create a PostgreSQL-backed project in Supabase.

### 2. Run the database schema

Open the Supabase SQL Editor and run:

```text
supabase/schema.sql
```

### 3. Configure environment variables

Create a `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Add any additional environment variables required by the deployment configuration.

### 4. Configure Clerk

Create/configure your Clerk application and provide the publishable key.

### 5. Build the application

```bash
npm run build
```

### 6. Start production

```bash
npm run start
```

---

# 🛠️ Development Scripts

```bash
npm run dev
```

Starts the development server.

```bash
npm run build
```

Creates a production build.

```bash
npm run start
```

Starts the production server.

```bash
npm run typecheck
```

Runs TypeScript validation.

Equivalent underlying check:

```bash
tsc --noEmit
```

---

# 📌 Notable Architecture Decisions

### Credential-Optional Development

The application does not require external credentials for local development.

### Adapter-Based Data Layer

Data access is abstracted behind a common adapter interface, allowing the application to switch between:

* Local storage
* Supabase PostgreSQL

without changing application-level functionality.

### Server / Client Separation

The application uses:

* React Server Components
* Client Components
* Next.js API routes
* Server-only Supabase service-role operations

### Production-Ready Authentication

Clerk provides authentication and middleware-based route protection while local/demo mode allows the application to remain usable without authentication infrastructure.

---

# 🌍 Live Deployment

The current published version is available at:

**https://ogf4m-eth.web.app/**

---

# 📚 Project Purpose

This project was developed as a technical implementation and demonstration of a modern community ecosystem platform inspired by the OG/ogf4m product concept.

It demonstrates:

* Modern Next.js architecture
* React Server Components
* TypeScript
* Authentication
* PostgreSQL/Supabase integration
* Adapter-based architecture
* Local-first development
* Marketplace functionality
* Community functionality
* Messaging
* Invoicing
* Responsive UI design
* Modern animations and interactions

---

# ⚠️ Disclaimer

This project is a clone/implementation created for **educational, development, and demonstration purposes**. It is not affiliated with or officially endorsed by the original OG/ogf4m product.

---

# 📄 License

See the repository license for usage and distribution terms.

# Travel Agency Platform

A full-stack Next.js application for managing a travel agency with CMS, CRM, and WhatsApp automation.

## Project Structure

```
travel-agency-platform/
├── public/              # Static assets
├── prisma/              # Database schema and migrations
└── src/
    ├── app/            # Next.js App Router
    │   ├── (public)/   # Public website routes
    │   ├── (auth)/     # Authentication routes
    │   ├── (admin)/    # Admin panel routes (CMS, CRM)
    │   └── api/        # API routes
    ├── components/      # React components
    ├── lib/            # Utilities and configurations
    ├── hooks/          # Custom React hooks
    ├── services/       # Business logic services
    └── types/          # TypeScript types
```

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env.local
```

3. Set up database:
```bash
npx prisma generate
npx prisma db push
```

4. Run development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL with Prisma ORM
- **Authentication:** NextAuth.js
- **WhatsApp:** Meta WhatsApp Business API

## Features

- 🌐 Public website with packages and blog
- 📝 CMS for content management
- 👥 CRM for lead management
- 📱 WhatsApp automation with drip sequences
- 🔐 Role-based access control (Admin/Staff)
- 📊 Analytics integration (Google Analytics 4)
- 🎨 Responsive design with Tailwind CSS

## Project Documentation

See the `/docs` folder for detailed documentation:
- `requirements.md` - Functional requirements
- `folder_structure.md` - Project structure
- `ui_plan.md` - UI component specifications

## License

Private project for Hustlify Digital

# Folder Structure - Next.js Full Stack

```
travel-agency-platform/
│
├── public/
│   ├── images/
│   └── fonts/
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
└── src/
    ├── app/
    │   ├── (public)/
    │   │   ├── page.tsx
    │   │   ├── packages/
    │   │   ├── blog/
    │   │   ├── about/
    │   │   └── contact/
    │   ├── (auth)/
    │   │   ├── login/
    │   │   ├── forgot-password/
    │   │   └── reset-password/
    │   ├── (admin)/
    │   │   ├── cms/
    │   │   ├── crm/
    │   │   ├── sequences/
    │   │   └── users/
    │   └── api/
    │       ├── auth/
    │       ├── leads/
    │       ├── packages/
    │       ├── blog/
    │       ├── whatsapp/
    │       ├── sequences/
    │       ├── users/
    │       └── webhooks/
    │
    ├── components/
    │   ├── common/
    │   ├── layout/
    │   ├── public/
    │   ├── cms/
    │   ├── crm/
    │   └── auth/
    │
    ├── lib/
    │   ├── prisma.ts
    │   ├── auth.ts
    │   ├── whatsapp.ts
    │   └── utils.ts
    │
    ├── hooks/
    │   ├── useAuth.ts
    │   ├── useLeads.ts
    │   └── usePackages.ts
    │
    ├── services/
    │   ├── leadService.ts
    │   ├── packageService.ts
    │   ├── whatsappService.ts
    │   └── sequenceService.ts
    │
    ├── types/
    │   ├── user.ts
    │   ├── lead.ts
    │   ├── package.ts
    │   └── sequence.ts
    │
    └── middleware.ts
```

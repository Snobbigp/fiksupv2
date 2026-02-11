# AGENTS.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

Fiksup is a repair services marketplace connecting customers with local repair shops. The platform supports multiple user roles (customer, repair_shop, account_manager, admin) with role-based access control and subscription-based features for shops.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS, shadcn-ui (Radix primitives)
- **Backend**: Supabase (PostgreSQL, Auth, Edge Functions)
- **State**: React Query (@tanstack/react-query), React Context
- **Forms**: react-hook-form with Zod validation
- **Payments**: Stripe integration

## Development Commands

```bash
npm install      # Install dependencies
npm run dev      # Start dev server (http://localhost:5173)
npm run build    # Build for production
npm run lint     # Lint code
npm run preview  # Preview production build
```

## Architecture

### Feature-Based Structure
The codebase uses a feature-based architecture for scalability:

```
src/
├── features/           # Domain-organized feature modules
│   ├── requests/       # Repair request management
│   │   ├── api/        # React Query hooks (useRepairRequests, mutations)
│   │   ├── components/ # RequestCard, RequestFilters, RequestActions
│   │   ├── hooks/      # useRequestFilters (filter/sort state)
│   │   └── types.ts    # RepairRequest types derived from Supabase
│   ├── shops/          # Shop management
│   │   ├── api/        # useCurrentShop, useShopInvoices, useShopCustomerRatings
│   │   └── types.ts    # RepairShop, ShopAnalytics types
│   └── invoices/       # Invoice management
│       └── types.ts    # JobInvoice, PaymentTransaction types
├── pages/              # Route components (compose features)
├── components/         # Shared UI components
│   └── ui/             # shadcn-ui primitives (do not modify)
├── contexts/           # AuthContext
├── hooks/              # Shared utility hooks
├── lib/                # Utilities (utils.ts, validations.ts, taxRates.ts)
└── integrations/       # Supabase client + auto-generated types
```

### React Query Patterns
All data fetching uses React Query for caching and automatic refetching:

```typescript
// Queries
import { useRepairRequests } from '@/features/requests';
const { data: requests, isLoading } = useRepairRequests(shopId);

// Mutations with cache invalidation
import { useAcceptRequest } from '@/features/requests';
const acceptMutation = useAcceptRequest();
await acceptMutation.mutateAsync({ requestId, shopId });
```

### User Roles
Defined in `src/integrations/supabase/types.ts` as `app_role` enum:
- `customer` - Submit repair requests, view invoices
- `repair_shop` - Dashboard, browse requests, create invoices, requires subscription
- `account_manager` - Onboard shops, manage accounts
- `admin` - Full platform access

### Route Protection
- `src/components/ProtectedRoute.tsx` - Route guard checking `requiredRoles`
- `src/components/PublicOnlyRoute.tsx` - Redirects authenticated users

### Supabase Edge Functions
Located in `supabase/functions/`. Written in Deno/TypeScript with CORS handling.

Key functions:
- `submit-request` - Create repair requests with email notifications
- `create-job-invoice` / `send-invoice-sms` - Invoice creation and delivery
- `create-checkout` / `stripe-webhook` - Stripe payment flow
- `check-subscription` - Verify shop subscription status

## Code Patterns

### Adding a New Feature
1. Create feature directory: `src/features/{feature-name}/`
2. Add types derived from Supabase: `types.ts`
3. Create React Query hooks: `api/use{Feature}.ts`
4. Extract reusable components: `components/`
5. Export from `index.ts`

### Type Derivation from Supabase
```typescript
import { Tables, TablesInsert } from '@/integrations/supabase/types';
export type RepairRequest = Tables<'repair_requests'>;
export type RepairRequestInsert = TablesInsert<'repair_requests'>;
```

### Form Validation
Uses Zod schemas from `src/lib/validations.ts`. Phone numbers must be 10 digits, ZIP codes in 5 or 9-digit format, states as 2-letter abbreviations.

## Environment Variables

Required in `.env`:
- `VITE_SUPABASE_URL` - Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` - Supabase anon key

Edge functions require secrets in Supabase dashboard (STRIPE_SECRET_KEY, RESEND_API_KEY, etc.)

## Platform Context

This project was bootstrapped with Lovable (lovable.dev). The `.lovable/plan.md` contains the current feature development plan.

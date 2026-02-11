
# Enhanced Payment Platform for Fiksup Merchants

## Overview

This plan expands the existing job invoice system to provide merchants with a comprehensive payment acceptance platform supporting all payment types (cards, ACH bank transfers, financing, and cash tracking) with a hybrid pricing model (subscription + reduced transaction fees).

## Current State Analysis

**What exists today:**
- Job invoices with card, cash, and financing payment methods
- Stripe integration for card payments via Checkout sessions
- Invoice creation, email notifications, and PDF downloads
- Shop subscription system (monthly/annual plans)

**What needs to be enhanced:**
- ACH/bank transfer support
- Payment tracking and reconciliation dashboard
- Financing integration with provider
- Transaction fee tracking for hybrid pricing model
- Payment status webhooks for real-time updates
- Enhanced payment analytics for merchants

---

## Implementation Plan

### Phase 1: Database Schema Updates

Add new tables and columns to support enhanced payment tracking:

**New table: `payment_transactions`**
- Track individual payment attempts and their status
- Store transaction fees for billing reconciliation
- Support multiple payment methods per invoice

**Modifications to `job_invoices`:**
- Add `ach_status` and `financing_status` columns
- Add `payment_completed_at` timestamp
- Add `transaction_fee_cents` for fee tracking

**New table: `shop_payment_settings`**
- Store each shop's payment method preferences
- ACH enabled flag, financing provider details
- Custom Stripe Connect account ID (future)

### Phase 2: Payment Method Enhancements

**ACH Bank Transfers:**
- Add ACH option to PaymentMethodSelector component
- Create backend function to generate ACH payment sessions via Stripe
- Lower transaction fees for ACH (typically 0.8% vs 2.9% for cards)

**Financing Integration:**
- Partner integration placeholder (Affirm, Klarna, or similar)
- Redirect flow for financing applications
- Status tracking and callback handling

**Cash Payment Tracking:**
- Add "Mark as Paid" functionality for shops
- Record cash payment date and notes
- Update invoice status automatically

### Phase 3: Stripe Webhook Integration

Create a new edge function `stripe-webhook` to handle:
- `checkout.session.completed` - Update payment_status to "paid"
- `payment_intent.succeeded` - Record successful payments
- `payment_intent.payment_failed` - Track failed attempts
- `charge.refunded` - Handle refunds

This enables real-time payment status updates without manual checking.

### Phase 4: Enhanced Invoice UI

**For Merchants (JobInvoice.tsx):**
- Add ACH bank transfer option
- Show estimated transaction fees per payment method
- Quick toggle for available payment methods

**For Customers (CustomerInvoiceView.tsx):**
- Display all available payment options
- ACH bank account entry form
- Financing application button
- Payment status indicator with real-time updates

### Phase 5: Payment Dashboard

Create a new merchant payment dashboard showing:
- Pending payments awaiting collection
- Recent successful payments
- Transaction fee summary
- Payment method breakdown analytics
- Export functionality for accounting

---

## Technical Details

### New Edge Functions

1. **`stripe-webhook`** - Webhook handler for payment events
2. **`create-ach-payment`** - Generate ACH payment session
3. **`mark-cash-paid`** - Record cash payments
4. **`get-payment-analytics`** - Aggregate payment data for dashboard

### Database Migration

```text
+------------------------+     +-------------------------+
|    job_invoices        |     |  payment_transactions   |
+------------------------+     +-------------------------+
| + ach_status           |     | id                      |
| + financing_status     |     | invoice_id (FK)         |
| + payment_completed_at |     | payment_method          |
| + transaction_fee_cents|     | amount_cents            |
+------------------------+     | fee_cents               |
                               | status                  |
                               | stripe_payment_intent_id|
                               | created_at              |
                               +-------------------------+

+-------------------------+
| shop_payment_settings   |
+-------------------------+
| shop_id (FK)            |
| ach_enabled             |
| financing_enabled       |
| preferred_method        |
| created_at              |
+-------------------------+
```

### Security Considerations

- Webhook signature verification for Stripe events
- RLS policies on new tables restricting access to shop owners
- Input validation on all payment-related endpoints
- No sensitive payment data stored (handled by Stripe)

### Files to Create/Modify

**New Files:**
- `supabase/functions/stripe-webhook/index.ts`
- `supabase/functions/create-ach-payment/index.ts`
- `supabase/functions/mark-cash-paid/index.ts`
- `src/pages/PaymentDashboard.tsx`
- `src/components/payment/PaymentMethodOptions.tsx`
- `src/components/payment/PaymentStatusBadge.tsx`

**Modified Files:**
- `src/components/PaymentMethodSelector.tsx` - Add ACH option
- `src/pages/JobInvoice.tsx` - Enhanced payment options
- `src/pages/CustomerInvoiceView.tsx` - Customer payment selection
- `supabase/functions/create-job-invoice/index.ts` - Support new methods
- `supabase/config.toml` - Register new functions

---

## Platform Fee Implementation

The platform charges a **flat 5% fee** on all invoices paid through the platform:

- **All payment methods**: 5% platform fee on total invoice amount
  - Cards: Customer pays Stripe's 2.9% + 30¢, shop pays 5% platform fee
  - ACH: Customer pays Stripe's 0.8%, shop pays 5% platform fee  
  - Cash: Shop pays 5% platform fee (no processing fees)
  - Financing: Shop pays 5% platform fee

Fee tracking is stored in `transaction_fee_cents` for billing reconciliation. The subscription ($29/month) provides access to the platform; the 5% fee is the revenue share for payment processing services.

---

## Summary

This enhancement transforms Fiksup from a simple invoicing tool into a full payment acceptance platform, giving merchants flexibility in how they collect payments while maintaining a sustainable hybrid revenue model.

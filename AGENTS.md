# Marketplace safety

- Validate subcategories against parents; share bilingual descriptions across admin/public views and preserve omitted edit metadata.
- Catalog fixtures use stable IDs, deduplicate ES/EN names, reject mismatched UPCs and preserve labels; hide malformed generated pet labels without retrying. Exclude alcohol/unconfirmed beverage prices. Public reads use ordered readCatalogPages pagination to avoid row caps.
- Rename existing product IDs with previous-name guards and sync fixtures; never replace rows or change commercial quantities, preventing duplicates and pricing changes.

- Cookie quotes and checkout share server-only catalog weights and pricing_settings tiers, validate subtotal/weight before writes, and charge exactly once; marketplace authorization stays separate.
- All cookie shopping surfaces read the shared product catalog with a Spanish display-name adapter; public bestseller output exposes only aggregate product order, never buyer records.
- Reel product associations require an exact available catalog flavor, shared by carousel and fullscreen; hide unmatched media without deleting records to prevent misleading purchases.
- Reservable-block calculations live in a pure validated rules module and must remain inactive until checkout, assignment, funding and historical-order isolation are verified, preventing partial rollout of financial rules.
- New orders persist a driver pricing model while historical orders keep their existing amounts; database assignment triggers serialize driver capacity checks across cookie routes and store stops.
- Hydrate cart/language after mount for SSR; reuse mounted StoreCartBar in drawers to preserve payment state.

- Persist the Stripe environment on marketplace orders and connected accounts; transfer and capture operations must validate that environment instead of deriving it from background execution, preventing sandbox/live crossovers.
- Stripe onboarding alone collects tax/bank details; local writes reject new sensitive data and preserve history.
- End-to-end tests require an authorized session; never bypass authentication or elevate real users to fabricate results.
- Public merchant reads use the security-invoker commercial view and column-restricted anonymous base-table grants; registration starts pending and connected-account fields are server-managed to prevent disclosure and self-approval.
- Affiliate withdrawal requests serialize per authenticated affiliate and lock eligible commission rows before calculating totals, preventing simultaneous requests from claiming the same balance twice.
- Referral rewards and wallet spending are atomic database operations scoped to persisted payment environment; capture grants rewards, while delivery creates cookie tip payout rows, preventing reservation bonuses and duplicate spending.
- New referral associations use profiles with immutable links; historical customer links are read only so checkout never writes customer or auth data.
- Referral withdrawals use authenticated server functions and manual admin settlement with a non-sensitive reference; recording payment does not initiate a transfer.
- Manual withdrawal destinations are validated with a shared client/server schema and SQL guard, inserted atomically with the reservation, and immutable afterward to prevent redirected payouts; SQL regression tests use disposable PostgreSQL, never production data.
- Order credit is capped before capture to preserve merchant/driver funds and minimum card capture; cancellation and downward adjustments return unused credit atomically and idempotently.
- Reservable-block driver payouts are split across captured order charges with deterministic keys; retries resume paid parts and never transfer a block twice.- Post-delivery tips are separate Stripe charges (saved card off-session, else embedded checkout) tracked in post_delivery_tips and paid to the driver via driver_payouts.post_tip_id with source_transaction; never add them to the original order charge, to avoid double charging.
- Delivery block stops reference exactly one store order or one cookie order; same-building orders must share a block and cookie orders in blocks never enter legacy cookie routes, so each delivery and tip is paid once.
- Hazorex's own supermarket is a regular approved business (slug `hazorex-supermercado`) reusing store checkout; supplier "where to buy" lives in admin/assigned-driver-only `store_product_sourcing`, so it never reaches public catalog reads.
- Picking/capture use pickedProductId for replacement sale mode and weight, preserving original price. Bill validated actual units or recorded weight, missing items zero; validate before writes and stop on save failure to prevent overcharging.
- Image credits/status follow the current photo; retain originals on background edits, clear credits on replacement.
- Payment fees use server-only cents shared by quotes/checkout/capture; nullable versions isolate history and payouts exclude fees.
- Public media requires catalog/reel references; owner/admin reads stay separate. Likes are private; counters aggregate.
- Supermarket browsing uses separate anonymous, store-scoped paginated reads with short-lived Query caching and visibility-based loading; restore selected cart products independently so other stores and checkout keep their existing behavior.

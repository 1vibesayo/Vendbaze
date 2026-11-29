-- Additional indexes for the Vendbaze Reports page.
-- Existing single-column indexes are retained.

CREATE INDEX IF NOT EXISTS idx_orders_store_created_at_reports
ON public.orders (store_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_order_items_store_order_reports
ON public.order_items (store_id, order_id);

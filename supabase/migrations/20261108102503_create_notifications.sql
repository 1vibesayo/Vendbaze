
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE,

  type TEXT NOT NULL DEFAULT 'system'
    CHECK (
      type IN (
        'order',
        'product',
        'store',
        'subscription',
        'system'
      )
    ),

  title TEXT NOT NULL
    CHECK (char_length(trim(title)) BETWEEN 1 AND 120),

  message TEXT NOT NULL
    CHECK (char_length(trim(message)) BETWEEN 1 AND 500),

  action_url TEXT,

  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,

  read_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Efficiently retrieve a merchant's newest notifications.
CREATE INDEX notifications_merchant_created_idx
ON public.notifications (merchant_id, created_at DESC);

-- Efficiently count and retrieve unread notifications.
CREATE INDEX notifications_merchant_unread_idx
ON public.notifications (merchant_id)
WHERE read_at IS NULL;

-- Enable Row Level Security.
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Merchants can only read their own notifications.
CREATE POLICY "Merchants can view their own notifications"
ON public.notifications
FOR SELECT
TO authenticated
USING (merchant_id = (SELECT auth.uid()));

-- Merchants can only mark their own notifications as read.
CREATE POLICY "Merchants can update their own notification read status"
ON public.notifications
FOR UPDATE
TO authenticated
USING (merchant_id = (SELECT auth.uid()))
WITH CHECK (merchant_id = (SELECT auth.uid()));

-- Authenticated users can read notifications and update only read_at.
GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;

-- Inserts and deletes are reserved for trusted server-side operations.
REVOKE INSERT, DELETE ON public.notifications FROM anon, authenticated;


CREATE OR REPLACE FUNCTION public.create_notification(
  notification_type TEXT,
  notification_title TEXT,
  notification_message TEXT,
  notification_action_url TEXT DEFAULT NULL,
  notification_metadata JSONB DEFAULT '{}'::JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_merchant_id UUID;
  new_notification_id UUID;
BEGIN
  current_merchant_id := auth.uid();

  IF current_merchant_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF notification_type NOT IN (
    'order',
    'product',
    'store',
    'subscription',
    'system'
  ) THEN
    RAISE EXCEPTION 'Invalid notification type.';
  END IF;

  IF char_length(trim(notification_title)) NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'Notification title must be between 1 and 120 characters.';
  END IF;

  IF char_length(trim(notification_message)) NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'Notification message must be between 1 and 500 characters.';
  END IF;

  IF notification_action_url IS NOT NULL
    AND (
      notification_action_url NOT LIKE '/%'
      OR notification_action_url LIKE '//%'
    )
  THEN
    RAISE EXCEPTION 'Invalid notification action URL.';
  END IF;

  INSERT INTO public.notifications (
    merchant_id,
    type,
    title,
    message,
    action_url,
    metadata
  )
  VALUES (
    current_merchant_id,
    notification_type,
    trim(notification_title),
    trim(notification_message),
    notification_action_url,
    COALESCE(notification_metadata, '{}'::JSONB)
  )
  RETURNING id INTO new_notification_id;

  RETURN new_notification_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_notification(
  TEXT, TEXT, TEXT, TEXT, JSONB
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.create_notification(
  TEXT, TEXT, TEXT, TEXT, JSONB
) TO authenticated;

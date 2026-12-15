-- User, property and booking IDs reference other services.
CREATE TABLE conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id text NOT NULL,
  booking_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz
);

CREATE TABLE conversation_participants (
  conversation_id uuid REFERENCES conversations ON DELETE CASCADE,
  user_id text,
  is_muted boolean NOT NULL DEFAULT false,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);
CREATE INDEX participant_conversations ON conversation_participants (user_id, conversation_id);

CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL,
  sender_id text NOT NULL,
  client_message_id uuid NOT NULL,
  content text,
  attachment_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  CHECK (deleted_at IS NOT NULL OR nullif(trim(content), '') IS NOT NULL
         OR nullif(trim(attachment_url), '') IS NOT NULL),
  FOREIGN KEY (conversation_id, sender_id) REFERENCES conversation_participants,
  UNIQUE (sender_id, client_message_id),
  UNIQUE (conversation_id, id)
);
CREATE INDEX message_history ON messages (conversation_id, created_at DESC, id DESC);

CREATE TABLE message_receipts (
  conversation_id uuid NOT NULL,
  message_id uuid NOT NULL,
  user_id text NOT NULL,
  delivered_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  PRIMARY KEY (message_id, user_id),
  FOREIGN KEY (conversation_id, message_id) REFERENCES messages (conversation_id, id) ON DELETE CASCADE,
  FOREIGN KEY (conversation_id, user_id) REFERENCES conversation_participants
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  event_id text NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  UNIQUE (user_id, event_id, type)
);
CREATE INDEX notification_history ON notifications (user_id, created_at DESC, id DESC);
CREATE INDEX unread_notifications ON notifications (user_id) WHERE read_at IS NULL;

CREATE TABLE notification_preferences (
  user_id text PRIMARY KEY,
  email_messages boolean NOT NULL DEFAULT true,
  email_bookings boolean NOT NULL DEFAULT true,
  email_promotions boolean NOT NULL DEFAULT false,
  in_app_messages boolean NOT NULL DEFAULT true,
  in_app_bookings boolean NOT NULL DEFAULT true
);

CREATE TABLE email_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL,
  recipient text NOT NULL,
  template text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sending', 'sent', 'failed')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  provider_message_id text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  UNIQUE (event_id, recipient, template)
);

CREATE TABLE processed_events (
  consumer text,
  event_id text,
  processed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (consumer, event_id)
);

CREATE TABLE outbox_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_error text
);
CREATE INDEX pending_events ON outbox_events (next_attempt_at, created_at) WHERE published_at IS NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON conversations, conversation_participants,
  messages, message_receipts, notifications, notification_preferences,
  email_deliveries, processed_events, outbox_events TO communication_user;

-- Exercise the service role without leaving test data behind.
BEGIN;
SET LOCAL ROLE communication_user;
DO $$
DECLARE
  chat uuid;
  sender text := gen_random_uuid()::text;
  client_id uuid := gen_random_uuid();
BEGIN
  IF has_schema_privilege('public', 'CREATE')
     OR has_table_privilege('schema_migrations', 'UPDATE') THEN
    RAISE EXCEPTION 'Unexpected migration privileges';
  END IF;

  INSERT INTO conversations (property_id) VALUES ('test') RETURNING id INTO chat;
  INSERT INTO conversation_participants (conversation_id, user_id) VALUES (chat, sender);
  INSERT INTO messages (conversation_id, sender_id, client_message_id, content)
    VALUES (chat, sender, client_id, 'hello');

  BEGIN
    INSERT INTO messages (conversation_id, sender_id, client_message_id, content)
      VALUES (chat, sender, client_id, 'retry');
    RAISE EXCEPTION 'Duplicate message accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO messages (conversation_id, sender_id, client_message_id, content)
      VALUES (chat, 'outsider', gen_random_uuid(), 'hello');
    RAISE EXCEPTION 'Nonparticipant accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END $$;
ROLLBACK;

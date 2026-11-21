-- Existing rows and collection preference are preserved. New installations start off.
INSERT INTO site_settings (key, value, updated_at)
VALUES ('visitor_analytics_collection', '{"enabled":false,"retentionDays":30}'::jsonb, now())
ON CONFLICT (key) DO NOTHING;
CREATE INDEX IF NOT EXISTS behavioral_events_created_idx ON behavioral_events (created_at);
CREATE INDEX IF NOT EXISTS behavioral_events_session_created_idx ON behavioral_events (session_id, created_at);
CREATE INDEX IF NOT EXISTS behavioral_events_visitor_created_idx ON behavioral_events ((payload->>'visitorId'), created_at) WHERE payload->>'v' = '2';

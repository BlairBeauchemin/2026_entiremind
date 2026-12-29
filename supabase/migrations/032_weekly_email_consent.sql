-- When this person joined through a form that told them about the weekly note.
-- NULL for everyone who joined before it was mentioned: they never asked for it.
ALTER TABLE leads ADD COLUMN IF NOT EXISTS weekly_email_consent_at TIMESTAMPTZ;

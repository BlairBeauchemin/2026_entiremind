-- Which ad or tagged link brought a lead or user here (src/lib/ad-source.ts):
-- UTM tags, platform, landing page and time. NULL when the visit wasn't tagged.
-- 030 is taken by 030_cron_health.sql on another branch.
ALTER TABLE leads ADD COLUMN IF NOT EXISTS ad_source JSONB;
ALTER TABLE users ADD COLUMN IF NOT EXISTS ad_source JSONB;

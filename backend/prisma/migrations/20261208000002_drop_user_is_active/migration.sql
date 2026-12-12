-- ============================================================================
-- Migration 04: Remove redundant users.is_active column & sync trigger (3NF/4NF)
-- ============================================================================

DROP TRIGGER IF EXISTS trg_sync_user_is_active ON "users";
DROP FUNCTION IF EXISTS fn_sync_user_is_active();

ALTER TABLE "users"
  DROP COLUMN IF EXISTS "is_active";

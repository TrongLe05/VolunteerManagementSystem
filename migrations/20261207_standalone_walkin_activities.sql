-- Migration: Cho phép hoạt động độc lập (không cần chiến dịch) & hoạt động không cần đăng ký trước
-- An toàn chạy lại nhiều lần (idempotent) trên PostgreSQL / Supabase

BEGIN;

-- 1. Thêm cột organization_id (tạm nullable để backfill từ campaigns)
ALTER TABLE activities
    ADD COLUMN IF NOT EXISTS organization_id UUID;

-- 2. Backfill organization_id từ bảng campaigns cho các hoạt động hiện có
UPDATE activities a
SET organization_id = c.organization_id
FROM campaigns c
WHERE a.campaign_id = c.id
  AND a.organization_id IS NULL;

-- Fallback nếu có bản ghi chưa có campaign_id: lấy từ organization của người tạo
UPDATE activities a
SET organization_id = u.organization_id
FROM users u
WHERE a.created_by = u.id
  AND a.organization_id IS NULL;

-- 3. Đặt NOT NULL và khóa ngoại cho organization_id
ALTER TABLE activities
    ALTER COLUMN organization_id SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_activities_organizations_organization_id'
    ) THEN
        ALTER TABLE activities
            ADD CONSTRAINT fk_activities_organizations_organization_id
            FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS ix_activities_organization_id ON activities (organization_id);

-- 4. Cho phép campaign_id NULL (hoạt động độc lập không thuộc chiến dịch)
ALTER TABLE activities
    ALTER COLUMN campaign_id DROP NOT NULL;

-- Đổi ON DELETE CASCADE -> ON DELETE SET NULL cho campaign_id
ALTER TABLE activities
    DROP CONSTRAINT IF EXISTS activities_campaign_id_fkey;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_activities_campaigns_campaign_id'
    ) THEN
        ALTER TABLE activities
            ADD CONSTRAINT fk_activities_campaigns_campaign_id
            FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE SET NULL;
    END IF;
END $$;

-- 5. Thêm cột requires_registration (mặc định TRUE cho các hoạt động cũ)
ALTER TABLE activities
    ADD COLUMN IF NOT EXISTS requires_registration BOOLEAN NOT NULL DEFAULT TRUE;

COMMIT;

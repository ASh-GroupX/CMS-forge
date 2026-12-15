-- Department ticket custom fields that read their choices from the CRM complaint lists:
-- CAR_MODEL uses the active service car models catalogue (same list as the complaint car picker),
-- ROOT_CAUSE uses the active complaint root causes (same list as the complaint root cause picker).
ALTER TYPE "CustomFieldType" ADD VALUE IF NOT EXISTS 'CAR_MODEL';
ALTER TYPE "CustomFieldType" ADD VALUE IF NOT EXISTS 'ROOT_CAUSE';

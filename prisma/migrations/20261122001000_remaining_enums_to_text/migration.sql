-- Convert leftover Postgres enums that still conflict with Prisma String fields.

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'inspections' AND column_name = 'status' AND udt_name = 'InspectionStatus'
  ) THEN
    ALTER TABLE "inspections" ALTER COLUMN "status" DROP DEFAULT;
    ALTER TABLE "inspections" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
  END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'inspections' AND column_name = 'type' AND udt_name = 'InspectionType'
  ) THEN
    ALTER TABLE "inspections" ALTER COLUMN "type" DROP DEFAULT;
    ALTER TABLE "inspections" ALTER COLUMN "type" TYPE TEXT USING "type"::text;
  END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'maintenance_requests' AND column_name = 'priority' AND udt_name = 'MaintenancePriority'
  ) THEN
    ALTER TABLE "maintenance_requests" ALTER COLUMN "priority" DROP DEFAULT;
    ALTER TABLE "maintenance_requests" ALTER COLUMN "priority" TYPE TEXT USING "priority"::text;
  END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'maintenance_requests' AND column_name = 'status' AND udt_name = 'MaintenanceStatus'
  ) THEN
    ALTER TABLE "maintenance_requests" ALTER COLUMN "status" DROP DEFAULT;
    ALTER TABLE "maintenance_requests" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
  END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'property_expenses' AND column_name = 'category' AND udt_name = 'ExpenseCategory'
  ) THEN
    ALTER TABLE "property_expenses" ALTER COLUMN "category" DROP DEFAULT;
    ALTER TABLE "property_expenses" ALTER COLUMN "category" TYPE TEXT USING "category"::text;
  END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'tenancy_notices' AND column_name = 'status' AND udt_name = 'NoticeStatus'
  ) THEN
    ALTER TABLE "tenancy_notices" ALTER COLUMN "status" DROP DEFAULT;
    ALTER TABLE "tenancy_notices" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
  END IF;
END $$;

DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'tenancy_notices' AND column_name = 'type' AND udt_name = 'NoticeType'
  ) THEN
    ALTER TABLE "tenancy_notices" ALTER COLUMN "type" DROP DEFAULT;
    ALTER TABLE "tenancy_notices" ALTER COLUMN "type" TYPE TEXT USING "type"::text;
  END IF;
END $$;

DROP TYPE IF EXISTS "InspectionStatus";
DROP TYPE IF EXISTS "InspectionType";
DROP TYPE IF EXISTS "MaintenancePriority";
DROP TYPE IF EXISTS "MaintenanceStatus";
DROP TYPE IF EXISTS "ExpenseCategory";
DROP TYPE IF EXISTS "NoticeStatus";
DROP TYPE IF EXISTS "NoticeType";

-- Prisma schema uses String, but production still had Postgres enums.
-- Convert the columns used by live routes so REJECTED / FINALIZED etc. load correctly.

ALTER TABLE "applications" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "applications" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "applications" ALTER COLUMN "status" SET DEFAULT 'DRAFT';

ALTER TABLE "leases" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "leases" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "leases" ALTER COLUMN "status" SET DEFAULT 'DRAFT';

ALTER TABLE "consents" ALTER COLUMN "type" DROP DEFAULT;
ALTER TABLE "consents" ALTER COLUMN "type" TYPE TEXT USING "type"::text;

ALTER TABLE "co_applicants" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "co_applicants" ALTER COLUMN "role" TYPE TEXT USING "role"::text;
ALTER TABLE "co_applicants" ALTER COLUMN "role" SET DEFAULT 'CO_TENANT';

ALTER TABLE "co_applicants" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "co_applicants" ALTER COLUMN "status" TYPE TEXT USING "status"::text;
ALTER TABLE "co_applicants" ALTER COLUMN "status" SET DEFAULT 'PENDING';

ALTER TABLE "annex_documents" ALTER COLUMN "type" TYPE TEXT USING "type"::text;

DROP TYPE IF EXISTS "ApplicationStatus";
DROP TYPE IF EXISTS "LeaseStatus";
DROP TYPE IF EXISTS "ConsentType";
DROP TYPE IF EXISTS "CoApplicantRole";
DROP TYPE IF EXISTS "CoApplicantStatus";
DROP TYPE IF EXISTS "AnnexDocumentType";

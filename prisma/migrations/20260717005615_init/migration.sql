-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "stripeCustomerId" TEXT,
    "plan" TEXT NOT NULL DEFAULT 'none',
    "status" TEXT NOT NULL DEFAULT 'active',
    "brandingName" TEXT,
    "brandingLogoUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "LoginToken" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "usedAt" DATETIME,
    CONSTRAINT "LoginToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReportRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "guestEmail" TEXT,
    "titleInput" TEXT NOT NULL,
    "descriptionInput" TEXT,
    "socCode" TEXT NOT NULL,
    "socTitle" TEXT NOT NULL,
    "socConfidence" REAL NOT NULL,
    "socConfirmedByUser" BOOLEAN NOT NULL DEFAULT false,
    "locationInput" TEXT NOT NULL,
    "areaType" TEXT NOT NULL,
    "areaCode" TEXT NOT NULL,
    "areaLabel" TEXT NOT NULL,
    "fallbackReason" TEXT,
    "level" TEXT NOT NULL,
    "employmentType" TEXT NOT NULL DEFAULT 'salaried',
    "remoteEligible" BOOLEAN NOT NULL DEFAULT false,
    "adjustmentsJson" TEXT,
    "clientLabel" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReportRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WageCell" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "socCode" TEXT NOT NULL,
    "areaType" TEXT NOT NULL,
    "areaCode" TEXT NOT NULL,
    "areaLabel" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "p10" REAL,
    "p25" REAL,
    "p50" REAL,
    "p75" REAL,
    "p90" REAL,
    "suppressed" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL DEFAULT 'fixture',
    "fetchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CrossCheck" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reportRequestId" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'careeronestop',
    "midpoint" REAL NOT NULL,
    "divergencePct" REAL NOT NULL,
    "flagged" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "CrossCheck_reportRequestId_fkey" FOREIGN KEY ("reportRequestId") REFERENCES "ReportRequest" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ComplianceRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "jurisdiction" TEXT NOT NULL,
    "jurisdictionName" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "effectiveDate" DATETIME NOT NULL,
    "requiresRange" BOOLEAN NOT NULL,
    "employerSizeThreshold" INTEGER,
    "thresholdNote" TEXT,
    "benefitsDisclosure" BOOLEAN NOT NULL,
    "benefitsNote" TEXT,
    "remoteReach" BOOLEAN NOT NULL,
    "goodFaithStandard" TEXT,
    "summaryMd" TEXT NOT NULL,
    "penaltiesMd" TEXT NOT NULL,
    "primarySourceUrl" TEXT NOT NULL,
    "unverifiedFields" TEXT NOT NULL DEFAULT '',
    "reviewedAt" DATETIME NOT NULL,
    "reviewDueAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reportRequestId" TEXT NOT NULL,
    "ruleVersionsJson" TEXT NOT NULL,
    "bandJson" TEXT NOT NULL,
    "methodologyVersion" TEXT NOT NULL DEFAULT '1.0',
    "watermark" TEXT NOT NULL DEFAULT 'fairrange',
    "brandingName" TEXT,
    "immutableHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Report_reportRequestId_fkey" FOREIGN KEY ("reportRequestId") REFERENCES "ReportRequest" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Purchase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reportId" TEXT NOT NULL,
    "stripePaymentId" TEXT,
    "amount" INTEGER NOT NULL,
    "guestEmail" TEXT,
    "redownloadExpiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Purchase_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "Report" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SocTitleMap" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "normalizedTitle" TEXT NOT NULL,
    "socCode" TEXT NOT NULL,
    "socTitle" TEXT NOT NULL,
    "confirmCount" INTEGER NOT NULL DEFAULT 1,
    "lastConfirmedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CheckerLead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "jurisdiction" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "LoginToken_token_key" ON "LoginToken"("token");

-- CreateIndex
CREATE UNIQUE INDEX "WageCell_socCode_areaType_areaCode_year_key" ON "WageCell"("socCode", "areaType", "areaCode", "year");

-- CreateIndex
CREATE UNIQUE INDEX "CrossCheck_reportRequestId_key" ON "CrossCheck"("reportRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "ComplianceRule_jurisdiction_version_key" ON "ComplianceRule"("jurisdiction", "version");

-- CreateIndex
CREATE UNIQUE INDEX "Report_reportRequestId_key" ON "Report"("reportRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "Purchase_reportId_key" ON "Purchase"("reportId");

-- CreateIndex
CREATE UNIQUE INDEX "SocTitleMap_normalizedTitle_key" ON "SocTitleMap"("normalizedTitle");

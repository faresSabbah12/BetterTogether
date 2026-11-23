using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BetterTogether.Api.Migrations
{
    /// <inheritdoc />
    public partial class InitiDatabase : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Earlier releases used EnsureCreated, which made these tables but
            // did not create EF's migration-history row. IF NOT EXISTS lets an
            // existing database be baselined without deleting its data, while
            // still creating the full schema for a brand-new installation.
            migrationBuilder.Sql(
                """
                CREATE TABLE IF NOT EXISTS "ContactMessages" (
                    "Id" TEXT NOT NULL CONSTRAINT "PK_ContactMessages" PRIMARY KEY,
                    "Name" TEXT NULL,
                    "Email" TEXT NOT NULL,
                    "Subject" TEXT NULL,
                    "Body" TEXT NOT NULL,
                    "CreatedAt" TEXT NOT NULL,
                    "Handled" INTEGER NOT NULL
                );
                """);

            migrationBuilder.Sql(
                """
                CREATE TABLE IF NOT EXISTS "Stories" (
                    "Id" TEXT NOT NULL CONSTRAINT "PK_Stories" PRIMARY KEY,
                    "DisplayName" TEXT NOT NULL,
                    "AgeRange" TEXT NULL,
                    "Title" TEXT NOT NULL,
                    "Body" TEXT NOT NULL,
                    "Consent" INTEGER NOT NULL,
                    "Status" TEXT NOT NULL,
                    "CreatedAt" TEXT NOT NULL,
                    "ReviewedAt" TEXT NULL,
                    "ModeratorNote" TEXT NULL,
                    "ReportCount" INTEGER NOT NULL
                );
                """);

            migrationBuilder.Sql(
                """
                CREATE TABLE IF NOT EXISTS "SymptomEntries" (
                    "Id" TEXT NOT NULL CONSTRAINT "PK_SymptomEntries" PRIMARY KEY,
                    "UserId" TEXT NOT NULL,
                    "Date" TEXT NOT NULL,
                    "Symptom" TEXT NOT NULL,
                    "CustomSymptom" TEXT NULL,
                    "Intensity" INTEGER NOT NULL,
                    "SleepImpact" TEXT NOT NULL,
                    "Notes" TEXT NOT NULL
                );
                """);

            migrationBuilder.Sql(
                """
                CREATE INDEX IF NOT EXISTS "IX_ContactMessages_CreatedAt"
                ON "ContactMessages" ("CreatedAt");
                """);

            migrationBuilder.Sql(
                """
                CREATE INDEX IF NOT EXISTS "IX_Stories_Status"
                ON "Stories" ("Status");
                """);

            migrationBuilder.Sql(
                """
                CREATE INDEX IF NOT EXISTS "IX_SymptomEntries_UserId"
                ON "SymptomEntries" ("UserId");
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ContactMessages");

            migrationBuilder.DropTable(
                name: "Stories");

            migrationBuilder.DropTable(
                name: "SymptomEntries");
        }
    }
}

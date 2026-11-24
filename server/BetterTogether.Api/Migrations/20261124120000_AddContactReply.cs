using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BetterTogether.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddContactReply : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "RepliedAt",
                table: "ContactMessages",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Reply",
                table: "ContactMessages",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SeenAt",
                table: "ContactMessages",
                type: "TEXT",
                nullable: true);

            // Requests answered before replies existed count as already seen.
            migrationBuilder.Sql("UPDATE ContactMessages SET SeenAt = CreatedAt WHERE Handled = 1;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "RepliedAt",
                table: "ContactMessages");

            migrationBuilder.DropColumn(
                name: "Reply",
                table: "ContactMessages");

            migrationBuilder.DropColumn(
                name: "SeenAt",
                table: "ContactMessages");
        }
    }
}

using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VolunteerManagerment.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddActivityApprovalAndCoordinators : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "approved_at",
                table: "activities",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "approved_by",
                table: "activities",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "rejection_reason",
                table: "activities",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "submitted_at",
                table: "activities",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "activity_coordinators",
                columns: table => new
                {
                    activity_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    assigned_by = table.Column<Guid>(type: "uuid", nullable: false),
                    assigned_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_activity_coordinators", x => new { x.activity_id, x.user_id });
                    table.ForeignKey(
                        name: "fk_activity_coordinators_activities_activity_id",
                        column: x => x.activity_id,
                        principalTable: "activities",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_activity_coordinators_users_assigned_by",
                        column: x => x.assigned_by,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "fk_activity_coordinators_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_activities_approved_by",
                table: "activities",
                column: "approved_by");

            migrationBuilder.CreateIndex(
                name: "idx_activity_coordinators_user_id",
                table: "activity_coordinators",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_activity_coordinators_assigned_by",
                table: "activity_coordinators",
                column: "assigned_by");

            migrationBuilder.AddForeignKey(
                name: "fk_activities_users_approved_by",
                table: "activities",
                column: "approved_by",
                principalTable: "users",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "fk_activities_users_approved_by",
                table: "activities");

            migrationBuilder.DropTable(
                name: "activity_coordinators");

            migrationBuilder.DropIndex(
                name: "ix_activities_approved_by",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "approved_at",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "approved_by",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "rejection_reason",
                table: "activities");

            migrationBuilder.DropColumn(
                name: "submitted_at",
                table: "activities");
        }
    }
}

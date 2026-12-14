using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace VolunteerManagerment.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class UpdateActivitiesStatusCheckConstraint : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                ALTER TABLE activities
                    DROP CONSTRAINT IF EXISTS activities_status_check;

                ALTER TABLE activities
                    ADD CONSTRAINT activities_status_check
                    CHECK (status IN (
                        'DRAFT',
                        'PENDING_APPROVAL',
                        'APPROVED',
                        'REJECTED',
                        'OPEN',
                        'ONGOING',
                        'COMPLETED',
                        'CANCELLED'
                    ));
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                ALTER TABLE activities
                    DROP CONSTRAINT IF EXISTS activities_status_check;

                ALTER TABLE activities
                    ADD CONSTRAINT activities_status_check
                    CHECK (status IN (
                        'DRAFT',
                        'OPEN',
                        'ONGOING',
                        'COMPLETED',
                        'CANCELLED'
                    ));
                """);
        }
    }
}

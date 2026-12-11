using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BusinessManagement.Infrastructure.Persistence.Migrations;

/// <summary>Business logo and signature images (own table), business phone and email for invoices, customer date of birth.</summary>
[DbContext(typeof(AppDbContext))]
[Migration("20261212000000_BusinessImagesContactAndCustomerDob")]
public partial class BusinessImagesContactAndCustomerDob : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(name: "Phone", table: "Businesses", type: "nvarchar(20)", maxLength: 20, nullable: true);
        migrationBuilder.AddColumn<string>(name: "Email", table: "Businesses", type: "nvarchar(200)", maxLength: 200, nullable: true);
        migrationBuilder.AddColumn<DateOnly>(name: "DateOfBirth", table: "Customers", type: "date", nullable: true);

        migrationBuilder.CreateTable(
            name: "BusinessImages",
            columns: table => new
            {
                BusinessId = table.Column<long>(type: "bigint", nullable: false),
                Kind = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                Content = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                ContentType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "datetime2(0)", nullable: false),
                UpdatedBy = table.Column<long>(type: "bigint", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_BusinessImages", x => new { x.BusinessId, x.Kind });
                table.ForeignKey(
                    name: "FK_BusinessImages_Businesses_BusinessId",
                    column: x => x.BusinessId,
                    principalTable: "Businesses",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "BusinessImages");
        migrationBuilder.DropColumn(name: "Phone", table: "Businesses");
        migrationBuilder.DropColumn(name: "Email", table: "Businesses");
        migrationBuilder.DropColumn(name: "DateOfBirth", table: "Customers");
    }
}

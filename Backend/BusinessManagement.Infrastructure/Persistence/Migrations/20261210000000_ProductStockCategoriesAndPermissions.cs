using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BusinessManagement.Infrastructure.Persistence.Migrations;

/// <summary>
/// Product stock tracking (nullable: existing products stay untracked), a global product-category list seeded from the
/// categories already typed on products, and two new member permissions: AddProducts and EditProducts (off by default).
/// </summary>
[DbContext(typeof(AppDbContext))]
[Migration("20261210000000_ProductStockCategoriesAndPermissions")]
public partial class ProductStockCategoriesAndPermissions : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<decimal>(
            name: "StockQuantity",
            table: "Products",
            type: "decimal(18,3)",
            precision: 18,
            scale: 3,
            nullable: true);

        migrationBuilder.AddCheckConstraint(
            name: "CK_Prod_Stock",
            table: "Products",
            sql: "[StockQuantity] IS NULL OR [StockQuantity] >= 0");

        migrationBuilder.AddColumn<bool>(
            name: "CanAddProducts",
            table: "BusinessPermissions",
            type: "bit",
            nullable: false,
            defaultValue: false);

        migrationBuilder.AddColumn<bool>(
            name: "CanEditProducts",
            table: "BusinessPermissions",
            type: "bit",
            nullable: false,
            defaultValue: false);

        migrationBuilder.CreateTable(
            name: "ProductCategories",
            columns: table => new
            {
                Id = table.Column<long>(type: "bigint", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Name = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "datetime2(0)", nullable: false),
                CreatedBy = table.Column<long>(type: "bigint", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ProductCategories", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "UX_ProdCat_Name",
            table: "ProductCategories",
            column: "Name",
            unique: true);

        // Keep every category already typed on a product, so the new dropdown shows them.
        migrationBuilder.Sql(@"
INSERT INTO dbo.ProductCategories (Name, CreatedAt, CreatedBy)
SELECT d.Name, SYSUTCDATETIME(), ISNULL((SELECT MIN(u.Id) FROM dbo.Users u), 0)
FROM (SELECT DISTINCT LTRIM(RTRIM(p.Category)) AS Name FROM dbo.Products p
      WHERE p.Category IS NOT NULL AND LTRIM(RTRIM(p.Category)) <> '') d;");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "ProductCategories");
        migrationBuilder.DropCheckConstraint(name: "CK_Prod_Stock", table: "Products");
        migrationBuilder.DropColumn(name: "StockQuantity", table: "Products");
        migrationBuilder.DropColumn(name: "CanAddProducts", table: "BusinessPermissions");
        migrationBuilder.DropColumn(name: "CanEditProducts", table: "BusinessPermissions");
    }
}

namespace Ecommerce.Api.Features.Products;

using Asp.Versioning;
using Carter;
using Ecommerce.Api.Common;
using Ecommerce.Api.Data;
using Ecommerce.Api.Models;
using Ecommerce.Api.Models.Enumerations;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;

public class ProductEndpoints : ICarterModule
{
    public void AddRoutes(IEndpointRouteBuilder app)
    {
        var group = app.NewVersionedApi()
            .MapGroup("/api/v{version:apiVersion}/products")
            .HasApiVersion(1.0)
            .WithTags("Products")
            .RequireAuthorization("Administrator");

        group.MapGet("/", async ([AsParameters] PaginationParams query, Guid? categoryId, Guid? provinceId, AppDbContext db) =>
        {
            var pageSize = Math.Clamp(query.PageSize, 1, 100);
            var page = Math.Max(query.Page, 1);
            IQueryable<Product> source = db.Products.AsNoTracking();
            if (categoryId.HasValue) source = source.Where(p => p.CategoryId == categoryId.Value);
            if (provinceId.HasValue)
                source = source.Where(product => product.AreasAvailable.Any(area =>
                    area.ProvinceId == provinceId.Value && area.IsAvailable));
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var t = query.Search.Trim().ToLower();
                source = source.Where(p => p.ProductName.ToLower().Contains(t));
            }
            var total = await source.CountAsync();
            var items = await source.OrderBy(p => p.ProductName).Skip((page - 1) * pageSize).Take(pageSize)
                .Select(p => new ProductResponse
                {
                    ProductId = p.ProductId, ProductName = p.ProductName,
                    ProductDescription = p.ProductDescription, CategoryId = p.CategoryId,
                    CategoryName = p.Category.CategoryName ?? string.Empty,
                    ProductImageUrl = p.ProductImageUrl, InStock = p.InStock,
                    DefaultPrice = p.UnitPrices.OrderBy(price => price.UnitOfMeasure.Uom)
                        .Select(price => new ProductPriceResponse(price.UnitPriceId, price.UomId, price.UnitOfMeasure.Uom, price.Price))
                        .FirstOrDefault()
                }).ToListAsync();
            return Results.Ok(new PaginatedResponse<ProductResponse>
            {
                Items = items, TotalCount = total, Page = page, PageSize = pageSize
            });
        }).AllowAnonymous();

        group.MapGet("/best-sellers", async ([AsParameters] PaginationParams query, Guid? categoryId, Guid? provinceId, AppDbContext db) =>
        {
            var pageSize = Math.Clamp(query.PageSize, 1, 100);
            var page = Math.Max(query.Page, 1);
            var sales = db.OrderDetails.AsNoTracking()
                .Where(detail => detail.Order.OrderStatus != OrderStatus.Cancelled)
                .GroupBy(detail => detail.ProductId)
                .Select(items => new { ProductId = items.Key, QuantitySold = items.Sum(detail => detail.Quantity) });
            var source =
                from product in db.Products.AsNoTracking()
                join sale in sales on product.ProductId equals sale.ProductId
                select new { Product = product, sale.QuantitySold };
            if (categoryId.HasValue) source = source.Where(item => item.Product.CategoryId == categoryId.Value);
            if (provinceId.HasValue)
                source = source.Where(item => item.Product.AreasAvailable.Any(area =>
                    area.ProvinceId == provinceId.Value && area.IsAvailable));
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var term = query.Search.Trim().ToLower();
                source = source.Where(item => item.Product.ProductName.ToLower().Contains(term));
            }

            var total = await source.CountAsync();
            var items = await source
                .OrderByDescending(item => item.QuantitySold)
                .ThenBy(item => item.Product.ProductName)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(item => new ProductResponse
                {
                    ProductId = item.Product.ProductId,
                    ProductName = item.Product.ProductName,
                    ProductDescription = item.Product.ProductDescription,
                    CategoryId = item.Product.CategoryId,
                    CategoryName = item.Product.Category.CategoryName ?? string.Empty,
                    ProductImageUrl = item.Product.ProductImageUrl,
                    InStock = item.Product.InStock,
                    DefaultPrice = item.Product.UnitPrices.OrderBy(price => price.UnitOfMeasure.Uom)
                        .Select(price => new ProductPriceResponse(price.UnitPriceId, price.UomId, price.UnitOfMeasure.Uom, price.Price))
                        .FirstOrDefault()
                }).ToListAsync();
            return Results.Ok(new PaginatedResponse<ProductResponse>
            {
                Items = items, TotalCount = total, Page = page, PageSize = pageSize
            });
        }).AllowAnonymous();

        var customerGroup = app.NewVersionedApi()
            .MapGroup("/api/v{version:apiVersion}/products")
            .HasApiVersion(1.0)
            .WithTags("Products")
            .RequireAuthorization();

        customerGroup.MapGet("/recently-bought", async ([AsParameters] PaginationParams query, Guid? categoryId, Guid? provinceId, AppDbContext db, ClaimsPrincipal principal) =>
        {
            if (!Guid.TryParse(principal.FindFirstValue("customerId"), out var customerId))
                return Results.Forbid();

            var pageSize = Math.Clamp(query.PageSize, 1, 100);
            var page = Math.Max(query.Page, 1);
            var purchases = db.OrderDetails.AsNoTracking()
                .Where(detail => detail.Order.CustomerId == customerId &&
                    detail.Order.OrderStatus != OrderStatus.Cancelled)
                .GroupBy(detail => detail.ProductId)
                .Select(items => new
                {
                    ProductId = items.Key,
                    LastPurchased = items.Max(detail => detail.Order.OrderDate)
                });
            var source =
                from product in db.Products.AsNoTracking()
                join purchase in purchases on product.ProductId equals purchase.ProductId
                select new { Product = product, purchase.LastPurchased };
            if (categoryId.HasValue) source = source.Where(item => item.Product.CategoryId == categoryId.Value);
            if (provinceId.HasValue)
                source = source.Where(item => item.Product.AreasAvailable.Any(area =>
                    area.ProvinceId == provinceId.Value && area.IsAvailable));
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var term = query.Search.Trim().ToLower();
                source = source.Where(item => item.Product.ProductName.ToLower().Contains(term));
            }

            var total = await source.CountAsync();
            var items = await source
                .OrderByDescending(item => item.LastPurchased)
                .ThenBy(item => item.Product.ProductName)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(item => new ProductResponse
                {
                    ProductId = item.Product.ProductId,
                    ProductName = item.Product.ProductName,
                    ProductDescription = item.Product.ProductDescription,
                    CategoryId = item.Product.CategoryId,
                    CategoryName = item.Product.Category.CategoryName ?? string.Empty,
                    ProductImageUrl = item.Product.ProductImageUrl,
                    InStock = item.Product.InStock,
                    DefaultPrice = item.Product.UnitPrices.OrderBy(price => price.UnitOfMeasure.Uom)
                        .Select(price => new ProductPriceResponse(price.UnitPriceId, price.UomId, price.UnitOfMeasure.Uom, price.Price))
                        .FirstOrDefault()
                }).ToListAsync();
            return Results.Ok(new PaginatedResponse<ProductResponse>
            {
                Items = items, TotalCount = total, Page = page, PageSize = pageSize
            });
        });

        group.MapPost("/", CreateProductAsync);

        group.MapGet("/{productId:guid}/manage", async (Guid productId, AppDbContext db, HttpContext http) =>
        {
            var product = await db.Products.AsNoTracking()
                .Include(item => item.UnitPrices)
                .Include(item => item.AreasAvailable)
                .FirstOrDefaultAsync(item => item.ProductId == productId);
            if (product is null)
                return Results.NotFound(new ErrorEnvelope
                {
                    TraceId = http.TraceIdentifier, Status = 404, Title = "Not Found",
                    Detail = "Product not found."
                });

            return Results.Ok(new ProductManagementResponse
            {
                ProductId = product.ProductId,
                ProductName = product.ProductName,
                ProductDescription = product.ProductDescription,
                CategoryId = product.CategoryId,
                ProductImageUrl = product.ProductImageUrl,
                InStock = product.InStock,
                UnitPrices = product.UnitPrices.Select(price => new ProductUnitPriceRequest
                {
                    UnitPriceId = price.UnitPriceId,
                    UomId = price.UomId,
                    Price = price.Price
                }).ToList(),
                AreasAvailable = product.AreasAvailable.Select(area => new ProductAreaAvailabilityRequest
                {
                    AreaAvailableId = area.AreaAvailableId,
                    ProvinceId = area.ProvinceId,
                    IsAvailable = area.IsAvailable
                }).ToList()
            });
        });

        group.MapGet("/{productId:guid}", async (Guid productId, Guid? provinceId, AppDbContext db, HttpContext http) =>
        {
            var p = await db.Products.AsNoTracking()
                .Where(product => product.ProductId == productId)
                .Where(product => !provinceId.HasValue || product.AreasAvailable.Any(area =>
                    area.ProvinceId == provinceId.Value && area.IsAvailable))
                .Select(product => new ProductDetailResponse
                {
                    ProductId = product.ProductId,
                    ProductName = product.ProductName,
                    ProductDescription = product.ProductDescription,
                    CategoryId = product.CategoryId,
                    CategoryName = product.Category.CategoryName ?? string.Empty,
                    ProductImageUrl = product.ProductImageUrl,
                    InStock = product.InStock,
                    DefaultPrice = product.UnitPrices.OrderBy(price => price.UnitOfMeasure.Uom)
                        .Select(price => new ProductPriceResponse(price.UnitPriceId, price.UomId, price.UnitOfMeasure.Uom, price.Price))
                        .FirstOrDefault(),
                    UnitPrices = product.UnitPrices
                        .OrderBy(price => price.UnitOfMeasure.Uom)
                        .Select(price => new ProductPriceResponse(
                            price.UnitPriceId, price.UomId, price.UnitOfMeasure.Uom, price.Price))
                        .ToList(),
                    AreasAvailable = product.AreasAvailable
                        .Select(area => new ProductAvailabilityResponse(area.ProvinceId, area.IsAvailable))
                        .ToList()
                })
                .FirstOrDefaultAsync();
            if (p is null)
                return Results.NotFound(new ErrorEnvelope
                {
                    TraceId = http.TraceIdentifier, Status = 404, Title = "Not Found",
                    Detail = "Product not found."
                });
            return Results.Ok(p);
        }).AllowAnonymous();

        group.MapDelete("/{productId:guid}", async (Guid productId, AppDbContext db, HttpContext http) =>
        {
            var p = await db.Products.FindAsync(productId);
            if (p is null)
                return Results.NotFound(new ErrorEnvelope
                {
                    TraceId = http.TraceIdentifier, Status = 404, Title = "Not Found",
                    Detail = "Product not found."
                });
            db.Products.Remove(p);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
        group.MapPut("/{productId:guid}", UpdateProductAsync);
    }

    private static async Task<IResult> CreateProductAsync(
        CreateProductRequest request, AppDbContext db, HttpContext http)
    {
        var validation = await ValidateRequestAsync(request, db);
        if (validation.Error is not null) return ValidationError(http, validation.Error);
        if (validation.Category is null) return ValidationError(http, "Category does not exist.");
        if (request.UnitPrices?.Any(price => price.UnitPriceId.HasValue) == true ||
            request.AreasAvailable?.Any(area => area.AreaAvailableId.HasValue) == true)
            return ValidationError(http, "Child record identifiers cannot be supplied when creating a product.");

        var product = new Product
        {
            ProductId = Guid.NewGuid(),
            ProductName = request.ProductName.Trim(),
            ProductDescription = request.ProductDescription ?? string.Empty,
            CategoryId = request.CategoryId,
            Category = validation.Category,
            ProductImageUrl = request.ProductImageUrl ?? string.Empty,
            InStock = request.InStock,
            CreatedBy = request.CreatedBy ?? "system",
            CreatedOn = DateTime.UtcNow
        };

        await using var transaction = await db.Database.BeginTransactionAsync();
        db.Products.Add(product);
        await db.SaveChangesAsync();

        db.UnitPrices.AddRange((request.UnitPrices ?? []).Select(price => new UnitPrice
        {
            UnitPriceId = Guid.NewGuid(),
            ProductId = product.ProductId,
            UomId = price.UomId,
            Price = price.Price!.Value
        }));
        db.AreasAvailable.AddRange((request.AreasAvailable ?? []).Select(area => new AreaAvailable
        {
            AreaAvailableId = Guid.NewGuid(),
            ProductId = product.ProductId,
            ProvinceId = area.ProvinceId,
            IsAvailable = area.IsAvailable
        }));
        await db.SaveChangesAsync();
        await transaction.CommitAsync();

        return Results.Created($"/api/v1/products/{product.ProductId}", ProductResponseFor(product));
    }

    private static async Task<IResult> UpdateProductAsync(
        Guid productId, CreateProductRequest request, AppDbContext db, HttpContext http)
    {
        var validation = await ValidateRequestAsync(request, db);
        if (validation.Error is not null) return ValidationError(http, validation.Error);
        if (validation.Category is null) return ValidationError(http, "Category does not exist.");

        var product = await db.Products
            .Include(item => item.UnitPrices)
            .Include(item => item.AreasAvailable)
            .FirstOrDefaultAsync(item => item.ProductId == productId);
        if (product is null)
            return Results.NotFound(new ErrorEnvelope
            {
                TraceId = http.TraceIdentifier, Status = 404, Title = "Not Found",
                Detail = "Product not found."
            });

        var ownershipError = ValidateChildOwnership(product, request);
        if (ownershipError is not null) return ValidationError(http, ownershipError);

        await using var transaction = await db.Database.BeginTransactionAsync();
        product.ProductName = request.ProductName.Trim();
        product.ProductDescription = request.ProductDescription ?? string.Empty;
        product.CategoryId = request.CategoryId;
        product.Category = validation.Category;
        product.ProductImageUrl = request.ProductImageUrl ?? string.Empty;
        product.InStock = request.InStock;

        var removedUnitPrices = new List<UnitPrice>();
        if (request.UnitPrices is not null)
        {
            var requestedPrices = request.UnitPrices
                .Where(item => item.UnitPriceId.HasValue)
                .ToDictionary(item => (item.UnitPriceId!.Value, item.UomId));
            foreach (var existing in product.UnitPrices)
            {
                if (!requestedPrices.TryGetValue((existing.UnitPriceId, existing.UomId), out var requested))
                    removedUnitPrices.Add(existing);
                else
                    existing.Price = requested.Price!.Value;
            }
        }

        var removedAreas = new List<AreaAvailable>();
        if (request.AreasAvailable is not null)
        {
            var requestedAreas = request.AreasAvailable
                .Where(item => item.AreaAvailableId.HasValue)
                .ToDictionary(item => item.AreaAvailableId!.Value);
            foreach (var existing in product.AreasAvailable)
            {
                if (!requestedAreas.TryGetValue(existing.AreaAvailableId, out var requested))
                    removedAreas.Add(existing);
                else
                    existing.IsAvailable = requested.IsAvailable;
            }
        }

        db.UnitPrices.RemoveRange(removedUnitPrices);
        db.AreasAvailable.RemoveRange(removedAreas);
        await db.SaveChangesAsync();

        if (request.UnitPrices is not null)
        {
            var existingIds = product.UnitPrices
                .Where(price => !removedUnitPrices.Contains(price))
                .Select(price => (price.UnitPriceId, price.UomId))
                .ToHashSet();
            db.UnitPrices.AddRange(request.UnitPrices
                .Where(price => !price.UnitPriceId.HasValue || !existingIds.Contains((price.UnitPriceId.Value, price.UomId)))
                .Select(price => new UnitPrice
                {
                    UnitPriceId = price.UnitPriceId ?? Guid.NewGuid(),
                    ProductId = product.ProductId,
                    UomId = price.UomId,
                    Price = price.Price!.Value
                }));
        }

        if (request.AreasAvailable is not null)
        {
            var existingIds = product.AreasAvailable
                .Where(area => !removedAreas.Contains(area))
                .Select(area => area.AreaAvailableId)
                .ToHashSet();
            db.AreasAvailable.AddRange(request.AreasAvailable
                .Where(area => !area.AreaAvailableId.HasValue || !existingIds.Contains(area.AreaAvailableId.Value))
                .Select(area => new AreaAvailable
                {
                    AreaAvailableId = area.AreaAvailableId ?? Guid.NewGuid(),
                    ProductId = product.ProductId,
                    ProvinceId = area.ProvinceId,
                    IsAvailable = area.IsAvailable
                }));
        }

        await db.SaveChangesAsync();
        await transaction.CommitAsync();
        return Results.Ok(ProductResponseFor(product));
    }

    private sealed record ProductRequestValidation(string? Error, Ecommerce.Api.Models.Category? Category);

    private static async Task<ProductRequestValidation> ValidateRequestAsync(
        CreateProductRequest request, AppDbContext db)
    {
        if (string.IsNullOrWhiteSpace(request.ProductName))
            return new("ProductName is required.", null);
        var category = await db.Categories.FindAsync(request.CategoryId);
        if (category is null) return new("Category does not exist.", null);
        if (request.UnitPrices?.Any(price => price is null) == true)
            return new("Unit price entries cannot be null.", null);
        if (request.AreasAvailable?.Any(area => area is null) == true)
            return new("Area availability entries cannot be null.", null);

        var unitPrices = request.UnitPrices ?? [];
        if (unitPrices.Any(price => price.UomId == Guid.Empty || price.Price is null || price.Price < 0))
            return new("Each unit price requires a unit of measure and a non-negative price.", null);
        if (unitPrices.GroupBy(price => price.UomId).Any(grouping => grouping.Count() > 1))
            return new("A unit of measure can only have one price per product.", null);
        if (unitPrices.Any(price => price.UnitPriceId == Guid.Empty) ||
            unitPrices.Where(price => price.UnitPriceId.HasValue)
                .GroupBy(price => (price.UnitPriceId, price.UomId)).Any(grouping => grouping.Count() > 1))
            return new("Unit price record identifiers must be unique and non-empty.", null);

        var areas = request.AreasAvailable ?? [];
        if (areas.Any(area => area.ProvinceId == Guid.Empty))
            return new("Each availability entry requires a province.", null);
        if (areas.GroupBy(area => area.ProvinceId).Any(grouping => grouping.Count() > 1))
            return new("A province can only be assigned once per product.", null);
        if (areas.Any(area => area.AreaAvailableId == Guid.Empty) ||
            areas.Where(area => area.AreaAvailableId.HasValue).GroupBy(area => area.AreaAvailableId).Any(grouping => grouping.Count() > 1))
            return new("Area availability record identifiers must be unique and non-empty.", null);

        var unitIds = unitPrices.Select(price => price.UomId).Distinct().ToList();
        if (unitIds.Count > 0 && await db.UnitOfMeasures.CountAsync(unit => unitIds.Contains(unit.Id)) != unitIds.Count)
            return new("One or more units of measure do not exist.", null);

        var provinceIds = areas.Select(area => area.ProvinceId).Distinct().ToList();
        if (provinceIds.Count > 0 && await db.Provinces.CountAsync(province => provinceIds.Contains(province.ProvinceId)) != provinceIds.Count)
            return new("One or more provinces do not exist.", null);

        return new(null, category);
    }

    private static string? ValidateChildOwnership(Product product, CreateProductRequest request)
    {
        if (request.UnitPrices is not null)
        {
            var existingIds = product.UnitPrices.Select(price => price.UnitPriceId).ToHashSet();
            foreach (var price in request.UnitPrices.Where(price => price.UnitPriceId.HasValue))
            {
                if (!existingIds.Contains(price.UnitPriceId!.Value))
                    return "A unit price does not belong to this product.";
                if (!product.UnitPrices.Any(existing =>
                    existing.UnitPriceId == price.UnitPriceId.Value && existing.UomId == price.UomId))
                    return "The unit on an existing price cannot be changed; remove and add the price instead.";
            }
        }
        if (request.AreasAvailable is not null)
        {
            var existingIds = product.AreasAvailable.Select(area => area.AreaAvailableId).ToHashSet();
            foreach (var area in request.AreasAvailable.Where(area => area.AreaAvailableId.HasValue))
            {
                if (!existingIds.Contains(area.AreaAvailableId!.Value))
                    return "An area availability record does not belong to this product.";
                if (!product.AreasAvailable.Any(existing =>
                    existing.AreaAvailableId == area.AreaAvailableId.Value && existing.ProvinceId == area.ProvinceId))
                    return "The province on an existing area cannot be changed; remove and add the area instead.";
            }
        }
        return null;
    }

    private static IResult ValidationError(HttpContext http, string detail) =>
        Results.BadRequest(new ErrorEnvelope
        {
            TraceId = http.TraceIdentifier, Status = 400, Title = "Validation Error", Detail = detail
        });

    private static ProductResponse ProductResponseFor(Product product) => new()
    {
        ProductId = product.ProductId,
        ProductName = product.ProductName,
        ProductDescription = product.ProductDescription,
        CategoryId = product.CategoryId,
        CategoryName = product.Category.CategoryName ?? string.Empty,
        ProductImageUrl = product.ProductImageUrl,
        InStock = product.InStock
    };
}

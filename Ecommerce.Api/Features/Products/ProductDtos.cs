namespace Ecommerce.Api.Features.Products;

using Ecommerce.Api.Common;

public class ProductResponse
{
    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductDescription { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public string ProductImageUrl { get; set; } = string.Empty;
    public bool InStock { get; set; }
    public ProductPriceResponse? DefaultPrice { get; set; }
    public List<HateoasLink> Links { get; set; } = new();
}

public sealed class ProductDetailResponse : ProductResponse
{
    public List<ProductPriceResponse> UnitPrices { get; set; } = [];
    public List<ProductAvailabilityResponse> AreasAvailable { get; set; } = [];
}

public sealed record ProductPriceResponse(Guid UnitPriceId, Guid UomId, string Unit, decimal Price);
public sealed record ProductAvailabilityResponse(Guid ProvinceId, bool IsAvailable);

public class CreateProductRequest
{
    public string ProductName { get; set; } = string.Empty;
    public string? ProductDescription { get; set; }
    public Guid CategoryId { get; set; }
    public string? ProductImageUrl { get; set; }
    public bool InStock { get; set; } = true;
    public string? CreatedBy { get; set; }
    public List<ProductUnitPriceRequest>? UnitPrices { get; set; }
    public List<ProductAreaAvailabilityRequest>? AreasAvailable { get; set; }
}

public sealed class ProductUnitPriceRequest
{
    public Guid? UnitPriceId { get; set; }
    public Guid UomId { get; set; }
    public decimal? Price { get; set; }
}

public sealed class ProductAreaAvailabilityRequest
{
    public Guid? AreaAvailableId { get; set; }
    public Guid ProvinceId { get; set; }
    public bool IsAvailable { get; set; } = true;
}

public sealed class ProductManagementResponse
{
    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string ProductDescription { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public string ProductImageUrl { get; set; } = string.Empty;
    public bool InStock { get; set; }
    public List<ProductUnitPriceRequest> UnitPrices { get; set; } = [];
    public List<ProductAreaAvailabilityRequest> AreasAvailable { get; set; } = [];
}

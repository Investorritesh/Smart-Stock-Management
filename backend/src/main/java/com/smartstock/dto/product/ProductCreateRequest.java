package com.smartstock.dto.product;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProductCreateRequest {
    @NotBlank(message = "Product name is required")
    @Size(min = 2, max = 200)
    private String productName;

    @NotBlank(message = "SKU is required")
    @Size(min = 2, max = 80)
    private String sku;

    @Size(max = 100)
    private String barcode;

    @Size(max = 1000)
    private String description;

    @NotNull(message = "Category is required")
    private Long categoryId;

    @NotBlank(message = "Unit of measurement is required")
    @Size(max = 40)
    private String unit = "pcs";

    @Min(value = 0, message = "Initial stock cannot be negative")
    private Integer initialStock = 0;

    @NotNull(message = "Minimum stock level is required")
    @Min(value = 0, message = "Minimum stock cannot be negative")
    private Integer minimumStock = 0;

    @NotNull(message = "Maximum stock level is required")
    @Min(value = 0, message = "Maximum stock cannot be negative")
    private Integer maximumStock = 1000;

    @NotNull(message = "Reorder level is required")
    @Min(value = 0, message = "Reorder level cannot be negative")
    private Integer reorderLevel = 10;

    @NotNull(message = "Unit cost is required")
    @DecimalMin(value = "0.00", message = "Unit cost cannot be negative")
    @Digits(integer = 10, fraction = 2)
    private BigDecimal unitCost;

    @NotNull(message = "Selling price is required")
    @DecimalMin(value = "0.00", message = "Selling price cannot be negative")
    @Digits(integer = 10, fraction = 2)
    private BigDecimal sellingPrice;

    private Boolean active = true;
}

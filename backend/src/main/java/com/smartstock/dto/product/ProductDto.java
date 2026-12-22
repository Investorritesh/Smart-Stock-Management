package com.smartstock.dto.product;

import com.smartstock.entity.Product;
import com.smartstock.enums.StockStatus;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductDto {
    private Long id;
    private String productName;
    private String sku;
    private String barcode;
    private String description;
    private Long categoryId;
    private String categoryName;
    private String unit;
    private Integer currentStock;
    private Integer minimumStock;
    private Integer maximumStock;
    private Integer reorderLevel;
    private BigDecimal unitCost;
    private BigDecimal sellingPrice;
    private BigDecimal stockValue;
    private StockStatus stockStatus;
    private Boolean active;
    private Instant createdAt;
    private Instant updatedAt;

    public static ProductDto fromEntity(Product product) {
        BigDecimal value = product.getUnitCost()
                .multiply(BigDecimal.valueOf(product.getCurrentStock()));
        return ProductDto.builder()
                .id(product.getId())
                .productName(product.getProductName())
                .sku(product.getSku())
                .barcode(product.getBarcode())
                .description(product.getDescription())
                .categoryId(product.getCategory().getId())
                .categoryName(product.getCategory().getName())
                .unit(product.getUnit())
                .currentStock(product.getCurrentStock())
                .minimumStock(product.getMinimumStock())
                .maximumStock(product.getMaximumStock())
                .reorderLevel(product.getReorderLevel())
                .unitCost(product.getUnitCost())
                .sellingPrice(product.getSellingPrice())
                .stockValue(value)
                .stockStatus(product.getStockStatus())
                .active(product.getActive())
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }
}

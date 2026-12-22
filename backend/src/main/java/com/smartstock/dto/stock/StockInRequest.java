package com.smartstock.dto.stock;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockInRequest {
    @NotNull(message = "Product is required")
    private Long productId;

    @NotNull(message = "Quantity is required")
    @Positive(message = "Stock-in quantity must be greater than zero")
    private Integer quantity;

    private Long supplierId;

    @Size(max = 100)
    private String referenceNumber;

    @DecimalMin(value = "0.00", message = "Unit cost cannot be negative")
    @Digits(integer = 10, fraction = 2)
    private BigDecimal unitCost;

    @Size(max = 1000)
    private String remarks;
}

package com.smartstock.dto.stock;

import com.smartstock.enums.AdjustmentReason;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockAdjustmentRequest {
    @NotNull(message = "Product is required")
    private Long productId;

    @NotNull(message = "Actual physical stock quantity is required")
    @Min(value = 0, message = "Physical stock cannot be negative")
    private Integer actualPhysicalStock;

    @NotNull(message = "Adjustment reason is required")
    private AdjustmentReason reason;

    @Size(max = 100)
    private String referenceNumber;

    @Size(max = 1000)
    private String remarks;
}

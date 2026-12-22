package com.smartstock.dto.stock;

import com.smartstock.enums.StockOutReason;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockOutRequest {
    @NotNull(message = "Product is required")
    private Long productId;

    @NotNull(message = "Quantity is required")
    @Positive(message = "Stock-out quantity must be greater than zero")
    private Integer quantity;

    @NotNull(message = "Reason is required")
    private StockOutReason reason;

    @Size(max = 100)
    private String referenceNumber;

    @Size(max = 1000)
    private String remarks;
}

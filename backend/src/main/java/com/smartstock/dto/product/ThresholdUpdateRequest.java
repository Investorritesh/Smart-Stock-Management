package com.smartstock.dto.product;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ThresholdUpdateRequest {
    @NotNull(message = "Minimum stock level is required")
    @Min(value = 0)
    private Integer minimumStock;

    @NotNull(message = "Reorder level is required")
    @Min(value = 0)
    private Integer reorderLevel;

    @NotNull(message = "Maximum stock level is required")
    @Min(value = 0)
    private Integer maximumStock;
}

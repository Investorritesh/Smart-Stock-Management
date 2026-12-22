package com.smartstock.dto.dashboard;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardSummaryDto {
    private long totalProducts;
    private long totalAvailableStock;
    private long lowStockProducts;
    private long outOfStockProducts;
    private long inStockProducts;
    private long totalStockInToday;
    private long totalStockOutToday;
    private long unreadNotifications;
    private BigDecimal totalInventoryValue;
}

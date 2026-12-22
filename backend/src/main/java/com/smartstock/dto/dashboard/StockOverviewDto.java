package com.smartstock.dto.dashboard;

import lombok.*;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockOverviewDto {
    private List<StatusSlice> stockDistribution;
    private List<CategorySlice> categoryDistribution;
    private List<MonthlyTrendPoint> monthlyTrends;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StatusSlice {
        private String status;
        private String label;
        private long count;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CategorySlice {
        private String categoryName;
        private long productCount;
        private long totalStock;
        private BigDecimal inventoryValue;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MonthlyTrendPoint {
        private String month;
        private long stockIn;
        private long stockOut;
        private long adjustments;
    }
}

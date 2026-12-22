package com.smartstock.service;

import com.smartstock.dto.dashboard.DashboardSummaryDto;
import com.smartstock.dto.dashboard.StockOverviewDto;
import com.smartstock.dto.product.ProductDto;
import com.smartstock.dto.stock.StockMovementDto;

import java.util.List;

public interface DashboardService {
    DashboardSummaryDto getSummary();
    StockOverviewDto getStockOverview(int months);
    List<StockMovementDto> getRecentActivities(int limit);
    List<ProductDto> getLowStockProducts(int limit);
}

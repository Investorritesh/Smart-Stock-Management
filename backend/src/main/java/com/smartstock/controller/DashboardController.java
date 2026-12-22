package com.smartstock.controller;

import com.smartstock.dto.ApiResponse;
import com.smartstock.dto.dashboard.DashboardSummaryDto;
import com.smartstock.dto.dashboard.StockOverviewDto;
import com.smartstock.dto.product.ProductDto;
import com.smartstock.dto.stock.StockMovementDto;
import com.smartstock.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard", description = "Live database-driven inventory analytics and metrics")
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/summary")
    @Operation(summary = "Get real-time KPI summary cards")
    public ResponseEntity<ApiResponse<DashboardSummaryDto>> getSummary() {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getSummary()));
    }

    @GetMapping("/stock-overview")
    @Operation(summary = "Get stock status, category distribution, and monthly stock-in vs stock-out series")
    public ResponseEntity<ApiResponse<StockOverviewDto>> getStockOverview(
            @RequestParam(defaultValue = "6") int months) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getStockOverview(months)));
    }

    @GetMapping("/recent-activities")
    @Operation(summary = "Get latest stock movements")
    public ResponseEntity<ApiResponse<List<StockMovementDto>>> getRecentActivities(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getRecentActivities(limit)));
    }

    @GetMapping("/low-stock")
    @Operation(summary = "Get products at or below reorder level")
    public ResponseEntity<ApiResponse<List<ProductDto>>> getLowStock(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getLowStockProducts(limit)));
    }
}

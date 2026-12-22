package com.smartstock.service.impl;

import com.smartstock.dto.dashboard.DashboardSummaryDto;
import com.smartstock.dto.dashboard.StockOverviewDto;
import com.smartstock.dto.product.ProductDto;
import com.smartstock.dto.stock.StockMovementDto;
import com.smartstock.entity.StockMovement;
import com.smartstock.enums.MovementType;
import com.smartstock.repository.NotificationRepository;
import com.smartstock.repository.ProductRepository;
import com.smartstock.repository.StockMovementRepository;
import com.smartstock.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private static final DateTimeFormatter MONTH_LABEL = DateTimeFormatter.ofPattern("MMM yyyy");

    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final NotificationRepository notificationRepository;

    @Override
    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary() {
        Instant startOfToday = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant startOfTomorrow = startOfToday.plusSeconds(86400);

        long stockInToday = stockMovementRepository.sumQuantityByTypeAndDateRange(
                MovementType.STOCK_IN, startOfToday, startOfTomorrow);
        long stockOutTodaySigned = stockMovementRepository.sumQuantityByTypeAndDateRange(
                MovementType.STOCK_OUT, startOfToday, startOfTomorrow);

        return DashboardSummaryDto.builder()
                .totalProducts(productRepository.countByActiveTrue())
                .totalAvailableStock(productRepository.sumTotalAvailableStock())
                .lowStockProducts(productRepository.countLowStockProducts())
                .outOfStockProducts(productRepository.countOutOfStockProducts())
                .inStockProducts(productRepository.countInStockProducts())
                .totalStockInToday(stockInToday)
                .totalStockOutToday(Math.abs(stockOutTodaySigned))
                .unreadNotifications(notificationRepository.countByIsReadFalseAndResolvedFalse())
                .totalInventoryValue(productRepository.sumInventoryValue())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public StockOverviewDto getStockOverview(int months) {
        int safeMonths = Math.min(Math.max(months, 3), 12);

        List<StockOverviewDto.StatusSlice> stockDistribution = List.of(
                new StockOverviewDto.StatusSlice("IN_STOCK", "In Stock", productRepository.countInStockProducts()),
                new StockOverviewDto.StatusSlice("LOW_STOCK", "Low Stock", productRepository.countLowStockProducts()),
                new StockOverviewDto.StatusSlice("OUT_OF_STOCK", "Out of Stock", productRepository.countOutOfStockProducts())
        );

        List<StockOverviewDto.CategorySlice> categoryDistribution = productRepository.getCategoryStockDistribution()
                .stream()
                .map(row -> StockOverviewDto.CategorySlice.builder()
                        .categoryName((String) row[0])
                        .productCount(((Number) row[1]).longValue())
                        .totalStock(((Number) row[2]).longValue())
                        .inventoryValue(row[3] instanceof BigDecimal bd ? bd : BigDecimal.valueOf(((Number) row[3]).doubleValue()))
                        .build())
                .toList();

        YearMonth currentMonth = YearMonth.now(ZoneOffset.UTC);
        YearMonth firstMonth = currentMonth.minusMonths(safeMonths - 1L);
        Instant startInstant = firstMonth.atDay(1).atStartOfDay().toInstant(ZoneOffset.UTC);

        Map<YearMonth, long[]> buckets = new LinkedHashMap<>();
        for (int i = 0; i < safeMonths; i++) {
            buckets.put(firstMonth.plusMonths(i), new long[]{0L, 0L, 0L});
        }

        List<StockMovement> movements = stockMovementRepository.findMovementsSince(startInstant);
        for (StockMovement m : movements) {
            YearMonth ym = YearMonth.from(m.getCreatedAt().atZone(ZoneOffset.UTC));
            long[] bucket = buckets.get(ym);
            if (bucket == null) continue;
            switch (m.getMovementType()) {
                case STOCK_IN -> bucket[0] += Math.abs(m.getMovementQuantity());
                case STOCK_OUT -> bucket[1] += Math.abs(m.getMovementQuantity());
                case ADJUSTMENT -> bucket[2] += Math.abs(m.getMovementQuantity());
            }
        }

        List<StockOverviewDto.MonthlyTrendPoint> monthlyTrends = buckets.entrySet().stream()
                .map(entry -> StockOverviewDto.MonthlyTrendPoint.builder()
                        .month(MONTH_LABEL.format(entry.getKey()))
                        .stockIn(entry.getValue()[0])
                        .stockOut(entry.getValue()[1])
                        .adjustments(entry.getValue()[2])
                        .build())
                .toList();

        return StockOverviewDto.builder()
                .stockDistribution(stockDistribution)
                .categoryDistribution(categoryDistribution)
                .monthlyTrends(monthlyTrends)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockMovementDto> getRecentActivities(int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 50);
        return stockMovementRepository.findRecentMovements(PageRequest.of(0, safeLimit))
                .stream()
                .map(StockMovementDto::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDto> getLowStockProducts(int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 50);
        return productRepository.findLowStockAndOutOfStockProducts(PageRequest.of(0, safeLimit))
                .stream()
                .map(ProductDto::fromEntity)
                .toList();
    }
}

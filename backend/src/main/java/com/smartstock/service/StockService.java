package com.smartstock.service;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.stock.StockAdjustmentRequest;
import com.smartstock.dto.stock.StockInRequest;
import com.smartstock.dto.stock.StockMovementDto;
import com.smartstock.dto.stock.StockOutRequest;
import com.smartstock.entity.StockMovement;
import com.smartstock.enums.MovementType;

import java.time.Instant;
import java.util.List;

public interface StockService {
    StockMovementDto stockIn(StockInRequest request, Long performedByUserId);
    StockMovementDto stockOut(StockOutRequest request, Long performedByUserId);
    StockMovementDto adjustStock(StockAdjustmentRequest request, Long performedByUserId);
    StockMovementDto getMovementById(Long id);

    PageResponse<StockMovementDto> getHistory(
            String search,
            Long productId,
            MovementType movementType,
            Long performedById,
            Instant fromDate,
            Instant toDate,
            int page,
            int size,
            String sortDir);

    List<StockMovement> getMovementsForExport(
            String search,
            Long productId,
            MovementType movementType,
            Long performedById,
            Instant fromDate,
            Instant toDate,
            String sortDir);
}

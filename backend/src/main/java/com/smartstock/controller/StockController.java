package com.smartstock.controller;

import com.smartstock.dto.ApiResponse;
import com.smartstock.dto.PageResponse;
import com.smartstock.dto.product.ProductDto;
import com.smartstock.dto.stock.StockAdjustmentRequest;
import com.smartstock.dto.stock.StockInRequest;
import com.smartstock.dto.stock.StockMovementDto;
import com.smartstock.dto.stock.StockOutRequest;
import com.smartstock.enums.MovementType;
import com.smartstock.enums.StockStatus;
import com.smartstock.security.UserPrincipal;
import com.smartstock.service.ProductService;
import com.smartstock.service.StockService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/stock")
@RequiredArgsConstructor
@Tag(name = "Stock Operations", description = "Transactional stock-in, stock-out, adjustment, and immutable movement history")
public class StockController {

    private final StockService stockService;
    private final ProductService productService;

    @PostMapping("/in")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    @Operation(summary = "Add stock to an existing product (creates immutable STOCK_IN movement)")
    public ResponseEntity<ApiResponse<StockMovementDto>> stockIn(
            @Valid @RequestBody StockInRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Stock-in completed successfully",
                        stockService.stockIn(request, principal.getId())));
    }

    @PostMapping("/out")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'EMPLOYEE')")
    @Operation(summary = "Remove stock from an existing product (prevents negative inventory)")
    public ResponseEntity<ApiResponse<StockMovementDto>> stockOut(
            @Valid @RequestBody StockOutRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Stock-out completed successfully",
                        stockService.stockOut(request, principal.getId())));
    }

    @PostMapping("/adjustment")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Perform manual stock adjustment based on physical verification (ADMIN/MANAGER only)")
    public ResponseEntity<ApiResponse<StockMovementDto>> adjustStock(
            @Valid @RequestBody StockAdjustmentRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Stock adjustment recorded successfully",
                        stockService.adjustStock(request, principal.getId())));
    }

    @GetMapping("/current")
    @Operation(summary = "Get current stock levels for active products")
    public ResponseEntity<ApiResponse<PageResponse<ProductDto>>> getCurrentStock(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) StockStatus stockStatus,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "currentStock") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        return ResponseEntity.ok(ApiResponse.ok(productService.listProducts(
                search, categoryId, stockStatus, true, page, size, sortBy, sortDir)));
    }

    @GetMapping("/history")
    @Operation(summary = "Get immutable stock movement history with filters and pagination")
    public ResponseEntity<ApiResponse<PageResponse<StockMovementDto>>> getHistory(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) MovementType movementType,
            @RequestParam(required = false) Long performedById,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,
            @RequestParam(defaultValue = "desc") String sortDir) {
        return ResponseEntity.ok(ApiResponse.ok(stockService.getHistory(
                search, productId, movementType, performedById, fromDate, toDate, page, size, sortDir)));
    }

    @GetMapping("/history/{id}")
    @Operation(summary = "View single stock movement record details")
    public ResponseEntity<ApiResponse<StockMovementDto>> getMovementDetail(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(stockService.getMovementById(id)));
    }
}

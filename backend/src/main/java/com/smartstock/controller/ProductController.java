package com.smartstock.controller;

import com.smartstock.dto.ApiResponse;
import com.smartstock.dto.PageResponse;
import com.smartstock.dto.product.ProductCreateRequest;
import com.smartstock.dto.product.ProductDto;
import com.smartstock.dto.product.ProductUpdateRequest;
import com.smartstock.dto.product.ThresholdUpdateRequest;
import com.smartstock.enums.StockStatus;
import com.smartstock.security.UserPrincipal;
import com.smartstock.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
@Tag(name = "Products", description = "Product catalog management (stock balance changes are restricted to Stock APIs)")
public class ProductController {

    private final ProductService productService;

    @GetMapping
    @Operation(summary = "List products with search, category filter, stock status filter, sorting, and pagination")
    public ResponseEntity<ApiResponse<PageResponse<ProductDto>>> listProducts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) StockStatus stockStatus,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {
        return ResponseEntity.ok(ApiResponse.ok(productService.listProducts(
                search, categoryId, stockStatus, active, page, size, sortBy, sortDir)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get product details by ID")
    public ResponseEntity<ApiResponse<ProductDto>> getProduct(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.getProduct(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Create a new product (records opening movement if initialStock > 0)")
    public ResponseEntity<ApiResponse<ProductDto>> createProduct(
            @Valid @RequestBody ProductCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Product created successfully",
                        productService.createProduct(request, principal.getId())));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Update product metadata (never modifies currentStock directly)")
    public ResponseEntity<ApiResponse<ProductDto>> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Product updated successfully",
                productService.updateProduct(id, request)));
    }

    @PutMapping("/{id}/thresholds")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Configure minimum, reorder, and maximum stock thresholds")
    public ResponseEntity<ApiResponse<ProductDto>> updateThresholds(
            @PathVariable Long id,
            @Valid @RequestBody ThresholdUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Stock thresholds updated successfully",
                productService.updateThresholds(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Deactivate a product (soft delete preserves movement audit history)")
    public ResponseEntity<ApiResponse<Void>> deactivateProduct(@PathVariable Long id) {
        productService.deactivateProduct(id);
        return ResponseEntity.ok(ApiResponse.ok("Product deactivated successfully", null));
    }
}

package com.smartstock.service;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.product.ProductCreateRequest;
import com.smartstock.dto.product.ProductDto;
import com.smartstock.dto.product.ProductUpdateRequest;
import com.smartstock.dto.product.ThresholdUpdateRequest;
import com.smartstock.enums.StockStatus;

public interface ProductService {
    PageResponse<ProductDto> listProducts(
            String search,
            Long categoryId,
            StockStatus stockStatus,
            Boolean active,
            int page,
            int size,
            String sortBy,
            String sortDir);
    ProductDto getProduct(Long id);
    ProductDto createProduct(ProductCreateRequest request, Long performedByUserId);
    ProductDto updateProduct(Long id, ProductUpdateRequest request);
    ProductDto updateThresholds(Long id, ThresholdUpdateRequest request);
    void deactivateProduct(Long id);
}

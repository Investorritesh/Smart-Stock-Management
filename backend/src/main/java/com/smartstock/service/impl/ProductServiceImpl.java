package com.smartstock.service.impl;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.product.ProductCreateRequest;
import com.smartstock.dto.product.ProductDto;
import com.smartstock.dto.product.ProductUpdateRequest;
import com.smartstock.dto.product.ThresholdUpdateRequest;
import com.smartstock.entity.Category;
import com.smartstock.entity.Product;
import com.smartstock.entity.StockMovement;
import com.smartstock.entity.User;
import com.smartstock.enums.MovementType;
import com.smartstock.enums.StockStatus;
import com.smartstock.exception.BadRequestException;
import com.smartstock.exception.ConflictException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.CategoryRepository;
import com.smartstock.repository.ProductRepository;
import com.smartstock.repository.StockMovementRepository;
import com.smartstock.repository.UserRepository;
import com.smartstock.service.NotificationService;
import com.smartstock.service.ProductService;
import com.smartstock.util.ReferenceNumberGenerator;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "productName", "sku", "currentStock", "reorderLevel", "unitCost", "sellingPrice", "createdAt", "updatedAt"
    );

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final StockMovementRepository stockMovementRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ProductDto> listProducts(
            String search,
            Long categoryId,
            StockStatus stockStatus,
            Boolean active,
            int page,
            int size,
            String sortBy,
            String sortDir) {
        int safeSize = Math.min(Math.max(size, 1), 200);
        String sortField = ALLOWED_SORT_FIELDS.contains(sortBy) ? sortBy : "createdAt";
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by(direction, sortField));

        Specification<Product> spec = (root, query, cb) -> {
            if (query.getResultType() != Long.class && query.getResultType() != long.class) {
                root.fetch("category", JoinType.INNER);
            }
            List<Predicate> predicates = new ArrayList<>();
            if (StringUtils.hasText(search)) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("productName")), pattern),
                        cb.like(cb.lower(root.get("sku")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("barcode"), "")), pattern)
                ));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (active != null) {
                predicates.add(cb.equal(root.get("active"), active));
            }
            if (stockStatus != null) {
                switch (stockStatus) {
                    case OUT_OF_STOCK -> predicates.add(cb.equal(root.get("currentStock"), 0));
                    case LOW_STOCK -> predicates.add(cb.and(
                            cb.greaterThan(root.get("currentStock"), 0),
                            cb.lessThanOrEqualTo(root.get("currentStock"), root.get("reorderLevel"))
                    ));
                    case IN_STOCK -> predicates.add(cb.greaterThan(root.get("currentStock"), root.get("reorderLevel")));
                }
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Product> result = productRepository.findAll(spec, pageable);
        return PageResponse.from(result.map(ProductDto::fromEntity));
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDto getProduct(Long id) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
        return ProductDto.fromEntity(product);
    }

    @Override
    @Transactional
    public ProductDto createProduct(ProductCreateRequest request, Long performedByUserId) {
        String sku = request.getSku().trim().toUpperCase();
        if (productRepository.existsBySkuIgnoreCase(sku)) {
            throw new ConflictException("A product with SKU '" + sku + "' already exists");
        }
        validateThresholds(request.getMinimumStock(), request.getReorderLevel(), request.getMaximumStock());

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.getCategoryId()));

        int initialStock = request.getInitialStock() == null ? 0 : request.getInitialStock();
        if (initialStock < 0) {
            throw new BadRequestException("Initial stock cannot be negative");
        }

        Product product = Product.builder()
                .productName(request.getProductName().trim())
                .sku(sku)
                .barcode(trimOrNull(request.getBarcode()))
                .description(trimOrNull(request.getDescription()))
                .category(category)
                .unit(request.getUnit().trim())
                .currentStock(initialStock)
                .minimumStock(request.getMinimumStock())
                .maximumStock(request.getMaximumStock())
                .reorderLevel(request.getReorderLevel())
                .unitCost(request.getUnitCost())
                .sellingPrice(request.getSellingPrice())
                .active(request.getActive() == null || request.getActive())
                .build();

        Product saved = productRepository.save(product);

        // Record immutable opening stock movement whenever a product starts with non-zero stock
        if (initialStock > 0) {
            User performedBy = userRepository.findById(performedByUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
            StockMovement opening = StockMovement.builder()
                    .product(saved)
                    .movementType(MovementType.STOCK_IN)
                    .previousQuantity(0)
                    .movementQuantity(initialStock)
                    .newQuantity(initialStock)
                    .unitCost(saved.getUnitCost())
                    .referenceNumber(ReferenceNumberGenerator.generate("INIT"))
                    .reason("Opening Stock")
                    .remarks("Initial stock balance recorded on product creation")
                    .performedBy(performedBy)
                    .build();
            stockMovementRepository.save(opening);
        }

        notificationService.evaluateStockAlerts(saved);
        return ProductDto.fromEntity(saved);
    }

    @Override
    @Transactional
    public ProductDto updateProduct(Long id, ProductUpdateRequest request) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));

        String sku = request.getSku().trim().toUpperCase();
        if (productRepository.existsBySkuIgnoreCaseAndIdNot(sku, id)) {
            throw new ConflictException("Another product with SKU '" + sku + "' already exists");
        }
        validateThresholds(request.getMinimumStock(), request.getReorderLevel(), request.getMaximumStock());

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + request.getCategoryId()));

        // Intentionally NEVER modifies currentStock — only StockService can change stock balances.
        product.setProductName(request.getProductName().trim());
        product.setSku(sku);
        product.setBarcode(trimOrNull(request.getBarcode()));
        product.setDescription(trimOrNull(request.getDescription()));
        product.setCategory(category);
        product.setUnit(request.getUnit().trim());
        product.setMinimumStock(request.getMinimumStock());
        product.setMaximumStock(request.getMaximumStock());
        product.setReorderLevel(request.getReorderLevel());
        product.setUnitCost(request.getUnitCost());
        product.setSellingPrice(request.getSellingPrice());
        product.setActive(request.getActive());

        Product saved = productRepository.save(product);
        notificationService.evaluateStockAlerts(saved);
        return ProductDto.fromEntity(saved);
    }

    @Override
    @Transactional
    public ProductDto updateThresholds(Long id, ThresholdUpdateRequest request) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
        validateThresholds(request.getMinimumStock(), request.getReorderLevel(), request.getMaximumStock());
        product.setMinimumStock(request.getMinimumStock());
        product.setReorderLevel(request.getReorderLevel());
        product.setMaximumStock(request.getMaximumStock());
        Product saved = productRepository.save(product);
        notificationService.evaluateStockAlerts(saved);
        return ProductDto.fromEntity(saved);
    }

    @Override
    @Transactional
    public void deactivateProduct(Long id) {
        Product product = productRepository.findByIdWithCategory(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
        product.setActive(false);
        Product saved = productRepository.save(product);
        notificationService.evaluateStockAlerts(saved);
    }

    private void validateThresholds(Integer min, Integer reorder, Integer max) {
        if (max < min) {
            throw new BadRequestException("Maximum stock level cannot be less than minimum stock level");
        }
        if (reorder > max) {
            throw new BadRequestException("Reorder level cannot exceed maximum stock level");
        }
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}

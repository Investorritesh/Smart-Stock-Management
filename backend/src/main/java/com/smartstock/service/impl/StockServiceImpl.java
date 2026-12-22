package com.smartstock.service.impl;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.stock.StockAdjustmentRequest;
import com.smartstock.dto.stock.StockInRequest;
import com.smartstock.dto.stock.StockMovementDto;
import com.smartstock.dto.stock.StockOutRequest;
import com.smartstock.entity.Product;
import com.smartstock.entity.StockMovement;
import com.smartstock.entity.Supplier;
import com.smartstock.entity.User;
import com.smartstock.enums.MovementType;
import com.smartstock.exception.BadRequestException;
import com.smartstock.exception.InsufficientStockException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.ProductRepository;
import com.smartstock.repository.StockMovementRepository;
import com.smartstock.repository.SupplierRepository;
import com.smartstock.repository.UserRepository;
import com.smartstock.service.NotificationService;
import com.smartstock.service.StockService;
import com.smartstock.util.ReferenceNumberGenerator;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class StockServiceImpl implements StockService {

    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final SupplierRepository supplierRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Override
    @Transactional
    public StockMovementDto stockIn(StockInRequest request, Long performedByUserId) {
        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new BadRequestException("Stock-in quantity must be greater than zero");
        }

        // PESSIMISTIC_WRITE row lock prevents concurrent lost updates
        Product product = productRepository.findByIdForUpdate(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + request.getProductId()));

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new BadRequestException("Cannot add stock to an inactive product");
        }

        Supplier supplier = null;
        if (request.getSupplierId() != null) {
            supplier = supplierRepository.findById(request.getSupplierId())
                    .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + request.getSupplierId()));
        }

        User performedBy = userRepository.findById(performedByUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + performedByUserId));

        int previousStock = product.getCurrentStock();
        long computedNew = (long) previousStock + request.getQuantity();
        if (computedNew > Integer.MAX_VALUE) {
            throw new BadRequestException("Resulting stock quantity exceeds supported maximum");
        }
        int newStock = (int) computedNew;

        product.setCurrentStock(newStock);
        productRepository.save(product);

        String ref = StringUtils.hasText(request.getReferenceNumber())
                ? request.getReferenceNumber().trim()
                : ReferenceNumberGenerator.generate("IN");

        StockMovement movement = StockMovement.builder()
                .product(product)
                .supplier(supplier)
                .movementType(MovementType.STOCK_IN)
                .previousQuantity(previousStock)
                .movementQuantity(request.getQuantity())
                .newQuantity(newStock)
                .unitCost(request.getUnitCost() != null ? request.getUnitCost() : product.getUnitCost())
                .referenceNumber(ref)
                .reason("Stock Replenishment")
                .remarks(trimOrNull(request.getRemarks()))
                .performedBy(performedBy)
                .build();

        StockMovement saved = stockMovementRepository.save(movement);
        notificationService.evaluateStockAlerts(product);

        log.info("STOCK_IN: sku={} prev={} +{} new={} by={}",
                product.getSku(), previousStock, request.getQuantity(), newStock, performedBy.getEmail());

        return StockMovementDto.fromEntity(saved);
    }

    @Override
    @Transactional
    public StockMovementDto stockOut(StockOutRequest request, Long performedByUserId) {
        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new BadRequestException("Stock-out quantity must be greater than zero");
        }

        Product product = productRepository.findByIdForUpdate(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + request.getProductId()));

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new BadRequestException("Cannot remove stock from an inactive product");
        }

        User performedBy = userRepository.findById(performedByUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + performedByUserId));

        int previousStock = product.getCurrentStock();
        if (request.getQuantity() > previousStock) {
            throw new InsufficientStockException(
                    "Insufficient stock for " + product.getProductName()
                            + ". Available: " + previousStock + " " + product.getUnit()
                            + ", Requested: " + request.getQuantity() + " " + product.getUnit());
        }

        int newStock = previousStock - request.getQuantity();
        product.setCurrentStock(newStock);
        productRepository.save(product);

        String ref = StringUtils.hasText(request.getReferenceNumber())
                ? request.getReferenceNumber().trim()
                : ReferenceNumberGenerator.generate("OUT");

        StockMovement movement = StockMovement.builder()
                .product(product)
                .movementType(MovementType.STOCK_OUT)
                .previousQuantity(previousStock)
                .movementQuantity(-request.getQuantity())
                .newQuantity(newStock)
                .unitCost(product.getUnitCost())
                .referenceNumber(ref)
                .reason(request.getReason().getLabel())
                .remarks(trimOrNull(request.getRemarks()))
                .performedBy(performedBy)
                .build();

        StockMovement saved = stockMovementRepository.save(movement);
        notificationService.evaluateStockAlerts(product);

        log.info("STOCK_OUT: sku={} prev={} -{} new={} reason={} by={}",
                product.getSku(), previousStock, request.getQuantity(), newStock, request.getReason(), performedBy.getEmail());

        return StockMovementDto.fromEntity(saved);
    }

    @Override
    @Transactional
    public StockMovementDto adjustStock(StockAdjustmentRequest request, Long performedByUserId) {
        if (request.getActualPhysicalStock() == null || request.getActualPhysicalStock() < 0) {
            throw new BadRequestException("Actual physical stock cannot be negative");
        }

        Product product = productRepository.findByIdForUpdate(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + request.getProductId()));

        User performedBy = userRepository.findById(performedByUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + performedByUserId));

        int previousStock = product.getCurrentStock();
        int newStock = request.getActualPhysicalStock();
        int difference = newStock - previousStock;

        if (difference == 0) {
            throw new BadRequestException("Actual physical stock matches current system stock (" + previousStock + "). No adjustment required.");
        }

        product.setCurrentStock(newStock);
        productRepository.save(product);

        String ref = StringUtils.hasText(request.getReferenceNumber())
                ? request.getReferenceNumber().trim()
                : ReferenceNumberGenerator.generate("ADJ");

        StockMovement movement = StockMovement.builder()
                .product(product)
                .movementType(MovementType.ADJUSTMENT)
                .previousQuantity(previousStock)
                .movementQuantity(difference)
                .newQuantity(newStock)
                .unitCost(product.getUnitCost())
                .referenceNumber(ref)
                .reason(request.getReason().getLabel())
                .remarks(trimOrNull(request.getRemarks()))
                .performedBy(performedBy)
                .build();

        StockMovement saved = stockMovementRepository.save(movement);
        notificationService.evaluateStockAlerts(product);

        log.info("ADJUSTMENT: sku={} prev={} diff={} new={} reason={} by={}",
                product.getSku(), previousStock, difference, newStock, request.getReason(), performedBy.getEmail());

        return StockMovementDto.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public StockMovementDto getMovementById(Long id) {
        StockMovement movement = stockMovementRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stock movement not found with id: " + id));
        return StockMovementDto.fromEntity(movement);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<StockMovementDto> getHistory(
            String search,
            Long productId,
            MovementType movementType,
            Long performedById,
            Instant fromDate,
            Instant toDate,
            int page,
            int size,
            String sortDir) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by(direction, "createdAt").and(Sort.by(direction, "id")));

        Specification<StockMovement> spec = buildSpec(search, productId, movementType, performedById, fromDate, toDate, true);
        Page<StockMovement> result = stockMovementRepository.findAll(spec, pageable);
        return PageResponse.from(result.map(StockMovementDto::fromEntity));
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockMovement> getMovementsForExport(
            String search,
            Long productId,
            MovementType movementType,
            Long performedById,
            Instant fromDate,
            Instant toDate,
            String sortDir) {
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        Sort sort = Sort.by(direction, "createdAt").and(Sort.by(direction, "id"));
        Specification<StockMovement> spec = buildSpec(search, productId, movementType, performedById, fromDate, toDate, true);
        return stockMovementRepository.findAll(spec, sort);
    }

    private Specification<StockMovement> buildSpec(
            String search,
            Long productId,
            MovementType movementType,
            Long performedById,
            Instant fromDate,
            Instant toDate,
            boolean fetchAssociations) {
        return (root, query, cb) -> {
            if (fetchAssociations && query.getResultType() != Long.class && query.getResultType() != long.class) {
                root.fetch("product", JoinType.INNER).fetch("category", JoinType.INNER);
                root.fetch("supplier", JoinType.LEFT);
                root.fetch("performedBy", JoinType.INNER);
            }

            List<Predicate> predicates = new ArrayList<>();
            Join<Object, Object> productJoin = root.join("product", JoinType.INNER);

            if (StringUtils.hasText(search)) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                Predicate byName = cb.like(cb.lower(productJoin.get("productName")), pattern);
                Predicate bySku = cb.like(cb.lower(productJoin.get("sku")), pattern);
                Predicate byRef = cb.like(cb.lower(cb.coalesce(root.get("referenceNumber"), "")), pattern);
                predicates.add(cb.or(byName, bySku, byRef));
            }
            if (productId != null) {
                predicates.add(cb.equal(productJoin.get("id"), productId));
            }
            if (movementType != null) {
                predicates.add(cb.equal(root.get("movementType"), movementType));
            }
            if (performedById != null) {
                predicates.add(cb.equal(root.get("performedBy").get("id"), performedById));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), fromDate));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), toDate));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}

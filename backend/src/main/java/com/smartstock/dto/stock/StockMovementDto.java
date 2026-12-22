package com.smartstock.dto.stock;

import com.smartstock.entity.StockMovement;
import com.smartstock.enums.MovementType;
import com.smartstock.enums.StockStatus;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockMovementDto {
    private Long id;
    private Long productId;
    private String productName;
    private String sku;
    private String unit;
    private Long supplierId;
    private String supplierName;
    private MovementType movementType;
    private Integer previousQuantity;
    private Integer movementQuantity;
    private Integer newQuantity;
    private BigDecimal unitCost;
    private String referenceNumber;
    private String reason;
    private String remarks;
    private Long performedById;
    private String performedByName;
    private String performedByEmail;
    private StockStatus resultingStockStatus;
    private Instant createdAt;

    public static StockMovementDto fromEntity(StockMovement m) {
        StockStatus status = m.getNewQuantity() <= 0
                ? StockStatus.OUT_OF_STOCK
                : (m.getNewQuantity() <= m.getProduct().getReorderLevel()
                        ? StockStatus.LOW_STOCK
                        : StockStatus.IN_STOCK);
        return StockMovementDto.builder()
                .id(m.getId())
                .productId(m.getProduct().getId())
                .productName(m.getProduct().getProductName())
                .sku(m.getProduct().getSku())
                .unit(m.getProduct().getUnit())
                .supplierId(m.getSupplier() != null ? m.getSupplier().getId() : null)
                .supplierName(m.getSupplier() != null ? m.getSupplier().getSupplierName() : null)
                .movementType(m.getMovementType())
                .previousQuantity(m.getPreviousQuantity())
                .movementQuantity(m.getMovementQuantity())
                .newQuantity(m.getNewQuantity())
                .unitCost(m.getUnitCost())
                .referenceNumber(m.getReferenceNumber())
                .reason(m.getReason())
                .remarks(m.getRemarks())
                .performedById(m.getPerformedBy().getId())
                .performedByName(m.getPerformedBy().getFullName())
                .performedByEmail(m.getPerformedBy().getEmail())
                .resultingStockStatus(status)
                .createdAt(m.getCreatedAt())
                .build();
    }
}

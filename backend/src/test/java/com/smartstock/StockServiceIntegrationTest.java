package com.smartstock;

import com.smartstock.dto.stock.StockAdjustmentRequest;
import com.smartstock.dto.stock.StockInRequest;
import com.smartstock.dto.stock.StockMovementDto;
import com.smartstock.dto.stock.StockOutRequest;
import com.smartstock.entity.Category;
import com.smartstock.entity.Notification;
import com.smartstock.entity.Product;
import com.smartstock.entity.User;
import com.smartstock.enums.*;
import com.smartstock.exception.BadRequestException;
import com.smartstock.exception.InsufficientStockException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.*;
import com.smartstock.service.StockService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class StockServiceIntegrationTest {

    @Autowired private StockService stockService;
    @Autowired private ProductRepository productRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private StockMovementRepository stockMovementRepository;
    @Autowired private NotificationRepository notificationRepository;

    private User manager;
    private Product mouse;

    @BeforeEach
    void setUp() {
        notificationRepository.deleteAll();
        stockMovementRepository.deleteAll();
        productRepository.deleteAll();
        categoryRepository.deleteAll();
        userRepository.deleteAll();

        manager = userRepository.save(User.builder()
                .fullName("Test Manager")
                .email("manager@test.com")
                .password("$2a$12$dummyHashForTestingOnly1234567890123456789012")
                .role(Role.MANAGER)
                .active(true)
                .build());

        Category cat = categoryRepository.save(Category.builder()
                .name("Electronics")
                .description("Test Category")
                .build());

        mouse = productRepository.save(Product.builder()
                .productName("Wireless Mouse")
                .sku("WM-TEST-001")
                .category(cat)
                .unit("pcs")
                .currentStock(100)
                .minimumStock(10)
                .reorderLevel(20)
                .maximumStock(500)
                .unitCost(new BigDecimal("15.00"))
                .sellingPrice(new BigDecimal("29.99"))
                .active(true)
                .build());
    }

    @Test
    @DisplayName("Successful stock-in increases stock and records immutable movement")
    void stockIn_Success() {
        StockMovementDto dto = stockService.stockIn(StockInRequest.builder()
                .productId(mouse.getId())
                .quantity(50)
                .referenceNumber("PO-1001")
                .remarks("Supplier delivery")
                .build(), manager.getId());

        assertThat(dto.getMovementType()).isEqualTo(MovementType.STOCK_IN);
        assertThat(dto.getPreviousQuantity()).isEqualTo(100);
        assertThat(dto.getMovementQuantity()).isEqualTo(50);
        assertThat(dto.getNewQuantity()).isEqualTo(150);
        assertThat(productRepository.findById(mouse.getId()).orElseThrow().getCurrentStock()).isEqualTo(150);
        assertThat(stockMovementRepository.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("Successful stock-out reduces stock and records negative movement quantity")
    void stockOut_Success() {
        StockMovementDto dto = stockService.stockOut(StockOutRequest.builder()
                .productId(mouse.getId())
                .quantity(30)
                .reason(StockOutReason.CUSTOMER_SALE)
                .referenceNumber("SO-2001")
                .build(), manager.getId());

        assertThat(dto.getMovementType()).isEqualTo(MovementType.STOCK_OUT);
        assertThat(dto.getPreviousQuantity()).isEqualTo(100);
        assertThat(dto.getMovementQuantity()).isEqualTo(-30);
        assertThat(dto.getNewQuantity()).isEqualTo(70);
        assertThat(productRepository.findById(mouse.getId()).orElseThrow().getCurrentStock()).isEqualTo(70);
    }

    @Test
    @DisplayName("Stock-out exceeding available quantity fails and creates no partial movement")
    void stockOut_ExceedsAvailable_RollsBack() {
        assertThatThrownBy(() -> stockService.stockOut(StockOutRequest.builder()
                .productId(mouse.getId())
                .quantity(150)
                .reason(StockOutReason.CUSTOMER_SALE)
                .build(), manager.getId()))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("Insufficient stock");

        assertThat(productRepository.findById(mouse.getId()).orElseThrow().getCurrentStock()).isEqualTo(100);
        assertThat(stockMovementRepository.count()).isZero();
    }

    @Test
    @DisplayName("Zero and negative quantities are rejected with no movement persisted")
    void zeroAndNegativeQuantities_Rejected() {
        assertThatThrownBy(() -> stockService.stockIn(StockInRequest.builder()
                .productId(mouse.getId()).quantity(0).build(), manager.getId()))
                .isInstanceOf(BadRequestException.class);

        assertThatThrownBy(() -> stockService.stockIn(StockInRequest.builder()
                .productId(mouse.getId()).quantity(-10).build(), manager.getId()))
                .isInstanceOf(BadRequestException.class);

        assertThatThrownBy(() -> stockService.stockOut(StockOutRequest.builder()
                .productId(mouse.getId()).quantity(0).reason(StockOutReason.OTHER).build(), manager.getId()))
                .isInstanceOf(BadRequestException.class);

        assertThatThrownBy(() -> stockService.stockOut(StockOutRequest.builder()
                .productId(mouse.getId()).quantity(-5).reason(StockOutReason.OTHER).build(), manager.getId()))
                .isInstanceOf(BadRequestException.class);

        assertThat(stockMovementRepository.count()).isZero();
        assertThat(productRepository.findById(mouse.getId()).orElseThrow().getCurrentStock()).isEqualTo(100);
    }

    @Test
    @DisplayName("Stock adjustment reconciles physical count and records exact difference")
    void stockAdjustment_Success() {
        StockMovementDto dto = stockService.adjustStock(StockAdjustmentRequest.builder()
                .productId(mouse.getId())
                .actualPhysicalStock(95)
                .reason(AdjustmentReason.PHYSICAL_STOCK_VERIFICATION)
                .remarks("Cycle count")
                .build(), manager.getId());

        assertThat(dto.getMovementType()).isEqualTo(MovementType.ADJUSTMENT);
        assertThat(dto.getPreviousQuantity()).isEqualTo(100);
        assertThat(dto.getMovementQuantity()).isEqualTo(-5);
        assertThat(dto.getNewQuantity()).isEqualTo(95);
        assertThat(productRepository.findById(mouse.getId()).orElseThrow().getCurrentStock()).isEqualTo(95);
    }

    @Test
    @DisplayName("Invalid product ID fails without creating any movement")
    void invalidProductId_ThrowsNotFound() {
        assertThatThrownBy(() -> stockService.stockIn(StockInRequest.builder()
                .productId(999999L).quantity(10).build(), manager.getId()))
                .isInstanceOf(ResourceNotFoundException.class);

        assertThat(stockMovementRepository.count()).isZero();
    }

    @Test
    @DisplayName("Low-stock alert is created, deduplicated, transitioned to out-of-stock, and resolved on replenishment")
    void notificationLifecycle_WorksEndToEnd() {
        // Drop to 15 (<= reorderLevel 20) -> creates LOW_STOCK alert
        stockService.stockOut(StockOutRequest.builder()
                .productId(mouse.getId()).quantity(85).reason(StockOutReason.CUSTOMER_SALE).build(), manager.getId());

        List<Notification> afterFirstDrop = notificationRepository.findByProductIdAndResolvedFalse(mouse.getId());
        assertThat(afterFirstDrop).hasSize(1);
        assertThat(afterFirstDrop.get(0).getNotificationType()).isEqualTo(NotificationType.LOW_STOCK);
        assertThat(afterFirstDrop.get(0).getMessage()).contains("15");

        // Drop further to 10 (still LOW_STOCK) -> no duplicate alert created, message updated
        stockService.stockOut(StockOutRequest.builder()
                .productId(mouse.getId()).quantity(5).reason(StockOutReason.CUSTOMER_SALE).build(), manager.getId());
        List<Notification> afterSecondDrop = notificationRepository.findByProductIdAndResolvedFalse(mouse.getId());
        assertThat(afterSecondDrop).hasSize(1);
        assertThat(afterSecondDrop.get(0).getMessage()).contains("10");

        // Drop to 0 -> resolves LOW_STOCK, creates OUT_OF_STOCK
        stockService.stockOut(StockOutRequest.builder()
                .productId(mouse.getId()).quantity(10).reason(StockOutReason.CUSTOMER_SALE).build(), manager.getId());
        List<Notification> afterOutOfStock = notificationRepository.findByProductIdAndResolvedFalse(mouse.getId());
        assertThat(afterOutOfStock).hasSize(1);
        assertThat(afterOutOfStock.get(0).getNotificationType()).isEqualTo(NotificationType.OUT_OF_STOCK);

        // Replenish to 60 (> reorderLevel 20) -> resolves active alerts
        stockService.stockIn(StockInRequest.builder()
                .productId(mouse.getId()).quantity(60).build(), manager.getId());
        assertThat(notificationRepository.findByProductIdAndResolvedFalse(mouse.getId())).isEmpty();
        assertThat(notificationRepository.countByIsReadFalseAndResolvedFalse()).isZero();
    }
}

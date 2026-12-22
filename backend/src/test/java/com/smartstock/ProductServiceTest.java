package com.smartstock;

import com.smartstock.dto.product.ProductCreateRequest;
import com.smartstock.dto.product.ProductDto;
import com.smartstock.dto.product.ProductUpdateRequest;
import com.smartstock.entity.Category;
import com.smartstock.entity.Product;
import com.smartstock.entity.User;
import com.smartstock.enums.Role;
import com.smartstock.exception.ConflictException;
import com.smartstock.repository.*;
import com.smartstock.service.ProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class ProductServiceTest {

    @Autowired private ProductService productService;
    @Autowired private ProductRepository productRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private StockMovementRepository stockMovementRepository;
    @Autowired private NotificationRepository notificationRepository;

    private Category category;
    private User admin;

    @BeforeEach
    void setUp() {
        notificationRepository.deleteAll();
        stockMovementRepository.deleteAll();
        productRepository.deleteAll();
        categoryRepository.deleteAll();
        userRepository.deleteAll();

        admin = userRepository.save(User.builder()
                .fullName("Admin")
                .email("admin-prod@test.com")
                .password("$2a$12$dummyHashForTestingOnly1234567890123456789012")
                .role(Role.ADMIN)
                .active(true)
                .build());

        category = categoryRepository.save(Category.builder().name("Office").build());
    }

    @Test
    @DisplayName("Creating product with initial stock records opening movement and rejects duplicate SKU")
    void createProduct_OpeningMovementAndDuplicateSku() {
        ProductCreateRequest req = new ProductCreateRequest();
        req.setProductName("Thermal Printer");
        req.setSku("off-tp-01");
        req.setCategoryId(category.getId());
        req.setUnit("pcs");
        req.setInitialStock(12);
        req.setMinimumStock(5);
        req.setReorderLevel(15);
        req.setMaximumStock(100);
        req.setUnitCost(new BigDecimal("110.00"));
        req.setSellingPrice(new BigDecimal("199.00"));

        ProductDto created = productService.createProduct(req, admin.getId());
        assertThat(created.getSku()).isEqualTo("OFF-TP-01");
        assertThat(created.getCurrentStock()).isEqualTo(12);
        assertThat(stockMovementRepository.count()).isEqualTo(1);
        // 12 <= 15 reorder level -> low stock alert created automatically
        assertThat(notificationRepository.countByIsReadFalseAndResolvedFalse()).isEqualTo(1);

        // Duplicate SKU (case-insensitive) must be rejected
        assertThatThrownBy(() -> productService.createProduct(req, admin.getId()))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("Updating product metadata never alters currentStock directly")
    void updateProduct_PreservesStockBalance() {
        Product product = productRepository.save(Product.builder()
                .productName("Desk Lamp")
                .sku("DL-001")
                .category(category)
                .unit("pcs")
                .currentStock(42)
                .minimumStock(5)
                .reorderLevel(10)
                .maximumStock(200)
                .unitCost(new BigDecimal("20.00"))
                .sellingPrice(new BigDecimal("39.99"))
                .active(true)
                .build());

        ProductUpdateRequest update = new ProductUpdateRequest();
        update.setProductName("LED Desk Lamp Pro");
        update.setSku("DL-001");
        update.setCategoryId(category.getId());
        update.setUnit("pcs");
        update.setMinimumStock(8);
        update.setReorderLevel(12);
        update.setMaximumStock(250);
        update.setUnitCost(new BigDecimal("22.00"));
        update.setSellingPrice(new BigDecimal("44.99"));
        update.setActive(true);

        ProductDto updated = productService.updateProduct(product.getId(), update);
        assertThat(updated.getProductName()).isEqualTo("LED Desk Lamp Pro");
        assertThat(updated.getCurrentStock()).isEqualTo(42);
    }
}

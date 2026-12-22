package com.smartstock;

import com.smartstock.dto.stock.StockOutRequest;
import com.smartstock.entity.Category;
import com.smartstock.entity.Product;
import com.smartstock.entity.User;
import com.smartstock.enums.Role;
import com.smartstock.enums.StockOutReason;
import com.smartstock.exception.InsufficientStockException;
import com.smartstock.repository.*;
import com.smartstock.service.StockService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class StockConcurrencyTest {

    @Autowired private StockService stockService;
    @Autowired private ProductRepository productRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private StockMovementRepository stockMovementRepository;
    @Autowired private NotificationRepository notificationRepository;

    @Test
    @DisplayName("Concurrent stock-out operations never oversell or lose updates")
    void concurrentStockOut_PreventOverselling() throws InterruptedException {
        notificationRepository.deleteAll();
        stockMovementRepository.deleteAll();
        productRepository.deleteAll();
        categoryRepository.deleteAll();
        userRepository.deleteAll();

        User user = userRepository.save(User.builder()
                .fullName("Concurrent Tester")
                .email("concurrent@test.com")
                .password("$2a$12$dummyHashForTestingOnly1234567890123456789012")
                .role(Role.EMPLOYEE)
                .active(true)
                .build());

        Category cat = categoryRepository.save(Category.builder().name("Concurrent Cat").build());
        Product product = productRepository.save(Product.builder()
                .productName("Limited Edition Keyboard")
                .sku("LEK-CONC-001")
                .category(cat)
                .unit("pcs")
                .currentStock(50)
                .minimumStock(5)
                .reorderLevel(10)
                .maximumStock(200)
                .unitCost(new BigDecimal("40.00"))
                .sellingPrice(new BigDecimal("79.99"))
                .active(true)
                .build());

        int threadCount = 10;
        int qtyPerRequest = 10; // Total attempted = 100, available = 50 -> exactly 5 must succeed
        ExecutorService executor = Executors.newFixedThreadPool(threadCount);
        CountDownLatch readyLatch = new CountDownLatch(threadCount);
        CountDownLatch startLatch = new CountDownLatch(1);
        AtomicInteger succeeded = new AtomicInteger();
        AtomicInteger rejected = new AtomicInteger();
        List<Future<?>> futures = new ArrayList<>();

        for (int i = 0; i < threadCount; i++) {
            futures.add(executor.submit(() -> {
                readyLatch.countDown();
                try {
                    startLatch.await();
                    stockService.stockOut(StockOutRequest.builder()
                            .productId(product.getId())
                            .quantity(qtyPerRequest)
                            .reason(StockOutReason.CUSTOMER_SALE)
                            .build(), user.getId());
                    succeeded.incrementAndGet();
                } catch (InsufficientStockException ex) {
                    rejected.incrementAndGet();
                } catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                }
            }));
        }

        readyLatch.await(5, TimeUnit.SECONDS);
        startLatch.countDown();
        for (Future<?> f : futures) {
            try {
                f.get(10, TimeUnit.SECONDS);
            } catch (ExecutionException | TimeoutException e) {
                throw new AssertionError("Unexpected concurrency exception", e);
            }
        }
        executor.shutdown();

        Product reloaded = productRepository.findById(product.getId()).orElseThrow();
        assertThat(succeeded.get()).isEqualTo(5);
        assertThat(rejected.get()).isEqualTo(5);
        assertThat(reloaded.getCurrentStock()).isZero();
        assertThat(stockMovementRepository.count()).isEqualTo(5);
    }
}

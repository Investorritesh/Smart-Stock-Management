package com.smartstock;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartstock.dto.auth.LoginRequest;
import com.smartstock.dto.product.ProductCreateRequest;
import com.smartstock.dto.stock.StockAdjustmentRequest;
import com.smartstock.entity.Category;
import com.smartstock.entity.Product;
import com.smartstock.entity.User;
import com.smartstock.enums.AdjustmentReason;
import com.smartstock.enums.Role;
import com.smartstock.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthAndSecurityIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ProductRepository productRepository;
    @Autowired private StockMovementRepository stockMovementRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private Category category;
    private Product product;

    @BeforeEach
    void setUp() {
        notificationRepository.deleteAll();
        stockMovementRepository.deleteAll();
        productRepository.deleteAll();
        categoryRepository.deleteAll();
        userRepository.deleteAll();

        userRepository.save(User.builder()
                .fullName("Admin User")
                .email("admin@test.com")
                .password(passwordEncoder.encode("Admin@123"))
                .role(Role.ADMIN)
                .active(true)
                .build());

        userRepository.save(User.builder()
                .fullName("Employee User")
                .email("emp@test.com")
                .password(passwordEncoder.encode("Employee@123"))
                .role(Role.EMPLOYEE)
                .active(true)
                .build());

        category = categoryRepository.save(Category.builder().name("Hardware").build());
        product = productRepository.save(Product.builder()
                .productName("USB Hub")
                .sku("USB-001")
                .category(category)
                .unit("pcs")
                .currentStock(25)
                .minimumStock(5)
                .reorderLevel(10)
                .maximumStock(100)
                .unitCost(new BigDecimal("12.00"))
                .sellingPrice(new BigDecimal("24.00"))
                .active(true)
                .build());
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").exists())
                .andReturn();
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("Unauthenticated requests to protected endpoints return 401")
    void unauthenticatedAccess_Returns401() throws Exception {
        mockMvc.perform(get("/api/products")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/dashboard/summary")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/users")).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("EMPLOYEE cannot perform stock adjustment or manage users or create products")
    void employeeRoleRestrictions_Enforced() throws Exception {
        String empToken = loginAndGetToken("emp@test.com", "Employee@123");

        // Can read products
        mockMvc.perform(get("/api/products").header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk());

        // Cannot adjust stock
        StockAdjustmentRequest adj = StockAdjustmentRequest.builder()
                .productId(product.getId())
                .actualPhysicalStock(20)
                .reason(AdjustmentReason.DATA_CORRECTION)
                .build();
        mockMvc.perform(post("/api/stock/adjustment")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adj)))
                .andExpect(status().isForbidden());

        // Cannot list users
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());

        // Cannot create product
        ProductCreateRequest prodReq = new ProductCreateRequest();
        prodReq.setProductName("Unauthorized Item");
        prodReq.setSku("UNAUTH-1");
        prodReq.setCategoryId(category.getId());
        prodReq.setUnit("pcs");
        prodReq.setUnitCost(new BigDecimal("10.00"));
        prodReq.setSellingPrice(new BigDecimal("20.00"));
        mockMvc.perform(post("/api/products")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(prodReq)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("ADMIN can manage users and perform stock adjustments")
    void adminAccess_Allowed() throws Exception {
        String adminToken = loginAndGetToken("admin@test.com", "Admin@123");

        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(2));

        StockAdjustmentRequest adj = StockAdjustmentRequest.builder()
                .productId(product.getId())
                .actualPhysicalStock(30)
                .reason(AdjustmentReason.PHYSICAL_STOCK_VERIFICATION)
                .build();
        mockMvc.perform(post("/api/stock/adjustment")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adj)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.newQuantity").value(30));
    }

    @Test
    @DisplayName("Password hash is never exposed in /api/auth/me response")
    void authMe_DoesNotExposePassword() throws Exception {
        String adminToken = loginAndGetToken("admin@test.com", "Admin@123");
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("admin@test.com"))
                .andExpect(jsonPath("$.data.password").doesNotExist());
    }

    @Test
    @DisplayName("Dashboard, stock history, notifications, and CSV export endpoints respond cleanly")
    void coreEndpoints_SmokeTest() throws Exception {
        String adminToken = loginAndGetToken("admin@test.com", "Admin@123");

        // Perform one adjustment so history & dashboard contain data
        StockAdjustmentRequest adj = StockAdjustmentRequest.builder()
                .productId(product.getId())
                .actualPhysicalStock(8)
                .reason(AdjustmentReason.PHYSICAL_STOCK_VERIFICATION)
                .build();
        mockMvc.perform(post("/api/stock/adjustment")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adj)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/dashboard/summary").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalProducts").value(1))
                .andExpect(jsonPath("$.data.lowStockProducts").value(1));

        mockMvc.perform(get("/api/dashboard/stock-overview?months=6").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.monthlyTrends").isArray());

        mockMvc.perform(get("/api/dashboard/recent-activities?limit=5").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].movementType").value("ADJUSTMENT"));

        mockMvc.perform(get("/api/dashboard/low-stock").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].sku").value("USB-001"));

        mockMvc.perform(get("/api/stock/history?search=USB&page=0&size=10").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));

        mockMvc.perform(get("/api/notifications/unread-count").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount").value(1));

        mockMvc.perform(get("/api/notifications?activeOnly=true").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1));

        mockMvc.perform(get("/api/reports/export/csv?search=USB").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }
}

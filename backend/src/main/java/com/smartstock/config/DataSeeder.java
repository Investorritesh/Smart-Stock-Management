package com.smartstock.config;

import com.smartstock.entity.*;
import com.smartstock.enums.MovementType;
import com.smartstock.enums.Role;
import com.smartstock.repository.*;
import com.smartstock.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Development-only sample data seeder. Disabled in production unless explicitly enabled via SEED_DEMO_DATA=true.
 */
@Component
@Profile({"dev", "local"})
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            log.info("Database already seeded — skipping demo data initialization.");
            return;
        }

        log.info("Seeding development demo data for Smart Stock Management System...");

        User admin = userRepository.save(User.builder()
                .fullName("Aarav Mehta")
                .email("admin@smartstock.com")
                .password(passwordEncoder.encode("Admin@123"))
                .role(Role.ADMIN)
                .active(true)
                .build());

        User manager = userRepository.save(User.builder()
                .fullName("Priya Nair")
                .email("manager@smartstock.com")
                .password(passwordEncoder.encode("Manager@123"))
                .role(Role.MANAGER)
                .active(true)
                .build());

        User employee = userRepository.save(User.builder()
                .fullName("Daniel Brooks")
                .email("employee@smartstock.com")
                .password(passwordEncoder.encode("Employee@123"))
                .role(Role.EMPLOYEE)
                .active(true)
                .build());

        Category electronics = categoryRepository.save(Category.builder()
                .name("Electronics").description("Computers, peripherals, displays, and smart devices").build());
        Category office = categoryRepository.save(Category.builder()
                .name("Office Supplies").description("Paper products, stationery, and desk essentials").build());
        Category warehouse = categoryRepository.save(Category.builder()
                .name("Packaging & Shipping").description("Boxes, stretch wrap, labels, and tape").build());
        Category safety = categoryRepository.save(Category.builder()
                .name("Safety Equipment").description("Gloves, helmets, vests, and PPE kits").build());
        Category cables = categoryRepository.save(Category.builder()
                .name("Networking & Cables").description("Routers, switches, Ethernet cables, and adapters").build());
        Category furniture = categoryRepository.save(Category.builder()
                .name("Ergonomic Furniture").description("Chairs, standing desks, and monitor arms").build());

        Supplier techDist = supplierRepository.save(Supplier.builder()
                .supplierName("NovaTech Distribution")
                .contactPerson("Rohan Kulkarni")
                .email("orders@novatechdist.com")
                .phone("+1-555-234-8890")
                .address("410 Commerce Pkwy, Austin, TX")
                .build());

        Supplier packPro = supplierRepository.save(Supplier.builder()
                .supplierName("PackPro Logistics Supply")
                .contactPerson("Elena Gomez")
                .email("sales@packprosupply.com")
                .phone("+1-555-982-4411")
                .address("88 Industrial Blvd, Chicago, IL")
                .build());

        Supplier officeHub = supplierRepository.save(Supplier.builder()
                .supplierName("Apex Office Wholesale")
                .contactPerson("Marcus Chen")
                .email("wholesale@apexoffice.com")
                .phone("+1-555-311-7704")
                .address("225 Market Ave, Seattle, WA")
                .build());

        Supplier shieldGear = supplierRepository.save(Supplier.builder()
                .supplierName("ShieldGuard Industrial")
                .contactPerson("Hannah Patel")
                .email("support@shieldguard.io")
                .phone("+1-555-640-1129")
                .address("15 Foundry Ln, Detroit, MI")
                .build());

        List<Product> products = productRepository.saveAll(List.of(
                createProduct("Wireless Ergonomic Mouse", "ELEC-WM-001", "890100100001", electronics, "pcs", 120, 20, 300, 30, "18.50", "34.99"),
                createProduct("Mechanical Keyboard RGB", "ELEC-MK-002", "890100100002", electronics, "pcs", 8, 10, 150, 15, "52.00", "94.99"),
                createProduct("27\" 4K IPS Monitor", "ELEC-MN-003", "890100100003", electronics, "pcs", 34, 8, 80, 12, "245.00", "379.00"),
                createProduct("USB-C Docking Station", "ELEC-DK-004", "890100100004", electronics, "pcs", 0, 5, 100, 10, "78.00", "139.99"),
                createProduct("Barcode Handheld Scanner", "ELEC-BS-005", "890100100005", electronics, "pcs", 19, 5, 60, 10, "89.00", "149.00"),
                createProduct("A4 Copy Paper (500 Sheets)", "OFF-AP-101", "890100100101", office, "reams", 240, 50, 600, 80, "3.80", "6.99"),
                createProduct("Thermal Shipping Labels 4x6", "OFF-TL-102", "890100100102", office, "rolls", 14, 15, 250, 25, "7.25", "13.50"),
                createProduct("Gel Ink Pens (Box of 24)", "OFF-GP-103", "890100100103", office, "boxes", 65, 15, 200, 25, "6.40", "12.99"),
                createProduct("Corrugated Box 18x14x12", "PKG-CB-201", "890100100201", warehouse, "pcs", 410, 100, 1000, 150, "1.35", "2.80"),
                createProduct("Industrial Stretch Film 18\"", "PKG-SF-202", "890100100202", warehouse, "rolls", 11, 10, 120, 20, "14.20", "24.99"),
                createProduct("Packing Tape Heavy Duty", "PKG-PT-203", "890100100203", warehouse, "rolls", 185, 30, 500, 50, "2.10", "4.50"),
                createProduct("Nitrile Safety Gloves (L)", "SAF-SG-301", "890100100301", safety, "boxes", 0, 10, 200, 20, "9.80", "18.99"),
                createProduct("High-Vis Reflective Vest", "SAF-HV-302", "890100100302", safety, "pcs", 72, 15, 250, 25, "8.50", "16.00"),
                createProduct("Cat6 Ethernet Cable 10m", "NET-EC-401", "890100100401", cables, "pcs", 95, 20, 300, 30, "5.60", "12.49"),
                createProduct("24-Port Gigabit Switch", "NET-GS-402", "890100100402", cables, "pcs", 6, 4, 40, 8, "135.00", "219.00"),
                createProduct("Mesh Ergonomic Office Chair", "FRN-MC-501", "890100100501", furniture, "pcs", 22, 5, 60, 8, "165.00", "299.00")
        ));

        Instant now = Instant.now();

        // Seed realistic movements across the past 6 months for live dashboard charts
        seedMovement(products.get(0), techDist, MovementType.STOCK_IN, 0, 180, 180, "PO-2026-0811", "Stock Replenishment", "Initial quarterly purchase", admin, now.minus(145, ChronoUnit.DAYS));
        seedMovement(products.get(0), null, MovementType.STOCK_OUT, 180, -35, 145, "SO-2026-1022", "Customer Sale", "B2B fulfillment order", employee, now.minus(118, ChronoUnit.DAYS));
        seedMovement(products.get(0), null, MovementType.STOCK_OUT, 145, -20, 125, "SO-2026-1140", "Customer Sale", "Retail batch dispatch", employee, now.minus(82, ChronoUnit.DAYS));
        seedMovement(products.get(0), null, MovementType.ADJUSTMENT, 125, -5, 120, "ADJ-2026-009", "Physical Stock Verification", "Cycle count reconciliation", manager, now.minus(14, ChronoUnit.DAYS));

        seedMovement(products.get(1), techDist, MovementType.STOCK_IN, 0, 48, 48, "PO-2026-0842", "Stock Replenishment", "Mechanical keyboard shipment", manager, now.minus(135, ChronoUnit.DAYS));
        seedMovement(products.get(1), null, MovementType.STOCK_OUT, 48, -25, 23, "SO-2026-1208", "Customer Sale", "Engineering team upgrade", employee, now.minus(64, ChronoUnit.DAYS));
        seedMovement(products.get(1), null, MovementType.STOCK_OUT, 23, -15, 8, "SO-2026-1402", "Customer Sale", "Urgent client fulfillment", employee, now.minus(3, ChronoUnit.DAYS));

        seedMovement(products.get(2), techDist, MovementType.STOCK_IN, 0, 50, 50, "PO-2026-0910", "Stock Replenishment", "4K display pallet", admin, now.minus(110, ChronoUnit.DAYS));
        seedMovement(products.get(2), null, MovementType.STOCK_OUT, 50, -16, 34, "SO-2026-1315", "Internal Usage", "New office floor setup", manager, now.minus(40, ChronoUnit.DAYS));

        seedMovement(products.get(3), techDist, MovementType.STOCK_IN, 0, 30, 30, "PO-2026-0945", "Stock Replenishment", "Docking stations batch", manager, now.minus(98, ChronoUnit.DAYS));
        seedMovement(products.get(3), null, MovementType.STOCK_OUT, 30, -30, 0, "SO-2026-1410", "Customer Sale", "Enterprise laptop rollout", employee, now.minus(2, ChronoUnit.DAYS));

        seedMovement(products.get(5), officeHub, MovementType.STOCK_IN, 0, 320, 320, "PO-2026-0988", "Stock Replenishment", "Paper pallet delivery", manager, now.minus(75, ChronoUnit.DAYS));
        seedMovement(products.get(5), null, MovementType.STOCK_OUT, 320, -80, 240, "SO-2026-1366", "Internal Usage", "Monthly office distribution", employee, now.minus(22, ChronoUnit.DAYS));

        seedMovement(products.get(6), officeHub, MovementType.STOCK_IN, 0, 100, 100, "PO-2026-1002", "Stock Replenishment", "Thermal labels restock", admin, now.minus(60, ChronoUnit.DAYS));
        seedMovement(products.get(6), null, MovementType.STOCK_OUT, 100, -86, 14, "SO-2026-1409", "Internal Usage", "Peak fulfillment week", employee, now.minus(1, ChronoUnit.DAYS));

        seedMovement(products.get(8), packPro, MovementType.STOCK_IN, 0, 500, 500, "PO-2026-1015", "Stock Replenishment", "Bulk corrugated boxes", admin, now.minus(48, ChronoUnit.DAYS));
        seedMovement(products.get(8), null, MovementType.STOCK_OUT, 500, -90, 410, "SO-2026-1420", "Internal Usage", "Warehouse packing run", employee, now.minus(2, ChronoUnit.HOURS));

        seedMovement(products.get(9), packPro, MovementType.STOCK_IN, 0, 45, 45, "PO-2026-1044", "Stock Replenishment", "Pallet wrap supply", manager, now.minus(35, ChronoUnit.DAYS));
        seedMovement(products.get(9), null, MovementType.STOCK_OUT, 45, -34, 11, "SO-2026-1421", "Internal Usage", "Freight dispatch", employee, now.minus(4, ChronoUnit.DAYS));

        seedMovement(products.get(10), packPro, MovementType.STOCK_IN, 0, 120, 120, "PO-2026-1122", "Stock Replenishment", "Morning restock delivery", manager, now.minus(1, ChronoUnit.HOURS));
        seedMovement(products.get(11), shieldGear, MovementType.STOCK_IN, 0, 40, 40, "PO-2026-0891", "Stock Replenishment", "PPE replenishment", admin, now.minus(88, ChronoUnit.DAYS));
        seedMovement(products.get(11), null, MovementType.STOCK_OUT, 40, -40, 0, "SO-2026-1415", "Internal Usage", "Safety compliance issue", manager, now.minus(1, ChronoUnit.DAYS));

        seedMovement(products.get(14), techDist, MovementType.STOCK_IN, 0, 20, 20, "PO-2026-1077", "Stock Replenishment", "Network upgrade stock", admin, now.minus(28, ChronoUnit.DAYS));
        seedMovement(products.get(14), null, MovementType.STOCK_OUT, 20, -14, 6, "SO-2026-1418", "Customer Sale", "Branch office installation", employee, now.minus(3, ChronoUnit.DAYS));

        seedMovement(products.get(15), officeHub, MovementType.STOCK_IN, 0, 25, 25, "PO-2026-1095", "Stock Replenishment", "Ergonomic chair order", admin, now.minus(19, ChronoUnit.DAYS));
        seedMovement(products.get(15), null, MovementType.ADJUSTMENT, 25, -3, 22, "ADJ-2026-014", "Damaged Inventory Correction", "Transit frame damage removed", manager, now.minus(5, ChronoUnit.DAYS));

        // Generate real persistent low-stock & out-of-stock notifications from actual product balances
        for (Product product : products) {
            notificationService.evaluateStockAlerts(product);
        }

        log.info("Demo seed complete: 3 users, 6 categories, 4 suppliers, {} products.", products.size());
    }

    private Product createProduct(String name, String sku, String barcode, Category category, String unit,
                                  int current, int min, int max, int reorder, String cost, String price) {
        return Product.builder()
                .productName(name)
                .sku(sku)
                .barcode(barcode)
                .description(name + " — tracked warehouse inventory item managed via SmartStock.")
                .category(category)
                .unit(unit)
                .currentStock(current)
                .minimumStock(min)
                .maximumStock(max)
                .reorderLevel(reorder)
                .unitCost(new BigDecimal(cost))
                .sellingPrice(new BigDecimal(price))
                .active(true)
                .build();
    }

    private void seedMovement(Product product, Supplier supplier, MovementType type,
                              int prev, int delta, int next, String ref,
                              String reason, String remarks, User user, Instant createdAt) {
        StockMovement movement = StockMovement.builder()
                .product(product)
                .supplier(supplier)
                .movementType(type)
                .previousQuantity(prev)
                .movementQuantity(delta)
                .newQuantity(next)
                .unitCost(product.getUnitCost())
                .referenceNumber(ref)
                .reason(reason)
                .remarks(remarks)
                .performedBy(user)
                .createdAt(createdAt)
                .build();
        stockMovementRepository.save(movement);
    }
}

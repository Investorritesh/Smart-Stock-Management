package com.smartstock.repository;

import com.smartstock.entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);

    boolean existsByCategoryId(Long categoryId);

    long countByCategoryId(Long categoryId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p JOIN FETCH p.category WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);

    @Query("SELECT p FROM Product p JOIN FETCH p.category WHERE p.id = :id")
    Optional<Product> findByIdWithCategory(@Param("id") Long id);

    long countByActiveTrue();

    @Query("SELECT COALESCE(SUM(p.currentStock), 0) FROM Product p WHERE p.active = true")
    long sumTotalAvailableStock();

    @Query("SELECT COALESCE(SUM(p.currentStock * p.unitCost), 0) FROM Product p WHERE p.active = true")
    BigDecimal sumInventoryValue();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.active = true AND p.currentStock > 0 AND p.currentStock <= p.reorderLevel")
    long countLowStockProducts();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.active = true AND p.currentStock = 0")
    long countOutOfStockProducts();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.active = true AND p.currentStock > p.reorderLevel")
    long countInStockProducts();

    @Query("""
            SELECT p FROM Product p JOIN FETCH p.category
            WHERE p.active = true AND p.currentStock <= p.reorderLevel
            ORDER BY p.currentStock ASC, p.productName ASC
            """)
    List<Product> findLowStockAndOutOfStockProducts(Pageable pageable);

    @Query("""
            SELECT c.name, COUNT(p), COALESCE(SUM(p.currentStock), 0), COALESCE(SUM(p.currentStock * p.unitCost), 0)
            FROM Product p JOIN p.category c
            WHERE p.active = true
            GROUP BY c.id, c.name
            ORDER BY COALESCE(SUM(p.currentStock), 0) DESC
            """)
    List<Object[]> getCategoryStockDistribution();
}

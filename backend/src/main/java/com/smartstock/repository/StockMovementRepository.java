package com.smartstock.repository;

import com.smartstock.entity.StockMovement;
import com.smartstock.enums.MovementType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long>, JpaSpecificationExecutor<StockMovement> {

    @Query("""
            SELECT m FROM StockMovement m
            JOIN FETCH m.product p
            JOIN FETCH p.category
            LEFT JOIN FETCH m.supplier
            JOIN FETCH m.performedBy
            WHERE m.id = :id
            """)
    Optional<StockMovement> findByIdWithDetails(@Param("id") Long id);

    @Query("""
            SELECT m FROM StockMovement m
            JOIN FETCH m.product p
            LEFT JOIN FETCH m.supplier
            JOIN FETCH m.performedBy
            ORDER BY m.createdAt DESC
            """)
    List<StockMovement> findRecentMovements(Pageable pageable);

    @Query("""
            SELECT COALESCE(SUM(m.movementQuantity), 0)
            FROM StockMovement m
            WHERE m.movementType = :type AND m.createdAt >= :start AND m.createdAt < :end
            """)
    long sumQuantityByTypeAndDateRange(@Param("type") MovementType type,
                                       @Param("start") Instant start,
                                       @Param("end") Instant end);

    @Query("""
            SELECT m FROM StockMovement m
            WHERE m.createdAt >= :start
            ORDER BY m.createdAt ASC
            """)
    List<StockMovement> findMovementsSince(@Param("start") Instant start);

    boolean existsBySupplierId(Long supplierId);
}

package com.smartstock.repository;

import com.smartstock.entity.Notification;
import com.smartstock.enums.NotificationType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    boolean existsByProductIdAndNotificationTypeAndIsReadFalseAndResolvedFalse(
            Long productId, NotificationType notificationType);

    boolean existsByProductIdAndNotificationTypeAndResolvedFalse(
            Long productId, NotificationType notificationType);

    List<Notification> findByProductIdAndResolvedFalse(Long productId);

    List<Notification> findByProductIdAndNotificationTypeAndResolvedFalse(
            Long productId, NotificationType notificationType);

    @Query("""
            SELECT n FROM Notification n
            JOIN FETCH n.product p
            JOIN FETCH p.category
            WHERE n.id = :id
            """)
    Optional<Notification> findByIdWithProduct(@Param("id") Long id);

    @Query(value = """
            SELECT n FROM Notification n
            JOIN FETCH n.product p
            JOIN FETCH p.category
            WHERE (:unreadOnly = false OR n.isRead = false)
              AND (:activeOnly = false OR n.resolved = false)
            ORDER BY n.resolved ASC, n.isRead ASC, n.createdAt DESC
            """,
            countQuery = """
            SELECT COUNT(n) FROM Notification n
            WHERE (:unreadOnly = false OR n.isRead = false)
              AND (:activeOnly = false OR n.resolved = false)
            """)
    Page<Notification> findAllWithFilters(@Param("unreadOnly") boolean unreadOnly,
                                          @Param("activeOnly") boolean activeOnly,
                                          Pageable pageable);

    long countByIsReadFalseAndResolvedFalse();

    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true WHERE n.isRead = false")
    int markAllAsRead();

    @Modifying
    @Query("UPDATE Notification n SET n.resolved = true, n.resolvedAt = :now, n.isRead = true WHERE n.product.id = :productId AND n.resolved = false")
    int resolveAllForProduct(@Param("productId") Long productId, @Param("now") Instant now);
}

package com.smartstock.service.impl;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.notification.NotificationDto;
import com.smartstock.entity.Notification;
import com.smartstock.entity.Product;
import com.smartstock.enums.NotificationType;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.NotificationRepository;
import com.smartstock.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;

    @Override
    @Transactional
    public void evaluateStockAlerts(Product product) {
        if (!Boolean.TRUE.equals(product.getActive())) {
            notificationRepository.resolveAllForProduct(product.getId(), Instant.now());
            return;
        }

        int stock = product.getCurrentStock();
        int reorderLevel = product.getReorderLevel();
        Instant now = Instant.now();

        if (stock <= 0) {
            // Resolve any older LOW_STOCK alerts when transitioning to OUT_OF_STOCK
            resolveType(product.getId(), NotificationType.LOW_STOCK, now);
            // Avoid creating duplicate active alerts for the same product + condition
            if (!notificationRepository.existsByProductIdAndNotificationTypeAndResolvedFalse(
                    product.getId(), NotificationType.OUT_OF_STOCK)) {
                Notification alert = Notification.builder()
                        .product(product)
                        .title("Out of Stock Alert: " + product.getProductName())
                        .message("Out of Stock Alert: " + product.getProductName()
                                + " (SKU: " + product.getSku() + ") has 0 " + product.getUnit() + " remaining.")
                        .notificationType(NotificationType.OUT_OF_STOCK)
                        .isRead(false)
                        .resolved(false)
                        .build();
                notificationRepository.save(alert);
                log.info("Created OUT_OF_STOCK notification for product {}", product.getSku());
            }
        } else if (stock <= reorderLevel) {
            // Resolve any older OUT_OF_STOCK alerts when stock rises above 0 but stays <= reorder level
            resolveType(product.getId(), NotificationType.OUT_OF_STOCK, now);
            List<Notification> existingLow = notificationRepository
                    .findByProductIdAndNotificationTypeAndResolvedFalse(product.getId(), NotificationType.LOW_STOCK);
            if (existingLow.isEmpty()) {
                Notification alert = Notification.builder()
                        .product(product)
                        .title("Low Stock Warning: " + product.getProductName())
                        .message("Low Stock Warning: " + product.getProductName()
                                + " has only " + stock + " " + product.getUnit()
                                + " remaining (reorder level: " + reorderLevel + ").")
                        .notificationType(NotificationType.LOW_STOCK)
                        .isRead(false)
                        .resolved(false)
                        .build();
                notificationRepository.save(alert);
                log.info("Created LOW_STOCK notification for product {}", product.getSku());
            } else {
                // Keep existing active alert message accurate without duplicating unread rows
                Notification active = existingLow.get(0);
                active.setMessage("Low Stock Warning: " + product.getProductName()
                        + " has only " + stock + " " + product.getUnit()
                        + " remaining (reorder level: " + reorderLevel + ").");
                notificationRepository.save(active);
            }
        } else {
            // Stock replenished above reorder level -> resolve all active alerts for this product
            int resolved = notificationRepository.resolveAllForProduct(product.getId(), now);
            if (resolved > 0) {
                log.info("Resolved {} alert(s) for replenished product {}", resolved, product.getSku());
            }
        }
    }

    private void resolveType(Long productId, NotificationType type, Instant now) {
        List<Notification> list = notificationRepository
                .findByProductIdAndNotificationTypeAndResolvedFalse(productId, type);
        for (Notification n : list) {
            n.setResolved(true);
            n.setResolvedAt(now);
            n.setIsRead(true);
        }
        if (!list.isEmpty()) {
            notificationRepository.saveAll(list);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<NotificationDto> listNotifications(boolean unreadOnly, boolean activeOnly, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        Page<Notification> result = notificationRepository.findAllWithFilters(
                unreadOnly, activeOnly, PageRequest.of(Math.max(page, 0), safeSize));
        return PageResponse.from(result.map(NotificationDto::fromEntity));
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnreadCount() {
        return notificationRepository.countByIsReadFalseAndResolvedFalse();
    }

    @Override
    @Transactional
    public NotificationDto markAsRead(Long id) {
        Notification notification = notificationRepository.findByIdWithProduct(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found with id: " + id));
        notification.setIsRead(true);
        return NotificationDto.fromEntity(notificationRepository.save(notification));
    }

    @Override
    @Transactional
    public int markAllAsRead() {
        return notificationRepository.markAllAsRead();
    }
}

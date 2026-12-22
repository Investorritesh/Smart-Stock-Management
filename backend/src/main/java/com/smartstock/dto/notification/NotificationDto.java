package com.smartstock.dto.notification;

import com.smartstock.entity.Notification;
import com.smartstock.enums.NotificationType;
import lombok.*;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationDto {
    private Long id;
    private Long productId;
    private String productName;
    private String sku;
    private String categoryName;
    private Integer currentStock;
    private Integer reorderLevel;
    private String title;
    private String message;
    private NotificationType notificationType;
    private Boolean isRead;
    private Boolean resolved;
    private Instant resolvedAt;
    private Instant createdAt;

    public static NotificationDto fromEntity(Notification n) {
        return NotificationDto.builder()
                .id(n.getId())
                .productId(n.getProduct().getId())
                .productName(n.getProduct().getProductName())
                .sku(n.getProduct().getSku())
                .categoryName(n.getProduct().getCategory().getName())
                .currentStock(n.getProduct().getCurrentStock())
                .reorderLevel(n.getProduct().getReorderLevel())
                .title(n.getTitle())
                .message(n.getMessage())
                .notificationType(n.getNotificationType())
                .isRead(n.getIsRead())
                .resolved(n.getResolved())
                .resolvedAt(n.getResolvedAt())
                .createdAt(n.getCreatedAt())
                .build();
    }
}

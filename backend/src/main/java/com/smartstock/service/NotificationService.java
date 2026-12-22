package com.smartstock.service;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.notification.NotificationDto;
import com.smartstock.entity.Product;

public interface NotificationService {
    void evaluateStockAlerts(Product product);
    PageResponse<NotificationDto> listNotifications(boolean unreadOnly, boolean activeOnly, int page, int size);
    long getUnreadCount();
    NotificationDto markAsRead(Long id);
    int markAllAsRead();
}

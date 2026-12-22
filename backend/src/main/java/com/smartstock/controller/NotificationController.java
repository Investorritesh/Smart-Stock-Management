package com.smartstock.controller;

import com.smartstock.dto.ApiResponse;
import com.smartstock.dto.PageResponse;
import com.smartstock.dto.notification.NotificationDto;
import com.smartstock.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Persistent low-stock and out-of-stock alert center")
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    @Operation(summary = "List low-stock and out-of-stock notifications")
    public ResponseEntity<ApiResponse<PageResponse<NotificationDto>>> listNotifications(
            @RequestParam(defaultValue = "false") boolean unreadOnly,
            @RequestParam(defaultValue = "false") boolean activeOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                notificationService.listNotifications(unreadOnly, activeOnly, page, size)));
    }

    @GetMapping("/unread-count")
    @Operation(summary = "Get count of active unread stock alerts")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getUnreadCount() {
        return ResponseEntity.ok(ApiResponse.ok(
                Map.of("unreadCount", notificationService.getUnreadCount())));
    }

    @PutMapping("/{id}/read")
    @Operation(summary = "Mark a notification as read")
    public ResponseEntity<ApiResponse<NotificationDto>> markAsRead(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Notification marked as read",
                notificationService.markAsRead(id)));
    }

    @PutMapping("/read-all")
    @Operation(summary = "Mark all notifications as read")
    public ResponseEntity<ApiResponse<Map<String, Integer>>> markAllAsRead() {
        int updated = notificationService.markAllAsRead();
        return ResponseEntity.ok(ApiResponse.ok("All notifications marked as read",
                Map.of("updatedCount", updated)));
    }
}

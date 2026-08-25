package startup.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import startup.backend.dto.NotificationResponse;
import startup.backend.service.NotificationService;
import startup.backend.util.CurrentUserResolver;

import java.util.List;

@RestController
@RequestMapping("/ticket-tasks/notifications")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
public class NotificationController {

    private final NotificationService notificationService;
    private final CurrentUserResolver currentUserResolver;

    /**
     * GET /ticket-tasks/notifications
     */
    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getMyNotifications() {
        Long userId = currentUserResolver.getCurrentUserId();

        return ResponseEntity.ok(
                notificationService.getUserNotifications(userId)
        );
    }

    /**
     * GET /ticket-tasks/notifications/unread
     */
    @GetMapping("/unread")
    public ResponseEntity<List<NotificationResponse>> getUnreadNotifications() {

        Long userId = currentUserResolver.getCurrentUserId();
        return ResponseEntity.ok(
                notificationService.getUnreadNotifications(userId)
        );
    }

    /**
     * PUT /ticket-tasks/notifications/{id}/read
     */
    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id) {

        Long userId = currentUserResolver.getCurrentUserId();

        notificationService.markAsRead(id, userId);

        return ResponseEntity.ok().build();
    }
}
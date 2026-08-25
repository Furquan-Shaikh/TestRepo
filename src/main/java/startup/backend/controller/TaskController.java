package startup.backend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import startup.backend.dto.CreateTaskRequest;
import startup.backend.dto.TaskResponse;
import startup.backend.service.TaskService;
import startup.backend.util.CurrentUserResolver;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/ticket-tasks")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
public class TaskController {

    private final TaskService taskService;
    private final CurrentUserResolver currentUserResolver;

    // ---------------- GET TASKS ASSIGNED TO ME ----------------
    // Registered above /{id} so "assigned-to-me" is never mistaken for a Long path variable.

    @GetMapping("/assigned-to-me")
    public ResponseEntity<List<TaskResponse>> getMyTasks() {
        Long userId = currentUserResolver.getCurrentUserId();
        return ResponseEntity.ok(taskService.getTasksAssignedToUser(userId));
    }

    // ---------------- CREATE ----------------

    @PostMapping
    public ResponseEntity<TaskResponse> createTask(
            @Valid @RequestBody CreateTaskRequest request) {

        Long userId = currentUserResolver.getCurrentUserId();

        TaskResponse response = taskService.createTask(request, userId);

        return ResponseEntity.ok(response);
    }

    // ---------------- GET BY ID ----------------

    @GetMapping("/{id}")
    public ResponseEntity<TaskResponse> getTask(@PathVariable Long id) {
        return ResponseEntity.ok(taskService.getTaskById(id));
    }

    // ---------------- GET CHILD TASKS ----------------

    @GetMapping(params = "parentId")
    public ResponseEntity<List<TaskResponse>> getChildTasks(
            @RequestParam Long parentId) {

        return ResponseEntity.ok(taskService.getChildTasks(parentId));
    }

    // ---------------- GET ROOT TASKS ----------------

    @GetMapping(params = "root")
    public ResponseEntity<List<TaskResponse>> getRootTasks(
            @RequestParam Boolean root) {

        if (Boolean.TRUE.equals(root)) {
            return ResponseEntity.ok(taskService.getRootTasks());
        }

        return ResponseEntity.badRequest().build();
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TaskResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {

        String status = body.get("status");
        long taskId = Long.parseLong(body.get("taskId"));

        if (status == null || status.isBlank()) {
            return ResponseEntity.badRequest().build();
        }

        TaskResponse response = taskService.updateTaskStatus(id, taskId, status);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/assign")
    public ResponseEntity<TaskResponse> assignTask(
            @PathVariable Long id,
            @RequestBody Map<String, Long> body) {

        Long assignedTo = body.get("assignedTo");

        if (assignedTo == null) {
            return ResponseEntity.badRequest().build();
        }

        TaskResponse response = taskService.assignTask(id, assignedTo);

        return ResponseEntity.ok(response);
    }
}
package startup.backend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import startup.backend.client.AuthServiceClient;
import startup.backend.dto.ApiResponse;
import startup.backend.dto.UserResponse;

import java.util.List;

@RestController
@RequestMapping("/ticket-tasks/users")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:4200")
public class TeamController {

    private final AuthServiceClient authServiceClient;

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        ApiResponse<List<UserResponse>> response = authServiceClient.getAllUsers();
        return ResponseEntity.ok(response.getData());
    }
}
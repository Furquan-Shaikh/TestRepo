package edutech.backend.dto;

import lombok.Data;

import java.util.List;
@Data
public class AuthValidationResponse {

    private Long userId;
    private String username;
    private List<String> roles;
    private boolean valid;
}

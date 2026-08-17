package edutech.backend.dto;

import lombok.Data;

@Data
public class GenerateTokenRequest {

      private String email;

    private Long userId;

    private String role;

}
package edutech.backend.dto;

import lombok.Data;

@Data
public class ClientHrLoginRequest {
    private String email;
    private String clientCode;
    private String password;
}

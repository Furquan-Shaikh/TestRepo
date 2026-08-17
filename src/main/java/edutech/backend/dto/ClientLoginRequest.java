package edutech.backend.dto;

import lombok.Data;

@Data
public class ClientLoginRequest {

    private String email;
    private String password;
    private String clientCode;
}
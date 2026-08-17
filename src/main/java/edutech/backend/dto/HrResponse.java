package edutech.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class HrResponse {

    private int code;
    private boolean success;
    private String message;
    private Object data;
//    private String token;
//    private String role;
}
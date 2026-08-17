package edutech.backend.controller;

import edutech.backend.dto.ClientHrSignupRequest;
import edutech.backend.dto.HrResponse;
import edutech.backend.service.ClientHrService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/hr")
@RequiredArgsConstructor
public class ClientHrController {

    private final ClientHrService clientHrService;

    @PostMapping("/signup")
    public HrResponse signup(@RequestBody ClientHrSignupRequest request) {
        return clientHrService.signup(request);
    }

//    @PostMapping("/login")
//    public HrResponse login(@RequestBody ClientHrLoginRequest request) {
//        return clientHrService.login(request);
//

}

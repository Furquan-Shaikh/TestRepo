package edutech.backend.controller;

import edutech.backend.dto.ApiResponse;
import edutech.backend.dto.ClientLoginRequest;
import edutech.backend.dto.ClientSignupRequest;
import edutech.backend.entity.Client;
import edutech.backend.entity.Role;
import edutech.backend.entity.RoleName;
import edutech.backend.repository.ClientRepository;
import edutech.backend.service.ClientService;
import edutech.backend.util.JwtTokenUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;

@RestController
@RequestMapping("/api/client")
@RequiredArgsConstructor
public class ClientController {

    private final ClientService clientService;
    private final JwtTokenUtil jwtTokenUtil;




    @PostMapping(value = "/register", consumes = {"multipart/form-data"})
    public ResponseEntity<ApiResponse<Map<String, String>>> registerClient(
            @RequestParam("companyName") String companyName,
            @RequestParam("email") String email,
            @RequestParam("mobileNumber") String mobileNumber,
            @RequestParam("password") String password,
            @RequestParam("domain") String domain,
            @RequestParam("address") String address,
            @RequestParam("country") String country,
            @RequestParam("state") String state,
            @RequestParam("postalCode") String postalCode,
//            @RequestParam("certificateFile") MultipartFile certificateFile,
//            @RequestParam("logoFile") MultipartFile logoFile
            @RequestParam(value = "certificateFile", required = false) MultipartFile certificateFile,
            @RequestParam(value = "logoFile", required = false) MultipartFile logoFile
    ) {
        ClientSignupRequest request = new ClientSignupRequest();
        request.setCompanyName(companyName);
        request.setEmail(email);
        request.setMobileNumber(mobileNumber);
        request.setPassword(password);
        request.setDomain(domain);
        request.setAddress(address);
        request.setCountry(country);
        request.setState(state);
        request.setPostalCode(postalCode);
        request.setCertificateFile(certificateFile);
        request.setLogoFile(logoFile);

        ApiResponse<Map<String, String>> response = clientService.registerClient(request);
        return ResponseEntity.status(response.getCode()).body(response);
    }

//    @PostMapping("/login")
//    public ResponseEntity<ApiResponse<Map<String, String>>> loginClient(
//            @RequestBody ClientLoginRequest request) {
//
//        return ResponseEntity.ok(clientService.loginClient(request));
//    }






}
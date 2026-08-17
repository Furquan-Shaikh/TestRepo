package edutech.backend.controller;

import edutech.backend.dto.*;
import edutech.backend.entity.Client;
import edutech.backend.entity.ClientHr;
import edutech.backend.entity.Role;
import edutech.backend.entity.RoleName;
import edutech.backend.exception.CustomException;
import edutech.backend.exception.InvalidCredentialsException;
import edutech.backend.repository.ClientHrRepository;
import edutech.backend.repository.ClientRepository;
import edutech.backend.service.AuthServiceImpl;
import edutech.backend.util.JwtTokenUtil;
import edutech.backend.util.MessageConstant;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RequiredArgsConstructor
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthServiceImpl authServiceImpl;
    private final JwtTokenUtil jwtTokenUtil;
    @Autowired
    private final PasswordEncoder passwordEncoder;
    private final ClientRepository clientRepository;
    private final ClientHrRepository clientHrRepository;


    @PostMapping("/register")
    public ResponseEntity<ApiResponse<Map<String, String>>> registerUser(@RequestBody SignupRequest signupRequest) {
        try {
            ApiResponse<Map<String, String>> response = authServiceImpl.registerUser(signupRequest);
            return ResponseEntity.status(response.getCode()).body(response);
        } catch (Exception e) {
            ApiResponse<Map<String, String>> errorResponse = ApiResponse.error(
                    MessageConstant.REGISTRATION_FAILED + e.getMessage(),
                    HttpStatus.INTERNAL_SERVER_ERROR.value()
            );
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<Map<String, String>>> authenticateUser(@RequestBody LoginRequest loginRequest) {
        try {
            ApiResponse<Map<String, String>> response = authServiceImpl.authenticateUser(loginRequest);
            return ResponseEntity.status(HttpStatus.OK).body(response);
        } catch (InvalidCredentialsException e) {
            ApiResponse<Map<String, String>> errorResponse = ApiResponse.error(
                    e.getMessage(),
                    e.getStatus().value()
            );
            return ResponseEntity.status(e.getStatus()).body(errorResponse);
        } catch (Exception e) {
            ApiResponse<Map<String, String>> errorResponse = ApiResponse.error(
                    MessageConstant.AUTHENTICATION_FAILED + e.getMessage(),
                    HttpStatus.UNAUTHORIZED.value()
            );
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(errorResponse);
        }
    }

    @PostMapping("/refresh-token")
    public ResponseEntity<ApiResponse<Map<String, String>>> refreshAccessToken(@RequestBody Map<String, String> request) {
        try {
            String refreshToken = request.get("refreshToken");
            ApiResponse<Map<String, String>> response = authServiceImpl.refreshAccessToken(refreshToken);
            return ResponseEntity.status(HttpStatus.OK).body(response);
        } catch (Exception e) {
            ApiResponse<Map<String, String>> errorResponse = ApiResponse.error(
                    "Failed to refresh token: " + e.getMessage(),
                    HttpStatus.BAD_REQUEST.value()
            );
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
        }
    }

    @PostMapping("/google")
    public ApiResponse<Map<String, String>> authenticateWithGoogle(@RequestBody Map<String, String> request) {
        String googleToken = request.get("googleToken");
        if (googleToken == null || googleToken.isEmpty()) {
            throw new CustomException("Google token is missing");
        }
        return authServiceImpl.authenticateWithGoogle(googleToken);
    }

    // =====================================================
    // ✅ LOGIN CLIENT
    // =====================================================

    @PostMapping("/login-client")
    public Map<String, String> loginClient(@RequestBody ClientLoginRequest request) {

        Optional<Client> optionalClient =
                clientRepository.findByClientCodeAndEmail(
                        request.getClientCode(),
                        request.getEmail()
                );

        if (optionalClient.isEmpty()) {
            throw new InvalidCredentialsException(
                    "Invalid Client ID or Email",
                    HttpStatus.NOT_FOUND
            );
        }

//        Client client = optionalClient.get();
//
//        if (!passwordEncoder.matches(request.getPassword(), client.getPassword())) {
//            throw new RuntimeException("Invalid Password");
//        }

        Client client = optionalClient.get();


        boolean matched = passwordEncoder.matches(
                request.getPassword(),
                client.getPassword()
        );

        System.out.println("Password Matched = " + matched);
        System.out.println("================================");
        if (!matched) {
            throw new InvalidCredentialsException(
                    "Invalid Password",
                    HttpStatus.UNAUTHORIZED
            );
        }

        Role role = new Role();
        role.setName(RoleName.valueOf(client.getRole()));
        Set<Role> roles = Set.of(role);

        // ✅ email already used as subject — no change needed here
        String token = jwtTokenUtil.generateToken(
                client.getEmail(),
                client.getId(),
                roles
        );



        String encoded = passwordEncoder.encode("123456");

        System.out.println(encoded);

        System.out.println(
                passwordEncoder.matches(
                        "123456",
                        encoded
                )
        );



        Map<String, String> response = new HashMap<>();
        response.put("token", token);
        response.put("clientCode", client.getClientCode());

        return response;
    }

    // ========================
    // HR LOGIN
    // ========================

    @PostMapping("/login-hr")
    public ClientHrResponse<Map<String, String>> loginHr(@RequestBody ClientHrLoginRequest request) {
        try {
            Optional<ClientHr> optionalHr = clientHrRepository
                    .findByEmailAndClient_ClientCode(request.getEmail(), request.getClientCode());

            if (optionalHr.isEmpty()) {
                return new ClientHrResponse<>(404, false, "HR not found", null);
            }

            ClientHr hr = optionalHr.get();

            if (!passwordEncoder.matches(request.getPassword(), hr.getPassword())) {
                return new ClientHrResponse<>(401, false, "Invalid Password", null);
            }

            Role role = new Role();
            role.setName(RoleName.ROLE_ORG);
            Set<Role> roles = Set.of(role);

            // ✅ email already used as subject — no change needed here
            String token = jwtTokenUtil.generateToken(hr.getEmail(), hr.getId(), roles);

            Map<String, String> data = new HashMap<>();
            data.put("token", token);
            data.put("clientCode", hr.getClientCode());
            data.put("companyName", hr.getCompanyName());
            data.put("role", "ROLE_ORG");

            return new ClientHrResponse<>(200, true, "HR Login Successful", data);

        } catch (Exception e) {
            e.printStackTrace();
            return new ClientHrResponse<>(500, false, "Internal Server Error: " + e.getMessage(), null);
        }
    }

    // ========================
    // HR by Email
    // ========================

    @PostMapping("/hr/email")
    public ClientHrResponse<Map<String, String>> getHrByEmail(@RequestBody Map<String, String> request) {
        String email = request.get("email");

        Optional<ClientHr> optionalHr = clientHrRepository.findByEmail(email);

        if (optionalHr.isEmpty()) {
            return new ClientHrResponse<>(404, false, "HR not found", null);
        }

        ClientHr hr = optionalHr.get();

        Map<String, String> data = new HashMap<>();
        data.put("clientCode", hr.getClientCode());
        data.put("companyName", hr.getCompanyName());
        data.put("role", "ROLE_ORG");

        return new ClientHrResponse<>(200, true, "HR info retrieved", data);
    }

    @GetMapping("/internal/auth/validate")
    public AuthValidationResponse validateToken(
            @RequestHeader("Authorization") String token) {

        String jwt = token.replace("Bearer ", "");
        AuthValidationResponse response = new AuthValidationResponse();

        try {
            String username = jwtTokenUtil.extractUsername(jwt);
            boolean valid = jwtTokenUtil.validateToken(jwt, username);
            response.setValid(valid);
            response.setUsername(username);
        } catch (Exception e) {
            response.setValid(false);
        }

        return response;
    }

    // ✅ FIX: Use email (not username) as JWT subject for employee tokens
    @PostMapping("/generate-token")
    public Map<String, String> generateToken(@RequestBody GenerateTokenRequest request) {

        Role role = new Role();
        try {
            role.setName(RoleName.valueOf(request.getRole()));
        } catch (IllegalArgumentException e) {
            throw new CustomException("Invalid role: " + request.getRole());
        }

        Set<Role> roles = new HashSet<>();
        roles.add(role);

        // ✅ Use email as JWT subject so client service can look up employee by email
        String token = jwtTokenUtil.generateToken(
                request.getEmail(),        // ✅ was request.getUsername()
                request.getUserId(),
                roles
        );

        Map<String, String> response = new HashMap<>();
        response.put("token", token);

        return response;
    }
}
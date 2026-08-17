package edutech.backend.service;

import edutech.backend.dto.ClientHrSignupRequest;
import edutech.backend.dto.HrResponse;
import edutech.backend.entity.Client;
import edutech.backend.entity.ClientHr;
import edutech.backend.repository.ClientHrRepository;
import edutech.backend.repository.ClientRepository;
import edutech.backend.util.JwtTokenUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ClientHrServiceImpl implements ClientHrService {

    private final ClientHrRepository clientHrRepository;
    private final ClientRepository clientRepository;
    private final PasswordEncoder passwordEncoder;
   private final JwtTokenUtil jwtTokenUtil;

    // ========================
    // HR SIGNUP
    // ========================
    @Override
    public HrResponse signup(ClientHrSignupRequest request) {

        Optional<Client> optionalClient =
                clientRepository.findByClientCode(request.getClientCode());

        if (optionalClient.isEmpty()) {
            return new HrResponse(
                    404,
                    false,
                    "Invalid Client Code. Company not found.",
                    null
            );
        }

        Client client = optionalClient.get();

        if (clientHrRepository
                .findByEmailAndClient_Id(request.getEmail(), client.getId())
                .isPresent()) {

            return new HrResponse(
                    400,
                    false,
                    "HR already exists for this company",
                    null
            );
        }

        ClientHr hr = ClientHr.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .clientCode(client.getClientCode())        // ✅ from client table
                .companyName(client.getCompanyName())
                .client(client)
                .build();

        clientHrRepository.save(hr);

        return new HrResponse(
                200,
                true,
                "HR Registration Successful",   // ✅ Updated message
                null
        );
    }

    // ========================
    // HR LOGIN
    // ========================
//
//    @Override
//    public HrResponse login(ClientHrLoginRequest request) {
//
//        // 1️⃣ Check client by clientCode
//        Optional<Client> optionalClient =
//                clientRepository.findByClientCode(request.getClientCode());
//
//        if (optionalClient.isEmpty()) {
//            return new HrResponse(404, false, "Invalid Client Code", null);
//        }
//
//        Client client = optionalClient.get();
//
//        // 2️⃣ Find HR by email + clientId
//        Optional<ClientHr> optionalHr =
//                clientHrRepository.findByEmailAndClient_Id(
//                        request.getEmail(),
//                        client.getId()
//                );
//
//        if (optionalHr.isEmpty()) {
//            return new HrResponse(404, false, "HR not found", null);
//        }
//
//        ClientHr hr = optionalHr.get();
//
//        // 3️⃣ Validate password
//        if (!passwordEncoder.matches(request.getPassword(), hr.getPassword())) {
//            return new HrResponse(401, false, "Invalid credentials", null);
//        }
//
//        // 4️⃣ Generate JWT Token
//
//
//        Role hrRole = new Role();
//        hrRole.setName(RoleName.ROLE_ORG);
//
//        Set<Role> roles = Set.of(hrRole);
//
//
//
//        return new HrResponse(
//
//        );
//    }


}
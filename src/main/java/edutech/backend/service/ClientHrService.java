package edutech.backend.service;

import edutech.backend.dto.ClientHrSignupRequest;
import edutech.backend.dto.HrResponse;

public interface ClientHrService {

    HrResponse signup(ClientHrSignupRequest request);

//    HrResponse login(ClientHrLoginRequest request);
}
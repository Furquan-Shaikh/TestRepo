package edutech.backend.service;

import edutech.backend.entity.Client;
import edutech.backend.entity.ClientHr;
import edutech.backend.entity.User;
import edutech.backend.repository.ClientHrRepository;
import edutech.backend.repository.ClientRepository;
import edutech.backend.repository.UserRepository;
import edutech.backend.security.CustomUserDetails;
import edutech.backend.util.MessageConstant;
import lombok.AllArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@AllArgsConstructor
@Service
public class CustomUserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;
    private final ClientRepository clientRepository;           // ✅ Added
    private final ClientHrRepository clientHrRepository;       // ✅ Added

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {

        // 1. Check users table (email, username, mobileNo)
        Optional<User> user = userRepository.findByEmail(identifier)
                .or(() -> userRepository.findByUsername(identifier))
                .or(() -> userRepository.findByMobileNo(identifier));
        if (user.isPresent()) {
            return new CustomUserDetails(user.get());
        }

        // 2. Check clients table (ROLE_ORG)
        Optional<Client> client = clientRepository.findByEmail(identifier);
        if (client.isPresent()) {
            return new CustomUserDetails(client.get());
        }

        // 3. Check client_hr table
        Optional<ClientHr> hr = clientHrRepository.findByEmail(identifier);
        if (hr.isPresent()) {
            return new CustomUserDetails(hr.get());
        }

        throw new UsernameNotFoundException(
                MessageConstant.USER_NOT_FOUND_WITH_IDENTIFIER + identifier);
    }
}
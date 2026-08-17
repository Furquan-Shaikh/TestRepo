package edutech.backend.repository;

import edutech.backend.entity.ClientHr;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
@Repository
public interface ClientHrRepository extends JpaRepository<ClientHr, Long> {
    Optional<ClientHr> findByEmailAndClient_Id(String email, Long clientId);
    Optional<ClientHr> findByEmail(String email);
    Optional<ClientHr> findByEmailAndClient_ClientCode(
            String email,
            String clientCode
    );

}

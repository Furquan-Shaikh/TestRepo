package edutech.backend.security;

import edutech.backend.entity.Role;
import edutech.backend.entity.User;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

public class CustomUserDetails implements UserDetails {

    @Getter
    private final Long id;

    private final String username;

    @Getter
    private final String email;                // ✅ Added

    private final String password;

    private final Collection<? extends GrantedAuthority> authorities;

    @Getter
    private final Set<Role> roles;

    // ✅ Original constructor for User entity
    public CustomUserDetails(User user) {
        this.id = user.getId();
        this.username = user.getUsername();
        this.email = user.getEmail();          // ✅ Added
        this.password = user.getPassword();
        this.roles = user.getRoles();
        this.authorities = user.getRoles().stream()
                .map(role -> new SimpleGrantedAuthority(role.getName().name()))
                .collect(Collectors.toList());
    }

    // ✅ New constructor for Client (ROLE_ORG)
    public CustomUserDetails(edutech.backend.entity.Client client) {
        this.id = client.getId();
        this.username = client.getEmail();
        this.email = client.getEmail();        // ✅ email is principal
        this.password = client.getPassword();
        this.roles = null;
        this.authorities = List.of(new SimpleGrantedAuthority(client.getRole()));
    }

    // ✅ New constructor for ClientHr (HR user)
    public CustomUserDetails(edutech.backend.entity.ClientHr hr) {
        this.id = hr.getId();
        this.username = hr.getEmail();
        this.email = hr.getEmail();            // ✅ email is principal
        this.password = hr.getPassword();
        this.roles = null;
        this.authorities = List.of(new SimpleGrantedAuthority("ROLE_ORG"));
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }

    @Override
    public String getPassword() { return password; }

    @Override
    public String getUsername() { return username; }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() { return true; }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return true; }
}
package startup.backend.util;

import io.jsonwebtoken.Claims;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Single source of truth for extracting the current authenticated user's ID
 * from the JWT claims set on the SecurityContext by JwtRequestFilter.
 *
 * The Auth service issues the user's numeric ID under the claim key "userId"
 * (not "id") — every controller should go through this class instead of
 * re-implementing this lookup, so a future claim-key change only needs to be
 * fixed in one place.
 */
@Component
public class CurrentUserResolver {

    public Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new RuntimeException("User not authenticated");
        }

        Object details = authentication.getDetails();
        if (!(details instanceof Claims claims)) {
            throw new RuntimeException("JWT claims not found in authentication details");
        }

        Object idObj = claims.get("userId");
        if (idObj instanceof Integer i) return i.longValue();
        if (idObj instanceof Long l) return l;
        if (idObj instanceof String s) return Long.parseLong(s);

        throw new RuntimeException("User ID not found in token");
    }

    public String getCurrentUsername() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new RuntimeException("User not authenticated");
        }

        return authentication.getPrincipal().toString();
    }
}
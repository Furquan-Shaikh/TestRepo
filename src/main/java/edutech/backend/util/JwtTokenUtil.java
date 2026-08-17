package edutech.backend.util;

import edutech.backend.entity.Role;
import edutech.backend.exception.JwtTokenExpiredException;
import edutech.backend.exception.JwtTokenParseException;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.Function;

@Component
public class JwtTokenUtil {

    private SecretKey secretKey;

    @Value("${jwt.secretKey}")
    private String secretKeyString;

    @Value("${jwt.expirationMs}")
    private Long expirationMs;

    @PostConstruct
    public void init() {
        this.secretKey = Keys.hmacShaKeyFor(secretKeyString.getBytes(StandardCharsets.UTF_8));
    }

    // ================= GENERATE TOKEN =================

    public String generateToken(String email, Long userId, Set<Role> roles) {

        List<String> roleNames = roles.stream()
                .map(role -> role.getName().name())
                .toList();

        return Jwts.builder()
                .setSubject(email) // ✅ EMAIL ONLY
                .claim("userId", userId) // ✅ FIXED KEY
                .claim("roles", roleNames)
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + expirationMs))
                .signWith(secretKey, SignatureAlgorithm.HS256)
                .compact();
    }

    // ================= EXTRACT =================

    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    public Long extractUserId(String token) {
        return extractAllClaims(token).get("userId", Long.class);
    }

    public List<String> extractRoles(String token) {
        return extractAllClaims(token).get("roles", List.class);
    }

    public Date extractExpiration(String token) {
        return extractAllClaims(token).getExpiration();
    }

    public <T> T extractClaim(String token, Function<Claims, T> resolver) {
        return resolver.apply(extractAllClaims(token));
    }

    // ================= VALIDATION =================

    public boolean validateToken(String token, String email) {
        return email.equals(extractUsername(token)) && !isTokenExpired(token);
    }

    public boolean isTokenExpired(String token) {
        return extractExpiration(token).before(new Date());
    }

    // ================= CORE =================

    private Claims extractAllClaims(String token) {
        try {
            return Jwts.parserBuilder()
                    .setSigningKey(secretKey)
                    .build()
                    .parseClaimsJws(token)
                    .getBody();

        } catch (ExpiredJwtException e) {
            throw new JwtTokenExpiredException("JWT token expired");
        } catch (JwtException e) {
            throw new JwtTokenParseException("Invalid JWT token");
        }
    }

    public Claims extractResetPasswordClaims(String token) {
        Claims claims = extractAllClaims(token);

        if (!"RESET_PASSWORD".equals(claims.get("type", String.class))) {
            throw new JwtTokenParseException("Invalid reset token");
        }

        return claims;
    }
}
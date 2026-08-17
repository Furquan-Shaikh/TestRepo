package edutech.backend.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class JwtTokenParseException extends RuntimeException {

    private static final Logger logger = LoggerFactory.getLogger(JwtTokenParseException.class);

    // ✅ Constructor without cause
    public JwtTokenParseException(String message) {
        super(message);
        logger.error("JWT Token Parsing Error: {}", message);
    }

    // ✅ Constructor with cause (BEST PRACTICE)
    public JwtTokenParseException(String message, Throwable cause) {
        super(message, cause);
        logger.error("JWT Token Parsing Error: {} | Cause: {}", message, cause.getMessage(), cause);
    }
}
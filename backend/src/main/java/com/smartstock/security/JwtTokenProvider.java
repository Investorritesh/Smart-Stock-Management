package com.smartstock.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Date;

@Component
@Slf4j
public class JwtTokenProvider {

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtTokenProvider(
            @Value("${app.jwt.secret:}") String jwtSecret,
            @Value("${app.jwt.expiration-ms:86400000}") long expirationMs) {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET environment variable is missing or empty. "
                            + "Set JWT_SECRET to a random Base64-encoded secret (at least 32 bytes).");
        }

        byte[] keyBytes = resolveKeyBytes(jwtSecret);
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationMs = expirationMs;
    }

    private byte[] resolveKeyBytes(String rawSecret) {
        String cleaned = rawSecret.trim();
        if (cleaned.length() >= 2
                && ((cleaned.startsWith("\"") && cleaned.endsWith("\""))
                || (cleaned.startsWith("'") && cleaned.endsWith("'")))) {
            cleaned = cleaned.substring(1, cleaned.length() - 1).trim();
        }
        // Remove accidental newlines/spaces inserted when pasting into hosting dashboards
        cleaned = cleaned.replaceAll("\\s+", "");

        byte[] keyBytes = tryDecodeBase64(cleaned);
        if (keyBytes == null) {
            log.warn("JWT_SECRET is not valid Base64; deriving a 256-bit HMAC key using SHA-256. "
                    + "For best practice, set JWT_SECRET to a Base64-encoded 32+ byte random key.");
            keyBytes = sha256(cleaned.getBytes(StandardCharsets.UTF_8));
        } else if (keyBytes.length < 32) {
            log.warn("Decoded JWT_SECRET is shorter than 32 bytes ({} bytes); deriving a 256-bit HMAC key using SHA-256. "
                    + "For best practice, use a 32+ byte random Base64 key.", keyBytes.length);
            keyBytes = sha256(keyBytes);
        }
        return keyBytes;
    }

    private byte[] tryDecodeBase64(String value) {
        try {
            return Decoders.BASE64.decode(value);
        } catch (RuntimeException ignored) {
            try {
                return Decoders.BASE64URL.decode(value);
            } catch (RuntimeException ignoredAgain) {
                return null;
            }
        }
    }

    private byte[] sha256(byte[] input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm not available", ex);
        }
    }

    public String generateToken(Authentication authentication) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return generateTokenForUser(principal);
    }

    public String generateTokenForUser(UserPrincipal principal) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + expirationMs);
        return Jwts.builder()
                .subject(String.valueOf(principal.getId()))
                .claim("email", principal.getEmail())
                .claim("role", principal.getRole().name())
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(signingKey)
                .compact();
    }

    public Long getUserIdFromToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return Long.parseLong(claims.getSubject());
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parser().verifyWith(signingKey).build().parseSignedClaims(token);
            return true;
        } catch (SecurityException | MalformedJwtException ex) {
            log.warn("Invalid JWT token signature or structure");
        } catch (ExpiredJwtException ex) {
            log.debug("Expired JWT token");
        } catch (UnsupportedJwtException ex) {
            log.warn("Unsupported JWT token");
        } catch (IllegalArgumentException ex) {
            log.warn("JWT claims string is empty");
        }
        return false;
    }
}

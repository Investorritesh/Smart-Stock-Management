package com.smartstock;

import com.smartstock.entity.User;
import com.smartstock.enums.Role;
import com.smartstock.security.JwtTokenProvider;
import com.smartstock.security.UserPrincipal;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtTokenProviderTest {

    private UserPrincipal samplePrincipal() {
        User user = User.builder()
                .id(42L)
                .fullName("Test User")
                .email("test@smartstock.com")
                .password("hashed")
                .role(Role.ADMIN)
                .active(true)
                .build();
        return new UserPrincipal(user);
    }

    @Test
    @DisplayName("Valid 48-byte Base64 secret generates and validates JWT")
    void validBase64Secret() {
        JwtTokenProvider provider = new JwtTokenProvider(
                "dGVzdC1vbmx5LWJhc2U2NC1zZWNyZXQta2V5LWZvci11bml0LXRlc3RzLTIwMjYtc21hcnRzdG9jaw==", 3600000);
        String token = provider.generateTokenForUser(samplePrincipal());
        assertThat(provider.validateToken(token)).isTrue();
        assertThat(provider.getUserIdFromToken(token)).isEqualTo(42L);
    }

    @Test
    @DisplayName("Quoted Base64 secret with whitespace is cleaned and accepted")
    void quotedSecretWithWhitespace() {
        JwtTokenProvider provider = new JwtTokenProvider(
                "  \"dGVzdC1vbmx5LWJhc2U2NC1zZWNyZXQta2V5LWZvci11bml0LXRlc3RzLTIwMjYtc21hcnRzdG9jaw==\n\"  ", 3600000);
        String token = provider.generateTokenForUser(samplePrincipal());
        assertThat(provider.validateToken(token)).isTrue();
    }

    @Test
    @DisplayName("Plain non-Base64 secret or short secret works without crashing via SHA-256 derivation")
    void plainAndShortSecrets() {
        JwtTokenProvider plain = new JwtTokenProvider("my-plain-secret-passphrase-with-hyphens!", 3600000);
        String token = plain.generateTokenForUser(samplePrincipal());
        assertThat(plain.validateToken(token)).isTrue();

        JwtTokenProvider shortSecret = new JwtTokenProvider("c2hvcnQ=", 3600000);
        String token2 = shortSecret.generateTokenForUser(samplePrincipal());
        assertThat(shortSecret.validateToken(token2)).isTrue();
    }

    @Test
    @DisplayName("Blank secret fails with a clear IllegalStateException message")
    void blankSecretThrowsClearError() {
        assertThatThrownBy(() -> new JwtTokenProvider("   ", 3600000))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
    }
}

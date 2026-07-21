package com.mednode.registry.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    private JwtTokenProvider tokenProvider;

    @BeforeEach
    void setUp() {
        tokenProvider = new JwtTokenProvider();
        ReflectionTestUtils.setField(tokenProvider, "jwtSecret", "MednodeSuperSecureSecretJwtKeyForSigningTokensMustBeAtLeast256BitsLong");
        ReflectionTestUtils.setField(tokenProvider, "jwtExpirationMs", 86400000L);
    }

    @Test
    void testGenerateAndValidateToken() {
        String email = "dr.smith@mednode.com";
        String role = "ROLE_DOCTOR";

        String token = tokenProvider.generateToken(email, role);

        assertNotNull(token);
        assertTrue(tokenProvider.validateToken(token));
        assertEquals(email, tokenProvider.getEmailFromToken(token));
        assertEquals(role, tokenProvider.getRoleFromToken(token));
    }

    @Test
    void testInvalidTokenValidationFails() {
        assertFalse(tokenProvider.validateToken("invalid.jwt.token"));
    }
}

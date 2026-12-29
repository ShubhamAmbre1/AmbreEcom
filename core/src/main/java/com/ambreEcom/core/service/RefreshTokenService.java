package com.ambreEcom.core.service;

import com.ambreEcom.core.exception.InvalidRefreshTokenException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Set;

@Service
public class RefreshTokenService {

    private static final String TOKEN_PREFIX = "refresh:";
    private static final String USER_PREFIX = "user_refresh:";

    private final StringRedisTemplate redis;
    private final Duration ttl;
    private final SecureRandom secureRandom = new SecureRandom();

    public RefreshTokenService(StringRedisTemplate redis,
                               @Value("${app.jwt.refresh-token-ttl-days}") long ttlDays) {
        this.redis = redis;
        this.ttl = Duration.ofDays(ttlDays);
    }

    /** Creates a new refresh token for the user and returns the raw value (sent to the client). */
    public String create(Long userId) {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String hash = hash(rawToken);

        String userKey = USER_PREFIX + userId;
        redis.opsForValue().set(TOKEN_PREFIX + hash, String.valueOf(userId), ttl);
        redis.opsForSet().add(userKey, hash);
        redis.expire(userKey, ttl);

        return rawToken;
    }

    /** Validates the token and deletes it (single use). Returns the userId it belonged to. */
    public Long consume(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new InvalidRefreshTokenException("Refresh token is missing");
        }
        String hash = hash(rawToken);

        // atomic get + delete, so the same token can't be used twice concurrently
        String userId = redis.opsForValue().getAndDelete(TOKEN_PREFIX + hash);
        if (userId == null) {
            throw new InvalidRefreshTokenException("Refresh token is invalid or expired");
        }
        redis.opsForSet().remove(USER_PREFIX + userId, hash);
        return Long.valueOf(userId);
    }

    /** Rotation: consume the old token, issue a new one. */
    public RotatedToken rotate(String oldRawToken) {
        Long userId = consume(oldRawToken);
        String newToken = create(userId);
        return new RotatedToken(userId, newToken);
    }

    /** Logout from one device. Silent if the token doesn't exist. */
    public void revoke(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) return;
        String hash = hash(rawToken);
        String userId = redis.opsForValue().getAndDelete(TOKEN_PREFIX + hash);
        if (userId != null) {
            redis.opsForSet().remove(USER_PREFIX + userId, hash);
        }
    }


    private String hash(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(rawToken.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }

    public record RotatedToken(Long userId, String refreshToken) {}
}
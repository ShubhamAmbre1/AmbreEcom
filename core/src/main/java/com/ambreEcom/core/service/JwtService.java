package com.ambreEcom.core.service;

import io.jsonwebtoken.Jwts;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Service;

import java.security.interfaces.RSAPrivateKey;
import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.Date;
import java.util.List;

@Service
public class JwtService {

    private final RSAPrivateKey privateKey;
    private final Duration expiration;

    public JwtService(@Value("${app.jwt.private-key}") RSAPrivateKey privateKey,
                      @Value("${app.jwt.expiration}")Duration expiration){
        this.privateKey = privateKey;
        this.expiration = expiration;
    }

    // existing signature, still used by login
    public String generateAccessToken(String username, Collection<? extends GrantedAuthority> authorities, Long userId) {
        List<String> roles = authorities.stream()
                .map(GrantedAuthority::getAuthority)
                .toList();
        return generateAccessToken(username, roles, userId);
    }

    // new overload, used by refresh
    public String generateAccessToken(String username, List<String> roles, Long userId) {
        Instant now = Instant.now();

        return Jwts.builder()
                .subject(username)
                .claim("roles", roles)
                .claim("userId", userId)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(expiration)))
                .signWith(privateKey, Jwts.SIG.RS256)
                .compact();
    }
}

package com.ambreEcom.core.dto;

public record AuthResponse(String accessToken, String refreshToken, String username, String role) {}
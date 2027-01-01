package com.ambreEcom.core.dto;

public record ProfileDto(String fullName, String email, String phoneNumber, String address,
        Long orderCount, Long wishListCount) {
}

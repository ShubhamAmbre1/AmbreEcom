package com.ambreEcom.core.controller;

import com.ambreEcom.core.dto.ProfileDto;
import com.ambreEcom.core.service.ProfileService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/profile")
public class ProfileController {

    @Autowired
    private ProfileService profileService;

    @GetMapping("/details")
    public ResponseEntity<ProfileDto> getProfileDetails(@AuthenticationPrincipal Jwt jwt) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        ProfileDto profileDto = profileService.getProfile(userId);
        return ResponseEntity.ok().body(profileDto);
    }

    @PutMapping("/update")
    public ResponseEntity<String> updateProfile(@AuthenticationPrincipal Jwt jwt, ProfileDto profileDto) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        profileService.updateProfile(userId, profileDto);
        return ResponseEntity.ok().body("Profile updated successfully.");
    }

}

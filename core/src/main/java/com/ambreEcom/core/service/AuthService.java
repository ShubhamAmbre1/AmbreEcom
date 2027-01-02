package com.ambreEcom.core.service;

import com.ambreEcom.core.Entity.EcomUser;
import com.ambreEcom.core.dto.AuthResponse;
import com.ambreEcom.core.dto.EcomUserDto;
import com.ambreEcom.core.exception.InvalidRefreshTokenException;
import com.ambreEcom.core.modal.UserDetailsImpl;
import com.ambreEcom.core.repository.EcomUserRepo;
import jakarta.transaction.Transactional;
import jakarta.validation.constraints.NotBlank;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AuthService {

    @Autowired
    EcomUserRepo userRepo;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private RefreshTokenService refreshTokenService;

    @Autowired
    BCryptPasswordEncoder bCryptPasswordEncoder;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Transactional
    public Map<String, Object> registerUser(EcomUserDto userDto){

        Map<String, Object> responseMap = new HashMap<>();
        EcomUser user = new EcomUser();

        if(userRepo.existsByUsername(userDto.username())) {
            responseMap.put("isSuccess", false);
            responseMap.put("message", "User already exists");
            return responseMap;
        }

        try{
            user.setPassword(bCryptPasswordEncoder.encode(userDto.password()));
            user.setUsername(userDto.username());
            user.setEmail(userDto.email());
            user.setFullName(userDto.fullName());
            user.setRole("USER");
            userRepo.save(user);

            responseMap.put("isSuccess", true);
            responseMap.put("message", "User Registered Successfully");
        } catch (Exception e) {
            responseMap.put("isSuccess", false);
            responseMap.put("message", "Could not register the user. Kindly try again.");
        }
        return responseMap;
    }


    public AuthResponse login(EcomUserDto request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password()));

        UserDetailsImpl user = (UserDetailsImpl) auth.getPrincipal();
        String accessToken = jwtService.generateAccessToken(user.getUsername(), user.getAuthorities(), user.getUserId());
        String refreshToken = refreshTokenService.create(user.getUserId());
        List<String> roles = user.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();
        return new AuthResponse(accessToken, refreshToken, user.getUsername(), roles.get(0));
    }

    public AuthResponse refresh(String oldRefreshToken) {
        RefreshTokenService.RotatedToken rotated = refreshTokenService.rotate(oldRefreshToken);

        EcomUser user = userRepo.findById(rotated.userId())
                .orElseThrow(() -> new InvalidRefreshTokenException("User no longer exists"));

        String accessToken = jwtService.generateAccessToken(user.getUsername(), List.of("ROLE_"+user.getRole()), user.getUserId());
        return new AuthResponse(accessToken, rotated.refreshToken(), user.getUsername(), "ROLE_"+user.getRole());
    }

    public Map<String, Object> logout(@NotBlank String s) {
        refreshTokenService.revoke(s);
        Map<String, Object> responseMap = new HashMap<>();
        responseMap.put("isSuccess", true);
        responseMap.put("message", "User logged out successfully");
        return responseMap;
    }
}

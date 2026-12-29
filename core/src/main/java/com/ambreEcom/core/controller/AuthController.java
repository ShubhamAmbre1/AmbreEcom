package com.ambreEcom.core.controller;

import com.ambreEcom.core.dto.AuthResponse;
import com.ambreEcom.core.dto.EcomUserDto;
import com.ambreEcom.core.dto.RefreshRequest;
import com.ambreEcom.core.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;


@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @GetMapping("hello")
    public ResponseEntity<String> testingConnection(){
        return new ResponseEntity<>("testing", HttpStatus.OK);
    }


    @PostMapping("register")
    public ResponseEntity<Map<String, Object>> register(@RequestBody EcomUserDto user){

        Map<String, Object> responseMap = authService.registerUser(user);

        return new ResponseEntity<>(responseMap, HttpStatus.OK);
    }

//    @PostMapping("/login")
//    public ResponseEntity<Map<String, Object>> login(@RequestBody EcomUserDto user) {
//        Authentication authentication = authenticationManager.authenticate(
//                new UsernamePasswordAuthenticationToken(user.username(), user.password()));
//
//        String token = jwtService.generateToken(authentication.getName(),authentication.getAuthorities());
//        return ResponseEntity.ok(Map.of("isSuccess", true, "token", token));
//    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody EcomUserDto request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@Valid @RequestBody RefreshRequest request) {
        return ResponseEntity.ok(authService.refresh(request.refreshToken()));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Object>> logout(@Valid @RequestBody RefreshRequest request){
        Map<String, Object> responseMap = authService.logout(request.refreshToken());
        return new ResponseEntity<>(responseMap, HttpStatus.OK);
    }
}

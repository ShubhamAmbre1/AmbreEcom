package com.ambreEcom.core.controller;

import com.ambreEcom.core.dto.WishlistDto;
import com.ambreEcom.core.service.WishlistService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class WishlistController {

    @Autowired
    private WishlistService wishlistService;

    @GetMapping("/wishlist")
    public ResponseEntity<List<WishlistDto>> getWishlist(@AuthenticationPrincipal Jwt jwt) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        return ResponseEntity.ok().body(wishlistService.getWishlist(userId));
    }

    @PostMapping("/wishlist")
    public ResponseEntity<String> addToWishlist(@AuthenticationPrincipal Jwt jwt, Long productId) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        wishlistService.addToWishlist(userId, productId);
        return ResponseEntity.ok().body("Product added to wishlist successfully.");
    }

    @DeleteMapping("/wishlist")
    public ResponseEntity<String> removeFromWishlist(@AuthenticationPrincipal Jwt jwt, Long productId) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        wishlistService.removeFromWishlist(userId, productId);
        return ResponseEntity.ok().body("Product removed from wishlist successfully.");
    }
}

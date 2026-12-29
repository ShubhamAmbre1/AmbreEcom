package com.ambreEcom.core.controller;

import com.ambreEcom.core.dto.CartItemRequest;
import com.ambreEcom.core.dto.CartResponse;
import com.ambreEcom.core.dto.QuantityRequest;
import com.ambreEcom.core.service.CartService;
import jakarta.ws.rs.Path;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/cart")
public class CartController {

    @Autowired
    private CartService cartService;

    @GetMapping("/getCart")
    public ResponseEntity<CartResponse> getCart(@AuthenticationPrincipal Jwt jwt){
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        CartResponse response =cartService.getCart(userId);
        return ResponseEntity.ok(response);
    }


    @PostMapping("/addCart")
    public ResponseEntity<CartResponse> addCart(@AuthenticationPrincipal Jwt jwt, @RequestBody CartItemRequest request){
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        CartResponse response =cartService.addCart(userId, request);
        return ResponseEntity.ok(response);
    }


    @PutMapping("/updateQuantity/{productId}")
    public ResponseEntity<CartResponse> updateQuantity(@AuthenticationPrincipal Jwt jwt,
                                                       @PathVariable Long productId,
                                                       @RequestBody QuantityRequest request){
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        CartResponse response =cartService.updateQuantity(userId,productId, request.quantity());
        return ResponseEntity.ok(response);
    }


    @DeleteMapping("/removeItem/{productId}")
    public ResponseEntity<Void> removeItem(@AuthenticationPrincipal Jwt jwt,
                                           @PathVariable Long productId) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();

        cartService.removeItem(userId, productId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("clearCart")
    public ResponseEntity<Void> clearCart(@AuthenticationPrincipal Jwt jwt) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        cartService.clearCart(userId);
        return ResponseEntity.noContent().build();
    }
}

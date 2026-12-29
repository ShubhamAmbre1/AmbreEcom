package com.ambreEcom.core.controller;

import com.ambreEcom.core.dto.OrderDto;
import com.ambreEcom.core.service.OrdersService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/orders")
public class OrdersController {

    @Autowired
    private OrdersService ordersService;

    @GetMapping("/getOrders")
    public ResponseEntity<List<OrderDto>> getOrders(@AuthenticationPrincipal Jwt jwt) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        List<String> roles = jwt.getClaimAsStringList("roles");

        List<OrderDto> orders = ordersService.getOrders(userId, roles);
        return ResponseEntity.ok(orders);
    }

    @PostMapping("/placeOrder")
    public ResponseEntity<OrderDto> placeOrder(@AuthenticationPrincipal Jwt jwt) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ordersService.placeOrder(userId));
    }
}

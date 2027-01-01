package com.ambreEcom.core.controller;

import com.ambreEcom.core.dto.CheckoutResponse;
import com.ambreEcom.core.dto.OrderDto;
import com.ambreEcom.core.dto.VerifyPaymentRequest;
import com.ambreEcom.core.service.OrdersService;
import com.razorpay.RazorpayException;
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
    public ResponseEntity<CheckoutResponse> placeOrder(@AuthenticationPrincipal Jwt jwt) throws RazorpayException {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ordersService.placeOrder(userId));
    }

    @PutMapping("/verifyPayment")
    public ResponseEntity<OrderDto> verifyPayment(@AuthenticationPrincipal Jwt jwt, @RequestBody VerifyPaymentRequest request) {
        Long userId = ((Number) jwt.getClaim("userId")).longValue();
        OrderDto orderDto = ordersService.verifyPayment(userId,request);
        return ResponseEntity.ok(orderDto);
    }
}

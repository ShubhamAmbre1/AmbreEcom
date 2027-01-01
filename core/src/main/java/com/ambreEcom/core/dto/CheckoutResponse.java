package com.ambreEcom.core.dto;

public record CheckoutResponse(String orderId,
                               String razorpayOrderId,
                               Long amount,
                               String currency,
                               String keyId) {
}

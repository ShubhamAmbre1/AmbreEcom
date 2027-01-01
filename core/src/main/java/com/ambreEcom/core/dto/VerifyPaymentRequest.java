package com.ambreEcom.core.dto;

public record VerifyPaymentRequest(String razorpayPaymentId,
                                   String razorpayOrderId,
                                   String razorpaySignature) {
}

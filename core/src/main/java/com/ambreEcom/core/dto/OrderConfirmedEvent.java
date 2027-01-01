package com.ambreEcom.core.dto;

import java.util.Map;

public record OrderConfirmedEvent(String orderId,
                                  String fullName,
                                  String email,
                                  String totalAmount,
                                  Map<String, Integer> products) {
}

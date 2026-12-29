package com.ambreEcom.core.dto;

import java.util.List;

public record CartResponse(List<CartLine> items,
                           Long totalPrice) {
}

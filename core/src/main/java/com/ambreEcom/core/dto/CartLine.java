package com.ambreEcom.core.dto;

public record CartLine(Long productId,
                       String productName,
                       String imageUrl,
                       Long price,
                       int quantity,
                       Long lineTotal) {

}

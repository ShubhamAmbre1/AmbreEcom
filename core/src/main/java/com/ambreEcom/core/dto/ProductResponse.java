package com.ambreEcom.core.dto;

public record ProductResponse(Long productId,
                              String productName,
                              String category,
                              Long price,
                              int quantity,
                              String description,
                              String imageUrl) {}

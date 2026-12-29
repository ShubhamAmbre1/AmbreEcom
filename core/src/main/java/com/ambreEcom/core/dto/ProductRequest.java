package com.ambreEcom.core.dto;

public record ProductRequest(String productName,
                             String category,
                             Long price,
                             int quantity,
                             String description) {}

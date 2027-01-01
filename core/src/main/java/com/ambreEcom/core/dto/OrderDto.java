package com.ambreEcom.core.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@AllArgsConstructor
@Data
@NoArgsConstructor
public class OrderDto{
    private String orderId;
    private String customerName;
    private List<OrderItemDto> orderItems;
    private Long totalAmount;
    private String status;

}

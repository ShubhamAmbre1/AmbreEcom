package com.ambreEcom.core.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@AllArgsConstructor
@Data
@NoArgsConstructor
public class MonthlySalesDto {
    private String month;
    private Long ordersCount;
    private Long revenue;

}

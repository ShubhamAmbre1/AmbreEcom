package com.ambreEcom.core.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@AllArgsConstructor
@Data
@NoArgsConstructor
public class AdminDashboardDto {

    private Long totalSales =0L;
    private Long totalOrders=0L;
    private Long pendingOrders=0L;
    private Long lowStockProducts=0L;

    List<MonthlySalesDto> monthlySales;
    List<OrderDto> recentOrders;


}

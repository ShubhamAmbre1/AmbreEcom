package com.ambreEcom.core.service;


import com.ambreEcom.core.Entity.Orders;
import com.ambreEcom.core.dto.AdminDashboardDto;
import com.ambreEcom.core.dto.MonthlySalesDto;
import com.ambreEcom.core.dto.OrderDto;
import com.ambreEcom.core.dto.OrderItemDto;
import com.ambreEcom.core.repository.InventoryRepo;
import com.ambreEcom.core.repository.OrdersRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;

@Service
public class AdminDashboardService {

    public static final String ORDER_PREFIX = "ORD-";

    @Autowired
    private OrdersRepo ordersRepo;

    @Autowired
    private InventoryRepo inventoryRepo;

    @Transactional(readOnly = true)
    public AdminDashboardDto getAdminDashboard() {

        AdminDashboardDto adminDashboardDto = new AdminDashboardDto();

        Long totalOrders = ordersRepo.count();
        Long lowStockProducts = Long.valueOf(inventoryRepo.findLowStock().map(List::size).orElse(0));

        adminDashboardDto.setTotalOrders(totalOrders);
        adminDashboardDto.setLowStockProducts(lowStockProducts);
        adminDashboardDto.setPendingOrders(ordersRepo.pendingOrdersCountByStatus());


        List<Object[]> ordersList = ordersRepo.monthlySales(
                Timestamp.valueOf(LocalDateTime.now().minusMonths(5).withDayOfMonth(1).truncatedTo(ChronoUnit.DAYS)));

        if(ordersList != null && !ordersList.isEmpty()) {
            Long totalSales = ordersList.stream()
                    .mapToLong(orders -> (Long) orders[2])
                    .sum();
            adminDashboardDto.setTotalSales(totalSales);

            List<MonthlySalesDto> monthlySales = ordersList.stream()
                    .map(orders -> new MonthlySalesDto( Month.of((int)orders[0]).getDisplayName(TextStyle.FULL, Locale.ENGLISH), (Long) orders[1], (Long) orders[2]))
                    .toList();
            adminDashboardDto.setMonthlySales(monthlySales);

        }

        List<OrderDto> recentOrders = ordersRepo.findRecentOrders().stream()
                .map(this::toDto)
                .toList();
        adminDashboardDto.setRecentOrders(recentOrders);

        return adminDashboardDto;
    }

    private OrderDto toDto(Orders order) {
        return new OrderDto(ORDER_PREFIX + order.getOrderId(),
                order.getUser().getFullName(),
                order.getOrderItems().stream()
                        .map(item -> new OrderItemDto(
                                item.getProduct().getProductId(),
                                item.getProduct().getProductName(),
                                item.getQuantity(),
                                item.getUnitPrice()
                        ))
                        .toList(),
                order.getTotalAmount(),
                order.getStatus());
    }
}

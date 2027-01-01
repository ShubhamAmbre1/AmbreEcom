package com.ambreEcom.core.repository;

import com.ambreEcom.core.Entity.Orders;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrdersRepo extends JpaRepository<Orders, Long> {

    List<Orders> findByUserUserId(Long userId, Sort sort);

    @Query("SELECT o FROM Orders o WHERE o.user.userId = :userId AND o.razorPayOrderId = :razorPayOrderId")
    Optional<Orders> findByUserUserIdAndRazorPayOrderId(Long userId, String razorPayOrderId);

    @Query("SELECT o FROM Orders o where o.status = 'CONFIRMED' and orderDate >= :fromDate")
    List<Orders> findConfirmedOrdersSince(@Param("fromDate") Timestamp fromDate);

    @Query("""
    SELECT month(o.orderDate) as month, count(o) as orderCount, sum(o.totalAmount) as totalRevenue
        from Orders o
            where o.status = 'CONFIRMED' and o.orderDate >= :from
                group by month(o.orderDate)
                order by month(o.orderDate) desc""")
    List<Object[]> monthlySales(@Param("from") Timestamp from);

    @Query("SELECT count(o) FROM Orders o WHERE o.status <> 'CONFIRMED' AND o.status <> 'REFUND_REQUIRED'")
    Long pendingOrdersCountByStatus();

    @Query("SELECT o FROM Orders o ORDER BY o.orderDate DESC LIMIT 5")
    List<Orders> findRecentOrders();

    Long countByUserUserId(Long userId);
}

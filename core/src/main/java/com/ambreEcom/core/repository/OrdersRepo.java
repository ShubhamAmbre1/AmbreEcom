package com.ambreEcom.core.repository;

import com.ambreEcom.core.Entity.Orders;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrdersRepo extends JpaRepository<Orders, Long> {

    @Query("SELECT o FROM Orders o WHERE o.user.userId = :userId")
    List<Orders> findByUserId(Long userId);

    @Query("SELECT o FROM Orders o WHERE o.user.userId = :userId AND o.razorPayOrderId = :razorPayOrderId")
    Optional<Orders> findByUserUserIdAndRazorPayOrderId(Long userId, String razorPayOrderId);
}

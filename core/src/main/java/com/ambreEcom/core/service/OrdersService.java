package com.ambreEcom.core.service;

import com.ambreEcom.core.Entity.*;
import com.ambreEcom.core.dto.OrderDto;
import com.ambreEcom.core.dto.OrderItemDto;
import com.ambreEcom.core.exception.ResponseStatusException;
import com.ambreEcom.core.exception.UserNotFoundException;
import com.ambreEcom.core.repository.CartRepo;
import com.ambreEcom.core.repository.EcomUserRepo;
import com.ambreEcom.core.repository.OrdersRepo;
import com.ambreEcom.core.repository.ProductRepo;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.util.List;
import java.util.Map;

@Service
public class OrdersService {

    @Autowired
    private OrdersRepo ordersRepo;

    @Autowired
    private EcomUserRepo userRepo;

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private CartRepo cartRepo;

    public List<OrderDto> getOrders(Long userId, List<String> roles) {
        if (roles.get(0).contains("ADMIN")) {
            return ordersRepo.findAll().stream()
                    .map(order-> new OrderDto(
                            "ORD-" + order.getOrderId().toString(),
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
                            order.getStatus()
                    ))
                    .toList();
        } else {
            return ordersRepo.findByUserId(userId).stream()
                    .map(order-> new OrderDto(
                            "ORD-" + order.getOrderId().toString(),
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
                            order.getStatus()
                    ))
                    .toList();
        }
    }

    @Transactional
    public OrderDto placeOrder(Long userId) {
        Cart cart = cartRepo.findByUserUserId(userId)
                .filter(c -> !c.getItems().isEmpty())
                .orElseThrow(() -> new ResponseStatusException ("Cart is empty"));

        Orders order = new Orders();
        order.setUser(cart.getUser());
        order.setStatus("CONFIRMED");

        long total = 0;

        for (CartItem cartItem : cart.getItems()) {
            Products product = cartItem.getProduct();
            Inventory inventory = product.getInventory();
            int quantity = cartItem.getQuantity();

            if (inventory == null || inventory.getQuantity() < quantity) {
                throw new ResponseStatusException("Not enough stock for " + product.getProductName());
            }
            inventory.setQuantity(inventory.getQuantity() - quantity);

            OrderItems item = new OrderItems();
            item.setProduct(product);
            item.setQuantity(quantity);
            item.setUnitPrice(product.getPrice());
            item.setOrder(order);
            order.getOrderItems().add(item);

            total += product.getPrice() * quantity;
        }

        order.setTotalAmount(total);
        order.setOrderDate(new Timestamp(System.currentTimeMillis()));
        Orders saved = ordersRepo.save(order);

        cart.getItems().clear();
        cart.setCreatedDate(new Timestamp(System.currentTimeMillis()));

        return new OrderDto(
                "ORD-" + order.getOrderId().toString(),
                saved.getUser().getFullName(),
                saved.getOrderItems().stream()
                        .map(item -> new OrderItemDto(
                                item.getProduct().getProductId(),
                                item.getProduct().getProductName(),
                                item.getQuantity(),
                                item.getUnitPrice()
                        ))
                        .toList(),
                order.getTotalAmount(),
                order.getStatus()
        );
    }
}

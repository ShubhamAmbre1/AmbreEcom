package com.ambreEcom.core.service;

import com.ambreEcom.core.Entity.*;
import com.ambreEcom.core.dto.*;
import com.ambreEcom.core.exception.ResponseStatusException;
import com.ambreEcom.core.exception.UserNotFoundException;
import com.ambreEcom.core.repository.CartRepo;
import com.ambreEcom.core.repository.EcomUserRepo;
import com.ambreEcom.core.repository.OrdersRepo;
import com.ambreEcom.core.repository.ProductRepo;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import io.lettuce.core.json.JsonObject;
import jakarta.transaction.Transactional;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class OrdersService {

    public static final String ORDER_PREFIX = "ORD-";
    public static final String STATUS_CONFIRMED = "CONFIRMED";
    public static final String PENDING_PAYMENT = "PENDING_PAYMENT";
    public static final String REFUND_REQUIRED = "REFUND_REQUIRED";

    @Autowired
    private OrdersRepo ordersRepo;

    @Autowired
    private EcomUserRepo userRepo;

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private CartRepo cartRepo;

    @Autowired
    private RazorpayClient razorpayClient;

    @Value("${razorpay-key}")
    private String keyId;

    @Value("${razorpay-secret}")
    private String keySecret;

    @Autowired
    ApplicationEventPublisher eventPublisher;

    public List<OrderDto> getOrders(Long userId, List<String> roles) {
        if (roles.get(0).contains("ADMIN")) {
            return ordersRepo.findAll().stream()
                    .map(this::toDto)
                    .toList();
        } else {
            return ordersRepo.findByUserId(userId).stream()
                    .map(this::toDto)
                    .toList();
        }
    }

    @Transactional
    public CheckoutResponse placeOrder(Long userId) throws RazorpayException {
        Cart cart = cartRepo.findByUserUserId(userId)
                .filter(c -> !c.getItems().isEmpty())
                .orElseThrow(() -> new ResponseStatusException ("Cart is empty"));

        Orders order = new Orders();
        order.setUser(cart.getUser());
        order.setStatus(PENDING_PAYMENT);

        long total = 0;

        for (CartItem cartItem : cart.getItems()) {
            Products product = cartItem.getProduct();
            Inventory inventory = product.getInventory();
            int quantity = cartItem.getQuantity();

            if (inventory == null || inventory.getQuantity() < quantity) {
                throw new ResponseStatusException("Not enough stock for " + product.getProductName());
            }
//            inventory.setQuantity(inventory.getQuantity() - quantity);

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

//        cart.getItems().clear();
//        cart.setCreatedDate(new Timestamp(System.currentTimeMillis()));
        Order razorpayOrder = razorpayClient.orders.create(new JSONObject(Map.of(
                "amount", total * 100,
                "currency", "INR",
                "receipt", ORDER_PREFIX + saved.getOrderId(),
                "payment_capture", 1
        )));

        saved.setRazorPayOrderId(razorpayOrder.get("id"));
        return new CheckoutResponse(ORDER_PREFIX + saved.getOrderId().toString(),
                razorpayOrder.get("id"),
                total*100,
                "INR",
                keyId);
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

    @Transactional
    public OrderDto verifyPayment(Long userId, VerifyPaymentRequest request) {
        Orders order = ordersRepo.findByUserUserIdAndRazorPayOrderId(userId, request.razorpayOrderId())
                .orElseThrow(() -> new ResponseStatusException("Order not found"));

        checkSignature(order.getRazorPayOrderId(), request);

        if (!order.getStatus().equals(PENDING_PAYMENT)) {
            return toDto(order);
        }

        order.setRazorPayPaymentId(request.razorpayPaymentId());

        List<String> notEnoughStocks = order.getOrderItems().stream()
                .filter(item -> {
                    Products product = item.getProduct();
                    Inventory inventory = product.getInventory();
                    int quantity = item.getQuantity();
                    return inventory == null || inventory.getQuantity() < quantity;
                })
                .map(item -> item.getProduct().getProductName())
                .toList();

        //Check if stock still available after payment. else order state to REFUND_REQUIRED and initiate refund process
//        for(OrderItems item : order.getOrderItems()) {
//            Products product = item.getProduct();
//            Inventory inventory = product.getInventory();
//            int quantity = item.getQuantity();
//
//            //Not enough stocks for
//
//
//            if (inventory == null || inventory.getQuantity() < quantity) {
//                order.setStatus("REFUND_REQUIRED");
//                ordersRepo.save(order);
//                throw new ResponseStatusException("Not enough stock for " + product.getProductName() + ". Refund initiated.");
//            }
//            inventory.setQuantity(inventory.getQuantity() - quantity);
//        }

        if(!notEnoughStocks.isEmpty()) {
            order.setStatus(REFUND_REQUIRED);
            ordersRepo.save(order);
            throw new ResponseStatusException("Not enough stock for " + String.join(", ", notEnoughStocks) + ". Refund initiated.");
        }

        order.setStatus(STATUS_CONFIRMED);

        // Publish order confirmed event to Kafka
        eventPublisher.publishEvent(new OrderConfirmedEvent(
                ORDER_PREFIX + order.getOrderId(),
                order.getUser().getFullName(),
                order.getUser().getEmail(),
                String.valueOf(order.getTotalAmount()),
                order.getOrderItems().stream()
                        .collect(Collectors.toMap(
                                        item -> item.getProduct().getProductName(),
                                        OrderItems::getQuantity
                                )
                        )
        ));

        cartRepo.findByUserUserId(userId).ifPresent(cart -> {
            cart.getItems().clear();
            cart.setCreatedDate(new Timestamp(System.currentTimeMillis()));
            cartRepo.save(cart);
        });

        return toDto(order);
    }

    private void checkSignature(String razorpayOrderId, VerifyPaymentRequest request) {
        try {
            JSONObject attributes = new JSONObject();
            attributes.put("razorpay_order_id", razorpayOrderId);
            attributes.put("razorpay_payment_id", request.razorpayPaymentId());
            attributes.put("razorpay_signature", request.razorpaySignature());

            if (!Utils.verifyPaymentSignature(attributes, keySecret)) {
                throw new ResponseStatusException("Payment verification failed");
            }
        } catch (RazorpayException e) {
            throw new IllegalStateException("Payment verification failed", e);
        }
    }
}

package com.ambreEcom.core.service;

import com.ambreEcom.core.Entity.Cart;
import com.ambreEcom.core.Entity.CartItem;
import com.ambreEcom.core.Entity.Products;
import com.ambreEcom.core.dto.*;
import com.ambreEcom.core.exception.ResponseStatusException;
import com.ambreEcom.core.repository.CartRepo;
import com.ambreEcom.core.repository.EcomUserRepo;
import com.ambreEcom.core.repository.ProductRepo;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.util.List;

@Service
@Transactional
public class CartService {

    @Autowired
    private CartRepo cartRepo;

    @Autowired
    private ProductRepo productRepo;

    @Autowired
    private EcomUserRepo userRepo;

//    public CartResponse getCart(Long userId) {
//        return cartRepo.findByUserUserId().stream()
//                .map(cart-> new CartResponse(
//                        cart.getItems().stream()
//                                .map(item -> new CartLine(
//                                        item.getProduct().getProductId(),
//                                        item.getProduct().getProductName(),
//                                        item.getProduct().getImageUrl(),
//                                        item.getProduct().getPrice(),
//                                        item.getQuantity()
//                                ))
//                                .toList(),
//                        cart.getItems().stream().mapToLong(item -> item.getProduct().getPrice()).sum()
//
//                ))
//                .toList();
//
//    }
    public CartResponse getCart(Long userId) {
        return cartRepo.findByUserUserId(userId)
              .map(this::toResponse)
              .orElse(new CartResponse(List.of(), 0L));
    }

    private CartResponse toResponse(Cart cart) {
        List<CartLine> lines = cart.getItems().stream().map(i -> {
            Products p = i.getProduct();
            Long lineTotal = p.getPrice() * (long) i.getQuantity();
            return new CartLine(p.getProductId(), p.getProductName(), p.getImageUrl(),
                    p.getPrice(), i.getQuantity(), lineTotal);
        }).toList();

        long total = lines.stream()
                .mapToLong(CartLine::lineTotal)
                .sum();

        return new CartResponse(lines, total);
    }

    public CartResponse addCart(Long userId, CartItemRequest request) {
        Products product = productRepo.findById(request.productId())
                .orElseThrow(() -> new ResponseStatusException("Product not found"));

        Cart cart = cartRepo.findByUserUserId(userId).orElseGet(() -> {
            Cart newCart = new Cart();
            newCart.setUser(userRepo.getReferenceById(userId));
            return newCart;
        });

        CartItem item = cart.getItems().stream()
                .filter(i -> i.getProduct().getProductId().equals(request.productId()))
                .findFirst()
                .orElse(null);

        int current = item == null ? 0 : item.getQuantity();
        checkQuantity(product, request.quantity(), current + request.quantity());

        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
            cart.getItems().add(item);
        }
        item.setQuantity(current + request.quantity());

        cart.setCreatedDate(new Timestamp(System.currentTimeMillis()));
        cartRepo.save(cart);

        return toResponse(cart);
    }

    private void checkQuantity(Products product, int requested, int total) {
        if (requested < 1) {
            throw new ResponseStatusException("Quantity must be at least 1");
        }
        if (product.getInventory() == null || total > product.getInventory().getQuantity()) {
            throw new ResponseStatusException("Not enough stock");
        }
    }

    public CartResponse updateQuantity(Long userId, Long productId, int quantity) {
        Cart cart = findCart(userId);
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getProduct().getProductId().equals(productId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException( "Item not in cart"));

        checkQuantity(item.getProduct(), quantity, quantity);
        item.setQuantity(quantity);
        cart.setCreatedDate(new Timestamp(System.currentTimeMillis()));
        return toResponse(cart);
    }

    public void removeItem(Long userId, Long productId) {
        Cart cart = findCart(userId);
        if (!cart.getItems().removeIf(i -> i.getProduct().getProductId().equals(productId))) {
            throw new ResponseStatusException( "Item not in cart");
        }
        cart.setCreatedDate(new Timestamp(System.currentTimeMillis()));
    }

    public void clearCart(Long userId) {
        cartRepo.findByUserUserId(userId).ifPresent(cart -> {
            cart.getItems().clear();
            cart.setCreatedDate(new Timestamp(System.currentTimeMillis()));
        });
    }

    private Cart findCart(Long userId) {
        return cartRepo.findByUserUserId(userId)
                .orElseThrow(() -> new ResponseStatusException("Cart not found"));
    }
}

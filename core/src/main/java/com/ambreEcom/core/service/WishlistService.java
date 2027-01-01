package com.ambreEcom.core.service;

import com.ambreEcom.core.Entity.Products;
import com.ambreEcom.core.Entity.Wishlist;
import com.ambreEcom.core.dto.WishlistDto;
import com.ambreEcom.core.exception.ResourceNotFoundException;
import com.ambreEcom.core.repository.ProductRepo;
import com.ambreEcom.core.repository.WishlistRepo;
import com.netflix.discovery.converters.Auto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class WishlistService {

    @Autowired
    private WishlistRepo wishlistRepo;

    @Autowired
    private ProductRepo productRepo;

    public List<WishlistDto> getWishlist(Long userId) {

        List<Wishlist> wishlistItems = wishlistRepo.findByUserId(userId);
        return wishlistItems.stream()
                .map(wishlist -> {
                     Products product = productRepo.findById(wishlist.getProductId())
                            .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
                    return new WishlistDto(product.getProductId(), product.getProductName()
                            , product.getCategory(), product.getPrice(), product.getImageUrl());
                })
                .toList();

    }

    public void addToWishlist(Long userId, Long productId) {
        if(wishlistRepo.existsByUserIdAndProductId(userId, productId)) {
            throw new ResourceNotFoundException("Product already exists in wishlist.");
        }
        Wishlist wishlist = new Wishlist();
        wishlist.setUserId(userId);
        wishlist.setProductId(productId);
        wishlistRepo.save(wishlist);
    }

    public void removeFromWishlist(Long userId, Long productId) {
        Wishlist wishlist = wishlistRepo.findByUserIdAndProductId(userId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found in wishlist."));
        wishlistRepo.delete(wishlist);
    }
}

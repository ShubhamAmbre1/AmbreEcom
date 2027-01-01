package com.ambreEcom.core.service;

import com.ambreEcom.core.Entity.EcomUser;
import com.ambreEcom.core.dto.ProfileDto;
import com.ambreEcom.core.repository.EcomUserRepo;
import com.ambreEcom.core.repository.OrdersRepo;
import com.ambreEcom.core.repository.WishlistRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class ProfileService {

    @Autowired
    private EcomUserRepo ecomUserRepo;

    @Autowired
    private OrdersRepo ordersRepo;

    @Autowired
    private WishlistRepo wishlistRepo;

    public ProfileDto getProfile(Long userId) {
        EcomUser user = ecomUserRepo.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));

        Long orderCount = ordersRepo.countByUserUserId(userId);
        Long wishListCount = wishlistRepo.countByUserId(userId);
        return new ProfileDto(user.getFullName(), user.getEmail(), user.getPhoneNumber(), user.getAddress(), orderCount, wishListCount);
    }


    public void updateProfile(Long userId, ProfileDto profileDto) {
        EcomUser user = ecomUserRepo.findById(userId).orElseThrow(() -> new RuntimeException("User not found"));

        user.setFullName(profileDto.fullName());
        user.setEmail(profileDto.email());
        user.setPhoneNumber(profileDto.phoneNumber());
        user.setAddress(profileDto.address());

        ecomUserRepo.save(user);
    }


}

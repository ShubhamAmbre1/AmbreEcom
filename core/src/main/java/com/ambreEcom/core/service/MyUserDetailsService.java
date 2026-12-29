package com.ambreEcom.core.service;

import com.ambreEcom.core.Entity.EcomUser;
import com.ambreEcom.core.exception.UserNotFoundException;
import com.ambreEcom.core.modal.UserDetailsImpl;
import com.ambreEcom.core.repository.EcomUserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class MyUserDetailsService implements UserDetailsService{

    @Autowired
    private EcomUserRepo repo;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        EcomUser user = repo.findByUsername(username).orElseThrow(()-> new UserNotFoundException("User not found: "+ username));

        return new UserDetailsImpl(user);
    }
}

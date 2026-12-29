package com.ambreEcom.core.repository;

import com.ambreEcom.core.Entity.EcomUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EcomUserRepo extends JpaRepository<EcomUser, Long> {

    Optional<EcomUser> findByUsername(String username);

    boolean existsByUsername(String username);

}

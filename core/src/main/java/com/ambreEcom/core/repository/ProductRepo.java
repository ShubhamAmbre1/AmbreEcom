package com.ambreEcom.core.repository;

import com.ambreEcom.core.Entity.Products;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepo extends JpaRepository<Products, Long> {

    @Override
    @EntityGraph(attributePaths = {"inventory"})
    List<Products> findAll();
}

package com.ambreEcom.core.controller;

import com.ambreEcom.core.Entity.Products;
import com.ambreEcom.core.dto.ProductRequest;
import com.ambreEcom.core.dto.ProductResponse;
import com.ambreEcom.core.service.ProductService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/products")
public class ProductController {

    @Autowired
    private ProductService productService;

    @PostMapping(value="/addProduct", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Products> addProduct(@RequestPart("product")ProductRequest productRequest, @RequestPart("image")MultipartFile imageFile) throws IOException {
        Products product = productService.addProduct(productRequest, imageFile);
        return ResponseEntity.ok(product);
    }

    @GetMapping("getProducts")
    public ResponseEntity<List<ProductResponse>> getProducts() {
        List<ProductResponse> products = productService.getProducts();

        return ResponseEntity.ok(products);
    }

    @PutMapping("updateProduct/{productId}")
    public ResponseEntity<ProductResponse> updateProduct(@PathVariable Long productId, @RequestBody ProductRequest productRequest) {
        ProductResponse updatedProduct = productService.updateProduct(productId,productRequest);
        return ResponseEntity.ok(updatedProduct);
    }

    @DeleteMapping("deleteProduct/{productId}")
    public ResponseEntity<Map<String, Object>> deleteProduct(@PathVariable Long productId) throws IOException {
        Map<String, Object> response = productService.deleteProduct(productId);
        return ResponseEntity.ok(response);
    }
}

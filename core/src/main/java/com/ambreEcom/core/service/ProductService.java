package com.ambreEcom.core.service;

import com.ambreEcom.core.Entity.Inventory;
import com.ambreEcom.core.Entity.Products;
import com.ambreEcom.core.dto.ProductRequest;
import com.ambreEcom.core.dto.ProductResponse;
import com.ambreEcom.core.exception.ResponseStatusException;
import com.ambreEcom.core.repository.ProductRepo;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Timestamp;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class ProductService {

    private static final Map<String, String> TYPES = Map.of(
            "image/jpeg", ".jpg", "image/png", ".png"
    );

    @Value("${app.upload-dir:uploads}")
    private Path uploadDir;

    @Autowired
    private ProductRepo productRepo;

    public Products addProduct(ProductRequest request, MultipartFile image) throws IOException {
        String type  = image.getContentType();

        if(image.isEmpty() || !TYPES.containsKey(type)) {
            throw new ResponseStatusException( "Upload a JPG, PNG image");
        }

        Files.createDirectories(uploadDir);
        String fileName = UUID.randomUUID() + TYPES.get(type);
        try (InputStream in = image.getInputStream()) {
            Files.copy(in, uploadDir.resolve(fileName));
        }

        Inventory inventory = new Inventory();
        inventory.setQuantity(request.quantity());
        inventory.setCreatedAt(new Timestamp(System.currentTimeMillis()));
        inventory.setUpdatedAt(new Timestamp(System.currentTimeMillis()));

        Products product = new Products();
        product.setProductName(request.productName());
        product.setCategory(request.category());
        product.setPrice(request.price());
        product.setDescription(request.description());
        product.setImageUrl("/images/"+fileName);
        product.setInventory(inventory);
        product.setCreatedAt(new Timestamp(System.currentTimeMillis()));
        product.setUpdatedAt(new Timestamp(System.currentTimeMillis()));


        return productRepo.save(product);
    }


    public List<ProductResponse> getProducts() {

        List<Products> products = productRepo.findAll();
        return products.stream()
                .map(product->new ProductResponse(
                        product.getProductId(),
                        product.getProductName(),
                        product.getCategory(),
                        product.getPrice(),
                        product.getInventory().getQuantity(),
                        product.getDescription(),
                        product.getImageUrl()

                )).toList();

    }

    public ProductResponse updateProduct(Long productId, ProductRequest productRequest) {
        Products product = productRepo.findById(productId)
                .orElseThrow(() -> new ResponseStatusException("Product not found"));

        product.setProductName(productRequest.productName());
        product.setCategory(productRequest.category());
        product.setPrice(productRequest.price());
        product.setDescription(productRequest.description());
        product.setUpdatedAt(new Timestamp(System.currentTimeMillis()));
        product.getInventory().setQuantity(productRequest.quantity());
        product.getInventory().setUpdatedAt(new Timestamp(System.currentTimeMillis()));
        productRepo.save(product);

        return new ProductResponse(
                product.getProductId(),
                product.getProductName(),
                product.getCategory(),
                product.getPrice(),
                product.getInventory().getQuantity(),
                product.getDescription(),
                product.getImageUrl()
        );
    }

    @Transactional
    public Map<String, Object> deleteProduct(Long productId) throws IOException{
        Products product = productRepo.findById(productId)
                .orElseThrow(() -> new ResponseStatusException("Product not found"));

        String filename = Path.of(product.getImageUrl()).getFileName().toString();
        Path file = uploadDir.resolve(filename);

        Files.deleteIfExists(file);

        //Check if the product has any pending orders before deleting it


        productRepo.delete(product);

        return Map.of(
                "message", "Product deleted successfully",
                "isSuccess", true
        );
    }
}

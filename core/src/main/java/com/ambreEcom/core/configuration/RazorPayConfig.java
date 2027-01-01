package com.ambreEcom.core.configuration;

import com.razorpay.RazorpayClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RazorPayConfig {

    @Bean
    public RazorpayClient razorpayClient(@Value("${razorpay-key}") String key,
                                         @Value("${razorpay-secret}") String secret) throws Exception {
        return new RazorpayClient(key, secret);
    }

}

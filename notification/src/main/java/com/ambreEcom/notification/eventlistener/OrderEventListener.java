package com.ambreEcom.notification.eventlistener;

import com.ambreEcom.notification.service.EmailService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class OrderEventListener {

    @Autowired
    private EmailService emailService;

    @KafkaListener(topics="order-confirmed")
    public void onOrderConfirmed(OrderConfirmedEvent event){
        emailService.sendOrderConfirmation(event);
    }

}

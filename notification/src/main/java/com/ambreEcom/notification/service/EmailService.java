package com.ambreEcom.notification.service;

import com.ambreEcom.notification.eventlistener.OrderConfirmedEvent;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.backoff.FixedBackOff;

@Service
public class EmailService {

    @Autowired
    JavaMailSender mailSender;

    public void sendOrderConfirmation(OrderConfirmedEvent event) {
        SimpleMailMessage mail = new SimpleMailMessage();

        mail.setFrom("no-reply@ambreecom.com");
        mail.setTo(event.email());
        mail.setSubject("Order " + event.orderId() + " confirmed");
        mail.setText("Hi " + event.fullName() + ",\n\nYour order " +
                event.orderId() + " for Rs. " + event.totalAmount() +
                " is confirmed. \n\nThank You!");
        mailSender.send(mail);
    }
}

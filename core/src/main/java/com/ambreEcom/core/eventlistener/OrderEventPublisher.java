package com.ambreEcom.core.eventlistener;

import com.ambreEcom.core.dto.OrderConfirmedEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Slf4j
@Component
public class OrderEventPublisher {

    @Autowired
    KafkaTemplate<Object, Object> kafkaTemplate;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(OrderConfirmedEvent event){
        kafkaTemplate.send("order-confirmed", event.orderId(), event)
                .whenComplete((result, error)->{
                    if(error!=null){
                        log.error("Could not publish order {}", event.orderId(), error);
                    }
                });
    }
}

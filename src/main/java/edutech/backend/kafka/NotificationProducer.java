//package edutech.backend.kafka;
//
//import edutech.backend.dto.NotificationEvent;
//import lombok.RequiredArgsConstructor;
//import org.springframework.beans.factory.annotation.Value;
//import org.springframework.kafka.core.KafkaTemplate;
//import org.springframework.stereotype.Component;
//
//@Component
//@RequiredArgsConstructor
//public class NotificationProducer {
//
//    private final KafkaTemplate<String, NotificationEvent> kafkaTemplate;
//
//    @Value("${notification.kafka.topic}")
//    private String topic;
//
//    public void sendNotification(NotificationEvent event) {
//
//        System.out.println("Topic = " + topic);
//        System.out.println("Event = " + event);
//
//        kafkaTemplate.send(topic, event);
//
//        System.out.println("Notification sent to Kafka");
//    }
//}
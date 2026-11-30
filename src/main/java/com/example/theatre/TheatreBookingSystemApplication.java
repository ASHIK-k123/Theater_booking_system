
package com.example.theatre;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TheatreBookingSystemApplication {

    public static void main(String[] args) {
        SpringApplication.run(TheatreBookingSystemApplication.class, args);
    }
}

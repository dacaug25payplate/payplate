package com.payplate.orderservice.services;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.ClientHttpRequestFactories;
import org.springframework.boot.web.client.ClientHttpRequestFactorySettings;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import com.payplate.orderservice.dto.OrderDtos.ResolvedMenuItem;
import com.payplate.orderservice.dto.OrderDtos.SessionInfo;

public class ServiceClients {

    public interface MenuLookupClient {
        List<ResolvedMenuItem> resolveItems(UUID restaurantId, List<UUID> itemIds);
    }

    public interface SessionLookupClient {
        SessionInfo getSession(UUID sessionId);
    }

    @Component
    public static class HttpClients implements MenuLookupClient, SessionLookupClient {
        private final RestClient menuClient;
        private final RestClient restaurantClient;
        private final String internalSecret;

        public HttpClients(
                @Value("${app.services.menu-url}") String menuUrl,
                @Value("${app.services.restaurant-url}") String restaurantUrl,
                @Value("${app.internal-secret}") String internalSecret) {
            this.internalSecret = internalSecret;
            var settings = ClientHttpRequestFactorySettings.DEFAULTS
                    .withConnectTimeout(Duration.ofSeconds(3))
                    .withReadTimeout(Duration.ofSeconds(5));
            var factory = ClientHttpRequestFactories.get(settings);
            this.menuClient = RestClient.builder().baseUrl(menuUrl).requestFactory(factory).build();
            this.restaurantClient = RestClient.builder().baseUrl(restaurantUrl).requestFactory(factory).build();
        }

        @Override
        public List<ResolvedMenuItem> resolveItems(UUID restaurantId, List<UUID> itemIds) {
            try {
                return menuClient.post()
                        .uri("/internal/v1/menu/restaurants/{id}/resolve-items", restaurantId)
                        .header("X-Internal-Secret", internalSecret)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("itemIds", itemIds))
                        .retrieve()
                        .body(new ParameterizedTypeReference<>() {});
            } catch (HttpClientErrorException ex) {
                throw new IllegalArgumentException(ex.getResponseBodyAsString());
            }
        }

        @Override
        public SessionInfo getSession(UUID sessionId) {
            try {
                return restaurantClient.get()
                        .uri("/internal/v1/sessions/{id}", sessionId)
                        .header("X-Internal-Secret", internalSecret)
                        .retrieve()
                        .body(SessionInfo.class);
            } catch (HttpClientErrorException ex) {
                throw new IllegalArgumentException("Invalid table session");
            }
        }
    }
}

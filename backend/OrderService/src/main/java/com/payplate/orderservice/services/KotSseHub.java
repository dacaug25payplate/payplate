package com.payplate.orderservice.services;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Component
public class KotSseHub {

    private record Subscriber(SseEmitter emitter, UUID sessionFilter) {}

    private final Map<UUID, List<Subscriber>> listeners = new ConcurrentHashMap<>();

    public SseEmitter subscribe(UUID restaurantId, UUID sessionFilter) {
        SseEmitter emitter = new SseEmitter(0L);
        var sub = new Subscriber(emitter, sessionFilter);
        listeners.computeIfAbsent(restaurantId, k -> new CopyOnWriteArrayList<>()).add(sub);

        Runnable cleanup = () -> remove(restaurantId, sub);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(e -> cleanup.run());

        try {
            emitter.send(SseEmitter.event().name("connected").data(Map.of("status", "ok")));
        } catch (IOException e) {
            cleanup.run();
        }
        return emitter;
    }

    public void publish(UUID restaurantId, UUID tableSessionId, UUID kotId, String status) {
        List<Subscriber> subs = listeners.get(restaurantId);
        if (subs == null || subs.isEmpty()) return;

        var payload = Map.of(
                "type", "KOT_UPDATED",
                "tableSessionId", tableSessionId.toString(),
                "kotId", kotId.toString(),
                "status", status);

        for (Subscriber sub : subs) {
            if (sub.sessionFilter() != null && !sub.sessionFilter().equals(tableSessionId)) {
                continue;
            }
            try {
                sub.emitter().send(SseEmitter.event().name("kot-update").data(payload));
            } catch (IOException ex) {
                remove(restaurantId, sub);
            }
        }
    }

    private void remove(UUID restaurantId, Subscriber sub) {
        List<Subscriber> subs = listeners.get(restaurantId);
        if (subs != null) subs.remove(sub);
    }
}

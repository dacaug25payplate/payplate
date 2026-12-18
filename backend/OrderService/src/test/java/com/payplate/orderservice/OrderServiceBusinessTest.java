package com.payplate.orderservice;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.payplate.orderservice.dto.OrderDtos.PlaceKotItemRequest;
import com.payplate.orderservice.dto.OrderDtos.PlaceKotRequest;
import com.payplate.orderservice.dto.OrderDtos.ResolvedMenuItem;
import com.payplate.orderservice.dto.OrderDtos.SessionInfo;
import com.payplate.orderservice.entities.Kot;
import com.payplate.orderservice.entities.KotStatus;
import com.payplate.orderservice.repositories.KotRepository;
import com.payplate.orderservice.services.KotSseHub;
import com.payplate.orderservice.services.OrderService;
import com.payplate.orderservice.services.ServiceClients.MenuLookupClient;
import com.payplate.orderservice.services.ServiceClients.SessionLookupClient;

@ExtendWith(MockitoExtension.class)
class OrderServiceBusinessTest {

    @Mock private KotRepository kotRepo;
    @Mock private MenuLookupClient menuClient;
    @Mock private SessionLookupClient sessionClient;

    private OrderService orderService;

    @BeforeEach
    void setup() {
        orderService = new OrderService(kotRepo, menuClient, sessionClient, new KotSseHub());
    }

    @Test
    void placeKotFetchesAuthoritativePricesFromMenuServiceAndSnapshotsKotNumber() {
        UUID restId = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();
        UUID tableId = UUID.randomUUID();
        UUID itemId = UUID.randomUUID();

        when(kotRepo.findByRestaurantIdAndIdempotencyKey(restId, "key-1")).thenReturn(Optional.empty());
        when(sessionClient.getSession(sessionId))
                .thenReturn(new SessionInfo(sessionId, restId, tableId, "T4", "ACTIVE"));
        when(menuClient.resolveItems(restId, List.of(itemId)))
                .thenReturn(List.of(new ResolvedMenuItem(itemId, "Paneer Masala", new BigDecimal("220.00"), null)));
        when(kotRepo.countByTableSessionId(sessionId)).thenReturn(1);
        when(kotRepo.save(any(Kot.class))).thenAnswer(inv -> {
            Kot k = inv.getArgument(0);
            k.setId(UUID.randomUUID());
            return k;
        });

        var req = new PlaceKotRequest(null, List.of(new PlaceKotItemRequest(itemId, 2, "Less spicy")));
        var kot = orderService.placeKot(restId, "GUEST_TABLE", sessionId, sessionId, "key-1", req);

        assertEquals(2, kot.kotNumber());
        assertEquals(new BigDecimal("440.00"), kot.subtotalAmount());
        assertEquals("T4", kot.tableCode());
        assertEquals(KotStatus.PENDING, kot.status());
    }

    @Test
    void placeKotRejectsWhenBillAlreadyRequested() {
        UUID restId = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();
        UUID tableId = UUID.randomUUID();
        UUID itemId = UUID.randomUUID();

        when(sessionClient.getSession(sessionId))
                .thenReturn(new SessionInfo(sessionId, restId, tableId, "T4", "BILL_REQUESTED"));

        var req = new PlaceKotRequest(null, List.of(new PlaceKotItemRequest(itemId, 1, null)));
        assertThrows(IllegalStateException.class,
                () -> orderService.placeKot(restId, "GUEST_TABLE", sessionId, sessionId, null, req));
        verify(kotRepo, never()).save(any());
    }

    @Test
    void updateKotStatusEnforcesRoleAndForwardOnlyTransitions() {
        UUID restId = UUID.randomUUID();
        UUID kotId = UUID.randomUUID();
        Kot kot = new Kot();
        kot.setId(kotId);
        kot.setRestaurantId(restId);
        kot.setTableSessionId(UUID.randomUUID());
        kot.setStatus(KotStatus.READY);

        when(kotRepo.findById(kotId)).thenReturn(Optional.of(kot));

        assertThrows(SecurityException.class,
                () -> orderService.updateKotStatus(restId, kotId, "KOT_KITCHEN", KotStatus.DELIVERED, null));
        assertThrows(IllegalStateException.class,
                () -> orderService.updateKotStatus(restId, kotId, "KOT_KITCHEN", KotStatus.IN_PREPARATION, null));

        when(kotRepo.save(any(Kot.class))).thenAnswer(inv -> inv.getArgument(0));
        var updated = orderService.updateKotStatus(restId, kotId, "WAITER", KotStatus.DELIVERED, null);
        assertEquals(KotStatus.DELIVERED, updated.status());
    }
}

package com.payplate.restaurantservice;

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

import com.payplate.restaurantservice.dto.RestaurantDtos.OnboardRestaurantRequest;
import com.payplate.restaurantservice.entity.DiningTable;
import com.payplate.restaurantservice.entity.Restaurant;
import com.payplate.restaurantservice.entity.RestaurantStatus;
import com.payplate.restaurantservice.entity.SessionStatus;
import com.payplate.restaurantservice.entity.TableSession;
import com.payplate.restaurantservice.entity.TableStatus;
import com.payplate.restaurantservice.repository.DiningTableRepository;
import com.payplate.restaurantservice.repository.DiningZoneRepository;
import com.payplate.restaurantservice.repository.KitchenStationRepository;
import com.payplate.restaurantservice.repository.RestaurantRepository;
import com.payplate.restaurantservice.repository.TableSessionRepository;
import com.payplate.restaurantservice.security.GuestJwtService;
import com.payplate.restaurantservice.service.QrSessionService;
import com.payplate.restaurantservice.service.RestaurantManagementService;

@ExtendWith(MockitoExtension.class)
class RestaurantServiceTests {

    @Mock private RestaurantRepository restaurantRepo;
    @Mock private KitchenStationRepository stationRepo;
    @Mock private DiningZoneRepository zoneRepo;
    @Mock private DiningTableRepository tableRepo;
    @Mock private TableSessionRepository sessionRepo;

    private RestaurantManagementService managementService;
    private QrSessionService qrSessionService;
    private GuestJwtService guestJwtService;

    @BeforeEach
    void setup() {
        managementService = new RestaurantManagementService(
                restaurantRepo, stationRepo, zoneRepo, tableRepo, sessionRepo,
                "http://localhost:8081", "test-internal-secret");
        guestJwtService = new GuestJwtService("test-jwt-secret-key-at-least-32-bytes-long", 3600000L);
        qrSessionService = new QrSessionService(
                tableRepo, restaurantRepo, sessionRepo, managementService, guestJwtService);
    }

    @Test
    void onboardRejectsReservedSlugs() {
        var req = new OnboardRestaurantRequest(
                "Admin Hotel", "admin", "Pune", "9876543210", "INR",
                new BigDecimal("5.00"), "Asia/Kolkata", "mgr", "Manager", "Pass@123", "9876543210");
        assertThrows(IllegalArgumentException.class, () -> managementService.onboardRestaurant(req));
        verify(restaurantRepo, never()).save(any());
    }

    @Test
    void enterByQrOpensSessionAndMintsScopedGuestJwt() {
        UUID restId = UUID.randomUUID();
        UUID tableId = UUID.randomUUID();
        String qrToken = "qr-secret-123";

        Restaurant r = new Restaurant();
        r.setId(restId);
        r.setName("Spice Garden");
        r.setSlug("spice-garden");
        r.setStatus(RestaurantStatus.ACTIVE);
        r.setRequireWaiterToOpenTable(false);

        DiningTable table = new DiningTable();
        table.setId(tableId);
        table.setRestaurantId(restId);
        table.setTableCode("T4");
        table.setQrToken(qrToken);
        table.setStatus(TableStatus.AVAILABLE);

        when(tableRepo.findByQrToken(qrToken)).thenReturn(Optional.of(table));
        when(restaurantRepo.findById(restId)).thenReturn(Optional.of(r));
        when(tableRepo.findByIdForUpdate(tableId)).thenReturn(Optional.of(table));
        when(sessionRepo.findFirstByTableIdAndStatusInOrderByOpenedAtDesc(eq(tableId), anyList()))
                .thenReturn(Optional.empty());
        when(sessionRepo.save(any(TableSession.class))).thenAnswer(inv -> {
            TableSession s = inv.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });

        var res = qrSessionService.enterByQr(qrToken);
        assertFalse(res.browseOnly());
        assertNotNull(res.guestToken());
        assertEquals(TableStatus.OCCUPIED, table.getStatus());

        var claims = guestJwtService.parseAuthToken(res.guestToken());
        assertEquals("GUEST_TABLE", claims.get("role", String.class));
        assertEquals(restId.toString(), claims.get("restaurantId", String.class));
        assertEquals("T4", claims.get("tableCode", String.class));
    }

    @Test
    void closeSessionOnPaidRespectsAutoReleaseSetting() {
        UUID restId = UUID.randomUUID();
        UUID tableId = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();

        Restaurant r = new Restaurant();
        r.setId(restId);
        r.setAutoReleaseTableOnPay(false);

        TableSession session = new TableSession();
        session.setId(sessionId);
        session.setRestaurantId(restId);
        session.setTableId(tableId);
        session.setStatus(SessionStatus.BILL_REQUESTED);

        DiningTable table = new DiningTable();
        table.setId(tableId);
        table.setStatus(TableStatus.BILL_REQUESTED);

        when(sessionRepo.findById(sessionId)).thenReturn(Optional.of(session));
        when(restaurantRepo.findById(restId)).thenReturn(Optional.of(r));
        when(tableRepo.findByIdForUpdate(tableId)).thenReturn(Optional.of(table));

        qrSessionService.closeSessionOnPaid(sessionId);

        assertEquals(SessionStatus.CLOSED, session.getStatus());
        assertEquals(TableStatus.CLEANING, table.getStatus());
    }
}

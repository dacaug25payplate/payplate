package com.payplate.restaurantservice.service;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.ClientHttpRequestFactories;
import org.springframework.boot.web.client.ClientHttpRequestFactorySettings;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import com.payplate.restaurantservice.dto.RestaurantDtos.CreateStationRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.CreateZoneRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.OnboardRestaurantRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.OnboardRestaurantResponse;
import com.payplate.restaurantservice.dto.RestaurantDtos.RestaurantView;
import com.payplate.restaurantservice.dto.RestaurantDtos.StationView;
import com.payplate.restaurantservice.dto.RestaurantDtos.TableLayoutUpdate;
import com.payplate.restaurantservice.dto.RestaurantDtos.TableView;
import com.payplate.restaurantservice.dto.RestaurantDtos.UpdateRestaurantSettingsRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.UpsertTableRequest;
import com.payplate.restaurantservice.dto.RestaurantDtos.ZoneView;
import com.payplate.restaurantservice.entity.DiningTable;
import com.payplate.restaurantservice.entity.DiningZone;
import com.payplate.restaurantservice.entity.KitchenStation;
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

@Service
public class RestaurantManagementService {

    private static final Pattern SLUG_PATTERN = Pattern.compile("^[a-z0-9](?:[a-z0-9-]{1,48}[a-z0-9])$");
    private static final Set<String> RESERVED_SLUGS = Set.of(
            "www", "api", "auth", "admin", "platform", "app", "ws", "media",
            "cdn", "static", "assets", "status", "docs", "mail", "support", "billing", "dev", "staging", "localhost");

    private final RestaurantRepository restaurantRepo;
    private final KitchenStationRepository stationRepo;
    private final DiningZoneRepository zoneRepo;
    private final DiningTableRepository tableRepo;
    private final TableSessionRepository sessionRepo;
    private final RestClient authClient;
    private final String internalSecret;

    public RestaurantManagementService(
            RestaurantRepository restaurantRepo,
            KitchenStationRepository stationRepo,
            DiningZoneRepository zoneRepo,
            DiningTableRepository tableRepo,
            TableSessionRepository sessionRepo,
            @Value("${app.services.auth-url}") String authUrl,
            @Value("${app.internal-secret}") String internalSecret) {
        this.restaurantRepo = restaurantRepo;
        this.stationRepo = stationRepo;
        this.zoneRepo = zoneRepo;
        this.tableRepo = tableRepo;
        this.sessionRepo = sessionRepo;
        this.internalSecret = internalSecret;
        var settings = ClientHttpRequestFactorySettings.DEFAULTS
                .withConnectTimeout(Duration.ofSeconds(3))
                .withReadTimeout(Duration.ofSeconds(5));
        this.authClient = RestClient.builder()
                .baseUrl(authUrl)
                .requestFactory(ClientHttpRequestFactories.get(settings))
                .build();
    }

    public OnboardRestaurantResponse onboardRestaurant(OnboardRestaurantRequest req) {
        String cleanSlug = req.slug().trim().toLowerCase(Locale.ROOT);
        if (!SLUG_PATTERN.matcher(cleanSlug).matches() || RESERVED_SLUGS.contains(cleanSlug)) {
            throw new IllegalArgumentException("Invalid or reserved restaurant slug");
        }
        if (restaurantRepo.existsBySlug(cleanSlug)) {
            throw new IllegalStateException("Restaurant slug already exists");
        }

        Restaurant r = new Restaurant();
        r.setName(req.name().trim());
        r.setSlug(cleanSlug);
        r.setAddress(req.address());
        r.setPhone(req.phone());
        r.setCurrencyCode(req.currencyCode() != null && req.currencyCode().length() == 3
                ? req.currencyCode().toUpperCase(Locale.ROOT)
                : "INR");
        r.setTaxRate(req.taxRate() != null ? req.taxRate() : new BigDecimal("5.00"));
        r.setTimezone(req.timezone() != null && !req.timezone().isBlank() ? req.timezone().trim() : "Asia/Kolkata");
        r.setStatus(RestaurantStatus.PENDING);
        r = restaurantRepo.save(r);

        try {
            seedDefaultLayout(r.getId());
            var payload = Map.of(
                    "restaurantId", r.getId(),
                    "username", req.adminUsername().trim(),
                    "fullName", req.adminFullName().trim(),
                    "password", req.adminPassword(),
                    "mobileNo", req.adminMobileNo() != null ? req.adminMobileNo().trim() : "");
            authClient.post()
                    .uri("/internal/v1/users/restaurant-admin")
                    .header("X-Internal-Secret", internalSecret)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.Conflict ex) {
            compensateOnboarding(r.getId());
            throw new IllegalStateException("Manager username already exists");
        } catch (Exception ex) {
            compensateOnboarding(r.getId());
            throw new IllegalStateException("Failed to provision restaurant manager account: " + ex.getMessage());
        }

        r.setStatus(RestaurantStatus.ACTIVE);
        r = restaurantRepo.save(r);
        return new OnboardRestaurantResponse(RestaurantView.from(r), req.adminUsername().trim());
    }

    @Transactional
    protected void seedDefaultLayout(UUID restaurantId) {
        KitchenStation station = new KitchenStation();
        station.setRestaurantId(restaurantId);
        station.setName("Main Kitchen");
        stationRepo.save(station);

        DiningZone zone = new DiningZone();
        zone.setRestaurantId(restaurantId);
        zone.setName("Main Hall");
        zone.setSortOrder(1);
        zone = zoneRepo.save(zone);

        for (int i = 1; i <= 4; i++) {
            DiningTable table = new DiningTable();
            table.setRestaurantId(restaurantId);
            table.setZoneId(zone.getId());
            table.setTableCode("T" + i);
            table.setCapacity(4);
            table.setPosX((i - 1) % 2);
            table.setPosY((i - 1) / 2);
            tableRepo.save(table);
        }
    }

    @Transactional
    protected void compensateOnboarding(UUID restaurantId) {
        tableRepo.deleteByRestaurantId(restaurantId);
        zoneRepo.deleteByRestaurantId(restaurantId);
        stationRepo.deleteByRestaurantId(restaurantId);
        restaurantRepo.deleteById(restaurantId);
    }

    public List<RestaurantView> listAllRestaurants() {
        return restaurantRepo.findAllByOrderByCreatedAtDesc().stream()
                .map(RestaurantView::from)
                .toList();
    }

    @Transactional
    public RestaurantView updateRestaurantStatus(UUID restaurantId, RestaurantStatus status) {
        Restaurant r = restaurantRepo.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        r.setStatus(status);
        return RestaurantView.from(restaurantRepo.save(r));
    }

    public RestaurantView getRestaurant(UUID restaurantId) {
        return restaurantRepo.findById(restaurantId)
                .map(RestaurantView::from)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
    }

    @Transactional
    public RestaurantView updateSettings(UUID restaurantId, UpdateRestaurantSettingsRequest req) {
        Restaurant r = restaurantRepo.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        r.setName(req.name().trim());
        r.setAddress(req.address());
        r.setPhone(req.phone());
        r.setCurrencyCode(req.currencyCode().toUpperCase(Locale.ROOT));
        r.setTaxRate(req.taxRate());
        r.setTimezone(req.timezone().trim());
        r.setAutoReleaseTableOnPay(req.autoReleaseTableOnPay());
        r.setRequireWaiterToOpenTable(req.requireWaiterToOpenTable());
        return RestaurantView.from(restaurantRepo.save(r));
    }

    public List<StationView> listStations(UUID restaurantId) {
        return stationRepo.findByRestaurantIdOrderByNameAsc(restaurantId).stream()
                .map(StationView::from)
                .toList();
    }

    @Transactional
    public StationView createStation(UUID restaurantId, CreateStationRequest req) {
        KitchenStation s = new KitchenStation();
        s.setRestaurantId(restaurantId);
        s.setName(req.name().trim());
        return StationView.from(stationRepo.save(s));
    }

    @Transactional
    public void deleteStation(UUID restaurantId, UUID stationId) {
        KitchenStation s = stationRepo.findById(stationId)
                .orElseThrow(() -> new IllegalArgumentException("Kitchen station not found"));
        if (!restaurantId.equals(s.getRestaurantId())) throw new SecurityException("Access denied");
        stationRepo.delete(s);
    }

    public List<ZoneView> listZones(UUID restaurantId) {
        return zoneRepo.findByRestaurantIdOrderBySortOrderAscNameAsc(restaurantId).stream()
                .map(ZoneView::from)
                .toList();
    }

    @Transactional
    public ZoneView createZone(UUID restaurantId, CreateZoneRequest req) {
        DiningZone z = new DiningZone();
        z.setRestaurantId(restaurantId);
        z.setName(req.name().trim());
        z.setSortOrder(req.sortOrder());
        return ZoneView.from(zoneRepo.save(z));
    }

    @Transactional
    public TableView createTable(UUID restaurantId, UpsertTableRequest req) {
        String code = req.tableCode().trim().toUpperCase(Locale.ROOT);
        if (tableRepo.existsByRestaurantIdAndTableCodeIgnoreCase(restaurantId, code)) {
            throw new IllegalStateException("Table code already exists");
        }
        DiningZone zone = zoneRepo.findById(req.zoneId())
                .orElseThrow(() -> new IllegalArgumentException("Zone not found"));
        if (!restaurantId.equals(zone.getRestaurantId())) throw new SecurityException("Access denied");

        DiningTable t = new DiningTable();
        t.setRestaurantId(restaurantId);
        t.setZoneId(zone.getId());
        t.setTableCode(code);
        t.setCapacity(req.capacity());
        t.setPosX(req.posX());
        t.setPosY(req.posY());
        t.setShape(req.shape() != null ? req.shape().toUpperCase(Locale.ROOT) : "SQUARE");
        t.setStatus(TableStatus.AVAILABLE);
        return TableView.from(tableRepo.save(t), null);
    }

    @Transactional
    public void saveTableLayout(UUID restaurantId, List<TableLayoutUpdate> updates) {
        for (TableLayoutUpdate u : updates) {
            DiningTable t = tableRepo.findById(u.id())
                    .orElseThrow(() -> new IllegalArgumentException("Table not found"));
            if (!restaurantId.equals(t.getRestaurantId())) throw new SecurityException("Access denied");
            t.setPosX(u.posX());
            t.setPosY(u.posY());
            if (u.shape() != null && !u.shape().isBlank()) {
                t.setShape(u.shape().toUpperCase(Locale.ROOT));
            }
            tableRepo.save(t);
        }
    }

    @Transactional
    public TableView regenerateQrToken(UUID restaurantId, UUID tableId) {
        DiningTable t = tableRepo.findById(tableId)
                .orElseThrow(() -> new IllegalArgumentException("Table not found"));
        if (!restaurantId.equals(t.getRestaurantId())) throw new SecurityException("Access denied");
        t.setQrToken(UUID.randomUUID().toString());
        return TableView.from(tableRepo.save(t), null);
    }

    @Transactional
    public void deleteTable(UUID restaurantId, UUID tableId) {
        DiningTable t = tableRepo.findById(tableId)
                .orElseThrow(() -> new IllegalArgumentException("Table not found"));
        if (!restaurantId.equals(t.getRestaurantId())) throw new SecurityException("Access denied");
        if (t.getStatus() == TableStatus.OCCUPIED || t.getStatus() == TableStatus.BILL_REQUESTED) {
            throw new IllegalStateException("Cannot delete an occupied table");
        }
        tableRepo.delete(t);
    }

    public List<TableView> listTablesWithSessions(UUID restaurantId) {
        List<TableSession> openSessions = sessionRepo.findByRestaurantIdAndStatusInOrderByOpenedAtDesc(
                restaurantId, List.of(SessionStatus.ACTIVE, SessionStatus.BILL_REQUESTED));
        return tableRepo.findByRestaurantIdOrderByTableCodeAsc(restaurantId).stream()
                .map(t -> {
                    TableSession active = openSessions.stream()
                            .filter(s -> s.getTableId().equals(t.getId()))
                            .findFirst()
                            .orElse(null);
                    return TableView.from(t, active);
                })
                .toList();
    }
}

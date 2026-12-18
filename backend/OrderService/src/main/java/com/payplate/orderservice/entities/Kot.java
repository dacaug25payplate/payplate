package com.payplate.orderservice.entities;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
    name = "kots",
    indexes = {
        @Index(name = "idx_kots_rest_status", columnList = "restaurant_id,status"),
        @Index(name = "idx_kots_session", columnList = "table_session_id")
    },
    uniqueConstraints = @UniqueConstraint(name = "uk_kots_idempotency", columnNames = {"restaurant_id", "idempotency_key"})
)
public class Kot {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 36)
    private UUID id;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "restaurant_id", nullable = false, length = 36)
    private UUID restaurantId;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "table_session_id", nullable = false, length = 36)
    private UUID tableSessionId;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "table_id", nullable = false, length = 36)
    private UUID tableId;

    @Column(name = "table_code_snapshot", nullable = false, length = 24)
    private String tableCodeSnapshot;

    @Column(name = "kot_number", nullable = false)
    private int kotNumber;

    @Column(name = "placed_by_role", nullable = false, length = 32)
    private String placedByRole;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "placed_by_user_id", length = 36)
    private UUID placedByUserId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private KotStatus status = KotStatus.PENDING;

    @Column(name = "subtotal_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotalAmount = BigDecimal.ZERO;

    @Column(name = "void_reason", length = 255)
    private String voidReason;

    @Column(name = "idempotency_key", length = 64)
    private String idempotencyKey;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @OneToMany(mappedBy = "kot", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    private List<KotItem> items = new ArrayList<>();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getRestaurantId() { return restaurantId; }
    public void setRestaurantId(UUID restaurantId) { this.restaurantId = restaurantId; }

    public UUID getTableSessionId() { return tableSessionId; }
    public void setTableSessionId(UUID tableSessionId) { this.tableSessionId = tableSessionId; }

    public UUID getTableId() { return tableId; }
    public void setTableId(UUID tableId) { this.tableId = tableId; }

    public String getTableCodeSnapshot() { return tableCodeSnapshot; }
    public void setTableCodeSnapshot(String tableCodeSnapshot) { this.tableCodeSnapshot = tableCodeSnapshot; }

    public int getKotNumber() { return kotNumber; }
    public void setKotNumber(int kotNumber) { this.kotNumber = kotNumber; }

    public String getPlacedByRole() { return placedByRole; }
    public void setPlacedByRole(String placedByRole) { this.placedByRole = placedByRole; }

    public UUID getPlacedByUserId() { return placedByUserId; }
    public void setPlacedByUserId(UUID placedByUserId) { this.placedByUserId = placedByUserId; }

    public KotStatus getStatus() { return status; }
    public void setStatus(KotStatus status) { this.status = status; }

    public BigDecimal getSubtotalAmount() { return subtotalAmount; }
    public void setSubtotalAmount(BigDecimal subtotalAmount) { this.subtotalAmount = subtotalAmount; }

    public String getVoidReason() { return voidReason; }
    public void setVoidReason(String voidReason) { this.voidReason = voidReason; }

    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public List<KotItem> getItems() { return items; }
    public void setItems(List<KotItem> items) { this.items = items; }
}

package com.payplate.restaurantservice.entity;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

@Entity
@Table(
    name = "table_sessions",
    indexes = {
        @Index(name = "idx_sessions_restaurant_status", columnList = "restaurant_id,status"),
        @Index(name = "idx_sessions_table_status", columnList = "table_id,status")
    }
)
public class TableSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 36)
    private UUID id;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "restaurant_id", nullable = false, length = 36)
    private UUID restaurantId;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "table_id", nullable = false, length = 36)
    private UUID tableId;

    @Column(name = "table_code_snapshot", nullable = false, length = 24)
    private String tableCodeSnapshot;

    @Column(name = "session_code", nullable = false, length = 16)
    private String sessionCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private SessionStatus status = SessionStatus.ACTIVE;

    @Column(name = "opened_by", nullable = false, length = 16)
    private String openedBy;

    @Column(name = "opened_at", nullable = false, updatable = false)
    private Instant openedAt = Instant.now();

    @Column(name = "closed_at")
    private Instant closedAt;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getRestaurantId() { return restaurantId; }
    public void setRestaurantId(UUID restaurantId) { this.restaurantId = restaurantId; }

    public UUID getTableId() { return tableId; }
    public void setTableId(UUID tableId) { this.tableId = tableId; }

    public String getTableCodeSnapshot() { return tableCodeSnapshot; }
    public void setTableCodeSnapshot(String tableCodeSnapshot) { this.tableCodeSnapshot = tableCodeSnapshot; }

    public String getSessionCode() { return sessionCode; }
    public void setSessionCode(String sessionCode) { this.sessionCode = sessionCode; }

    public SessionStatus getStatus() { return status; }
    public void setStatus(SessionStatus status) { this.status = status; }

    public String getOpenedBy() { return openedBy; }
    public void setOpenedBy(String openedBy) { this.openedBy = openedBy; }

    public Instant getOpenedAt() { return openedAt; }
    public void setOpenedAt(Instant openedAt) { this.openedAt = openedAt; }

    public Instant getClosedAt() { return closedAt; }
    public void setClosedAt(Instant closedAt) { this.closedAt = closedAt; }
}

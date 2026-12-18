package com.payplate.restaurantservice.entity;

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
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;

@Entity
@Table(
    name = "dining_tables",
    indexes = @Index(name = "idx_tables_restaurant", columnList = "restaurant_id"),
    uniqueConstraints = @UniqueConstraint(name = "uk_restaurant_table_code", columnNames = {"restaurant_id", "table_code"})
)
public class DiningTable {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 36)
    private UUID id;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "restaurant_id", nullable = false, length = 36)
    private UUID restaurantId;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "zone_id", nullable = false, length = 36)
    private UUID zoneId;

    @Column(name = "table_code", nullable = false, length = 24)
    private String tableCode;

    @Column(nullable = false)
    private int capacity = 4;

    @Column(name = "qr_token", nullable = false, unique = true, length = 64)
    private String qrToken = UUID.randomUUID().toString();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private TableStatus status = TableStatus.AVAILABLE;

    @Column(name = "pos_x", nullable = false)
    private int posX = 0;

    @Column(name = "pos_y", nullable = false)
    private int posY = 0;

    @Column(nullable = false, length = 16)
    private String shape = "SQUARE";

    @Version
    private long version;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getRestaurantId() { return restaurantId; }
    public void setRestaurantId(UUID restaurantId) { this.restaurantId = restaurantId; }

    public UUID getZoneId() { return zoneId; }
    public void setZoneId(UUID zoneId) { this.zoneId = zoneId; }

    public String getTableCode() { return tableCode; }
    public void setTableCode(String tableCode) { this.tableCode = tableCode; }

    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }

    public String getQrToken() { return qrToken; }
    public void setQrToken(String qrToken) { this.qrToken = qrToken; }

    public TableStatus getStatus() { return status; }
    public void setStatus(TableStatus status) { this.status = status; }

    public int getPosX() { return posX; }
    public void setPosX(int posX) { this.posX = posX; }

    public int getPosY() { return posY; }
    public void setPosY(int posY) { this.posY = posY; }

    public String getShape() { return shape; }
    public void setShape(String shape) { this.shape = shape; }

    public long getVersion() { return version; }
    public void setVersion(long version) { this.version = version; }
}

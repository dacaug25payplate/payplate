package com.payplate.orderservice.entities;

import java.math.BigDecimal;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "kot_items")
public class KotItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 36)
    private UUID id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "kot_id")
    private Kot kot;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "menu_item_id", nullable = false, length = 36)
    private UUID menuItemId;

    @Column(name = "menu_name_snapshot", nullable = false, length = 140)
    private String menuNameSnapshot;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "kitchen_station_id", length = 36)
    private UUID kitchenStationId;

    @Column(name = "unit_price_snapshot", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPriceSnapshot;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "line_total", nullable = false, precision = 12, scale = 2)
    private BigDecimal lineTotal;

    @Column(length = 255)
    private String notes;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public Kot getKot() { return kot; }
    public void setKot(Kot kot) { this.kot = kot; }

    public UUID getMenuItemId() { return menuItemId; }
    public void setMenuItemId(UUID menuItemId) { this.menuItemId = menuItemId; }

    public String getMenuNameSnapshot() { return menuNameSnapshot; }
    public void setMenuNameSnapshot(String menuNameSnapshot) { this.menuNameSnapshot = menuNameSnapshot; }

    public UUID getKitchenStationId() { return kitchenStationId; }
    public void setKitchenStationId(UUID kitchenStationId) { this.kitchenStationId = kitchenStationId; }

    public BigDecimal getUnitPriceSnapshot() { return unitPriceSnapshot; }
    public void setUnitPriceSnapshot(BigDecimal unitPriceSnapshot) { this.unitPriceSnapshot = unitPriceSnapshot; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public BigDecimal getLineTotal() { return lineTotal; }
    public void setLineTotal(BigDecimal lineTotal) { this.lineTotal = lineTotal; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}

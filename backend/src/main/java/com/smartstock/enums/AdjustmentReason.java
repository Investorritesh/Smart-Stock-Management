package com.smartstock.enums;

public enum AdjustmentReason {
    PHYSICAL_STOCK_VERIFICATION("Physical Stock Verification"),
    DAMAGED_INVENTORY_CORRECTION("Damaged Inventory Correction"),
    MISSING_INVENTORY_CORRECTION("Missing Inventory Correction"),
    DATA_CORRECTION("Data Correction"),
    OTHER("Other");

    private final String label;

    AdjustmentReason(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}

package com.smartstock.enums;

public enum StockOutReason {
    CUSTOMER_SALE("Customer Sale"),
    DAMAGED_GOODS("Damaged Goods"),
    INTERNAL_USAGE("Internal Usage"),
    EXPIRED_PRODUCT("Expired Product"),
    OTHER("Other");

    private final String label;

    StockOutReason(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}

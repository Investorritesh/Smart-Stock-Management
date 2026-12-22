package com.smartstock.util;

import com.smartstock.entity.StockMovement;

import java.nio.charset.StandardCharsets;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

public final class CsvExportUtil {
    private static final DateTimeFormatter ISO_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(ZoneOffset.UTC);

    private CsvExportUtil() {}

    public static byte[] stockMovementsToCsv(List<StockMovement> movements) {
        StringBuilder sb = new StringBuilder();
        sb.append("Movement ID,Product Name,SKU,Movement Type,Previous Quantity,Movement Quantity,New Quantity,Unit Cost,Supplier,Reference Number,Reason,Performed By,Date (UTC),Remarks\n");
        for (StockMovement m : movements) {
            sb.append(escape(String.valueOf(m.getId()))).append(',')
              .append(escape(m.getProduct().getProductName())).append(',')
              .append(escape(m.getProduct().getSku())).append(',')
              .append(escape(m.getMovementType().name())).append(',')
              .append(m.getPreviousQuantity()).append(',')
              .append(m.getMovementQuantity()).append(',')
              .append(m.getNewQuantity()).append(',')
              .append(m.getUnitCost() != null ? m.getUnitCost().toPlainString() : "").append(',')
              .append(escape(m.getSupplier() != null ? m.getSupplier().getSupplierName() : "")).append(',')
              .append(escape(m.getReferenceNumber())).append(',')
              .append(escape(m.getReason())).append(',')
              .append(escape(m.getPerformedBy().getFullName())).append(',')
              .append(escape(ISO_FORMAT.format(m.getCreatedAt()))).append(',')
              .append(escape(m.getRemarks()))
              .append('\n');
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static String escape(String value) {
        if (value == null) return "";
        // Guard against CSV formula injection in spreadsheet tools
        String safe = value;
        if (!safe.isEmpty()) {
            char first = safe.charAt(0);
            if (first == '=' || first == '+' || first == '-' || first == '@' || first == '\t' || first == '\r') {
                safe = "'" + safe;
            }
        }
        if (safe.contains(",") || safe.contains("\"") || safe.contains("\n") || safe.contains("\r")) {
            return "\"" + safe.replace("\"", "\"\"") + "\"";
        }
        return safe;
    }
}

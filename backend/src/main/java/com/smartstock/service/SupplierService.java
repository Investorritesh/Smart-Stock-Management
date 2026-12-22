package com.smartstock.service;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.supplier.SupplierDto;
import com.smartstock.dto.supplier.SupplierRequest;

import java.util.List;

public interface SupplierService {
    PageResponse<SupplierDto> listSuppliers(String search, int page, int size);
    List<SupplierDto> listAllSuppliers();
    SupplierDto getSupplier(Long id);
    SupplierDto createSupplier(SupplierRequest request);
    SupplierDto updateSupplier(Long id, SupplierRequest request);
    void deleteSupplier(Long id);
}

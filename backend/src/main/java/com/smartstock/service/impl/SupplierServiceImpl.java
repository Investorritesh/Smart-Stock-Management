package com.smartstock.service.impl;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.supplier.SupplierDto;
import com.smartstock.dto.supplier.SupplierRequest;
import com.smartstock.entity.Supplier;
import com.smartstock.exception.BadRequestException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.StockMovementRepository;
import com.smartstock.repository.SupplierRepository;
import com.smartstock.service.SupplierService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SupplierServiceImpl implements SupplierService {

    private final SupplierRepository supplierRepository;
    private final StockMovementRepository stockMovementRepository;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<SupplierDto> listSuppliers(String search, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by(Sort.Direction.ASC, "supplierName"));
        return PageResponse.from(supplierRepository.searchSuppliers(search, pageable).map(SupplierDto::fromEntity));
    }

    @Override
    @Transactional(readOnly = true)
    public List<SupplierDto> listAllSuppliers() {
        return supplierRepository.findAll(Sort.by(Sort.Direction.ASC, "supplierName"))
                .stream()
                .map(SupplierDto::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public SupplierDto getSupplier(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        return SupplierDto.fromEntity(supplier);
    }

    @Override
    @Transactional
    public SupplierDto createSupplier(SupplierRequest request) {
        Supplier supplier = Supplier.builder()
                .supplierName(request.getSupplierName().trim())
                .contactPerson(trimOrNull(request.getContactPerson()))
                .email(trimOrNull(request.getEmail()))
                .phone(trimOrNull(request.getPhone()))
                .address(trimOrNull(request.getAddress()))
                .build();
        return SupplierDto.fromEntity(supplierRepository.save(supplier));
    }

    @Override
    @Transactional
    public SupplierDto updateSupplier(Long id, SupplierRequest request) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        supplier.setSupplierName(request.getSupplierName().trim());
        supplier.setContactPerson(trimOrNull(request.getContactPerson()));
        supplier.setEmail(trimOrNull(request.getEmail()));
        supplier.setPhone(trimOrNull(request.getPhone()));
        supplier.setAddress(trimOrNull(request.getAddress()));
        return SupplierDto.fromEntity(supplierRepository.save(supplier));
    }

    @Override
    @Transactional
    public void deleteSupplier(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        if (stockMovementRepository.existsBySupplierId(id)) {
            throw new BadRequestException("Cannot delete supplier linked to historical stock movements");
        }
        supplierRepository.delete(supplier);
    }

    private String trimOrNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}

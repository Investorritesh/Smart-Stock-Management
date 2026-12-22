package com.smartstock.dto.supplier;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SupplierRequest {
    @NotBlank(message = "Supplier name is required")
    @Size(min = 2, max = 150)
    private String supplierName;

    @Size(max = 120)
    private String contactPerson;

    @Email(message = "Please enter a valid email address")
    @Size(max = 180)
    private String email;

    @Size(max = 40)
    private String phone;

    @Size(max = 500)
    private String address;
}

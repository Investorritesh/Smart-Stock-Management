package com.smartstock.dto.category;

import com.smartstock.entity.Category;
import lombok.*;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CategoryDto {
    private Long id;
    private String name;
    private String description;
    private long productCount;
    private Instant createdAt;

    public static CategoryDto fromEntity(Category category, long productCount) {
        return CategoryDto.builder()
                .id(category.getId())
                .name(category.getName())
                .description(category.getDescription())
                .productCount(productCount)
                .createdAt(category.getCreatedAt())
                .build();
    }
}

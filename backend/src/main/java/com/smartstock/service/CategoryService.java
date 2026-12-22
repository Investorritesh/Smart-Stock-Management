package com.smartstock.service;

import com.smartstock.dto.category.CategoryDto;
import com.smartstock.dto.category.CategoryRequest;

import java.util.List;

public interface CategoryService {
    List<CategoryDto> listCategories();
    CategoryDto getCategory(Long id);
    CategoryDto createCategory(CategoryRequest request);
    CategoryDto updateCategory(Long id, CategoryRequest request);
    void deleteCategory(Long id);
}

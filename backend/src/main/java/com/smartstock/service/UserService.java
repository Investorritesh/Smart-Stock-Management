package com.smartstock.service;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.user.CreateUserRequest;
import com.smartstock.dto.user.UpdateUserRequest;
import com.smartstock.dto.user.UserDto;

public interface UserService {
    PageResponse<UserDto> listUsers(String search, int page, int size);
    UserDto getUser(Long id);
    UserDto createUser(CreateUserRequest request);
    UserDto updateUser(Long id, UpdateUserRequest request, Long currentUserId);
}

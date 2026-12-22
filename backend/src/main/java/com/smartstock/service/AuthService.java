package com.smartstock.service;

import com.smartstock.dto.auth.AuthResponse;
import com.smartstock.dto.auth.LoginRequest;
import com.smartstock.dto.auth.RegisterRequest;
import com.smartstock.dto.user.UserDto;

public interface AuthService {
    AuthResponse login(LoginRequest request);
    AuthResponse register(RegisterRequest request);
    UserDto getCurrentUser(Long userId);
}

package com.smartstock.dto.auth;

import com.smartstock.dto.user.UserDto;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthResponse {
    private String accessToken;
    private String tokenType;
    private long expiresInMs;
    private UserDto user;
}

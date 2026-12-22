package com.smartstock.service.impl;

import com.smartstock.dto.PageResponse;
import com.smartstock.dto.user.CreateUserRequest;
import com.smartstock.dto.user.UpdateUserRequest;
import com.smartstock.dto.user.UserDto;
import com.smartstock.entity.User;
import com.smartstock.exception.BadRequestException;
import com.smartstock.exception.ConflictException;
import com.smartstock.exception.ResourceNotFoundException;
import com.smartstock.repository.UserRepository;
import com.smartstock.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<UserDto> listUsers(String search, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<UserDto> mapped = userRepository.searchUsers(search, pageable).map(UserDto::fromEntity);
        return PageResponse.from(mapped);
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return UserDto.fromEntity(user);
    }

    @Override
    @Transactional
    public UserDto createUser(CreateUserRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("A user with email '" + normalizedEmail + "' already exists");
        }

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .email(normalizedEmail)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .active(request.getActive() == null || request.getActive())
                .build();

        return UserDto.fromEntity(userRepository.save(user));
    }

    @Override
    @Transactional
    public UserDto updateUser(Long id, UpdateUserRequest request, Long currentUserId) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));

        if (id.equals(currentUserId) && Boolean.FALSE.equals(request.getActive())) {
            throw new BadRequestException("You cannot deactivate your own account");
        }

        user.setFullName(request.getFullName().trim());
        user.setRole(request.getRole());
        user.setActive(request.getActive());

        if (StringUtils.hasText(request.getNewPassword())) {
            user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        }

        return UserDto.fromEntity(userRepository.save(user));
    }
}
